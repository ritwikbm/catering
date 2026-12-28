
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function ctx() {
  const supabase: any = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return { supabase, user };
}

export async function createEventAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const event_name = String(formData.get("event_name") || "").trim();
  const event_type = String(formData.get("event_type") || "Wedding").trim();
  const event_date = String(formData.get("event_date") || "").trim();
  const event_time =
    String(formData.get("event_time") || "").trim() || null;
  const guest_count = Number(formData.get("guest_count") || 0) || null;
  const event_location = String(
    formData.get("event_location") || ""
  ).trim();
  const delivery_location =
    String(formData.get("delivery_location") || "").trim() || null;
  const budget_min = Number(formData.get("budget_min") || 0) || null;
  const budget_max = Number(formData.get("budget_max") || 0) || null;
  const special_instructions =
    String(formData.get("special_instructions") || "").trim() || null;
  const visibility =
    String(formData.get("visibility") || "private") === "public"
      ? "public"
      : "private";

  if (!event_name || !event_date || !event_location) {
    redirect("/events/new?error=missing");
  }

  const { data: inserted, error } = await supabase
    .from("events")
    .insert({
      customer_id: user.id,
      event_name,
      event_type,
      event_date,
      event_time,
      guest_count,
      event_location,
      delivery_location,
      budget_min,
      budget_max,
      special_instructions,
      visibility,
      procurement_state: "none",
    })
    .select("id")
    .single();

  if (error || !inserted) {
    redirect(
      `/events/new?error=${encodeURIComponent(
        error?.message || "failed"
      )}`
    );
  }

  revalidatePath("/dashboard/events");
  redirect(`/events/${inserted.id}?created=1`);
}

export async function makeEventPublicAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const event_id = String(formData.get("event_id") || "").trim();

  if (!event_id) return;

  const { data: ev } = await supabase
    .from("events")
    .select("id, customer_id, procurement_state")
    .eq("id", event_id)
    .maybeSingle();

  if (!ev || ev.customer_id !== user.id) {
    redirect("/events");
  }

  if (ev.procurement_state === "published") {
    redirect(`/events/${event_id}?error=already_published`);
  }

  await supabase
    .from("events")
    .update({ visibility: "public" })
    .eq("id", event_id);

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?made_public=1`);
}

export async function addEventItemAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const event_id = String(formData.get("event_id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const quantity = Number(formData.get("quantity") || 0) || null;
  const unit = String(formData.get("unit") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  const eligible = formData
    .getAll("eligible_vendor_types")
    .map((x) => String(x))
    .filter(Boolean);

  if (!event_id || !name) {
    redirect(`/events/${event_id}?error=missing`);
  }

  const { data: ev } = await supabase
    .from("events")
    .select("customer_id, procurement_state")
    .eq("id", event_id)
    .maybeSingle();

  if (!ev || ev.customer_id !== user.id) {
    redirect("/events");
  }

  if (ev.procurement_state === "published") {
    redirect(`/events/${event_id}?error=already_published`);
  }

  await supabase.from("event_items").insert({
    event_id,
    customer_id: user.id,
    name,
    quantity,
    unit,
    notes,
    eligible_vendor_types: eligible,
  });

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?item_added=1`);
}

export async function removeEventItemAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const item_id = String(formData.get("item_id") || "").trim();
  const event_id = String(formData.get("event_id") || "").trim();

  if (!item_id || !event_id) return;

  const { data: ev } = await supabase
    .from("events")
    .select("procurement_state")
    .eq("id", event_id)
    .eq("customer_id", user.id)
    .maybeSingle();

  if (ev?.procurement_state === "published") {
    redirect(`/events/${event_id}?error=already_published`);
  }

  await supabase
    .from("event_items")
    .delete()
    .eq("id", item_id)
    .eq("event_id", event_id)
    .eq("customer_id", user.id);

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?item_removed=1`);
}

export async function configureProcurementAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const event_id = String(formData.get("event_id") || "").trim();
  const structure = String(
    formData.get("procurement_structure") || ""
  ).trim();
  const access = String(formData.get("vendor_access") || "").trim();
  const submit = String(formData.get("submit") || "draft").trim();

  if (!event_id) redirect("/events");

  if (!["complete", "item_wise"].includes(structure)) {
    redirect(`/events/${event_id}?error=invalid_structure`);
  }

  if (!["selected", "open_all"].includes(access)) {
    redirect(`/events/${event_id}?error=invalid_access`);
  }

  const { data: ev } = await supabase
    .from("events")
    .select("*")
    .eq("id", event_id)
    .maybeSingle();

  if (!ev || ev.customer_id !== user.id) {
    redirect("/events");
  }

  if (ev.procurement_state === "published") {
    redirect(`/events/${event_id}?error=already_published`);
  }

  if (ev.visibility !== "public") {
    redirect(`/events/${event_id}?error=not_public`);
  }

  const { data: itemsRaw } = await supabase
    .from("event_items")
    .select("*")
    .eq("event_id", event_id);

  const items = (itemsRaw ?? []) as any[];

  if (items.length === 0) {
    redirect(`/events/${event_id}?error=no_items`);
  }

  let selectedVendorIds: string[] = [];

  if (access === "selected") {
    selectedVendorIds = formData
      .getAll("selected_vendors")
      .map((x) => String(x))
      .filter(Boolean);

    if (selectedVendorIds.length === 0) {
      redirect(`/events/${event_id}?error=no_vendors_selected`);
    }
  }

  if (submit === "draft") {
    await supabase
      .from("events")
      .update({
        procurement_state: "draft",
        procurement_structure: structure,
        vendor_access: access,
      })
      .eq("id", event_id);

    revalidatePath(`/events/${event_id}`);
    redirect(`/events/${event_id}?draft_saved=1`);
  }

  const itemsText = items
    .map(
      (it) =>
        `${it.name}${
          it.quantity ? ` — ${it.quantity} ${it.unit || ""}` : ""
        }${it.notes ? ` (${it.notes})` : ""}`
    )
    .join("\n");

  const { data: newReq, error: reqErr } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id,
      title: ev.event_name,
      event_type: ev.event_type,
      event_date: ev.event_date,
      event_time: ev.event_time,
      guest_count: ev.guest_count,
      event_location: ev.event_location,
      budget_min: ev.budget_min,
      budget_max: ev.budget_max,
      additional_instructions:
        (ev.special_instructions
          ? ev.special_instructions + "\n\n"
          : "") + itemsText,
      ordering_method: "public_bidding",
      is_public: true,
      status: "open",
    })
    .select("id")
    .single();

  if (reqErr || !newReq) {
    redirect(
      `/events/${event_id}?error=${encodeURIComponent(
        reqErr?.message || "failed"
      )}`
    );
  }

  await supabase
    .from("event_items")
    .update({ quotation_request_id: newReq.id })
    .eq("event_id", event_id)
    .is("quotation_request_id", null);

  // Load only verified vendors.
  const { data: vendorsRaw } = await supabase
    .from("vendors")
    .select("id, business_type")
    .eq("status", "verified");

  const vendors = (vendorsRaw ?? []) as any[];

  // Check whether a vendor is eligible for the procurement structure.
  const vendorMatchesProcurement = (vendor: any) => {
    const matchesItem = (item: any) => {
      const eligibleTypes = Array.isArray(item.eligible_vendor_types)
        ? item.eligible_vendor_types
        : [];

      return (
        eligibleTypes.length === 0 ||
        eligibleTypes.includes(vendor.business_type)
      );
    };

    // Complete Order: vendor must be eligible for every item.
    if (structure === "complete") {
      return items.every(matchesItem);
    }

    // Item-wise: vendor must be eligible for at least one item.
    return items.some(matchesItem);
  };

  let eligibleVendorIds: string[] = [];

  if (access === "selected") {
    eligibleVendorIds = vendors
      .filter(
        (vendor) =>
          selectedVendorIds.includes(String(vendor.id)) &&
          vendorMatchesProcurement(vendor)
      )
      .map((vendor) => String(vendor.id));
  } else {
    eligibleVendorIds = vendors
      .filter(vendorMatchesProcurement)
      .map((vendor) => String(vendor.id));
  }

  // Do not publish a request if no verified eligible vendor exists.
  if (eligibleVendorIds.length === 0) {
    await supabase
      .from("event_items")
      .update({ quotation_request_id: null })
      .eq("quotation_request_id", newReq.id);

    await supabase
      .from("quotation_requests")
      .delete()
      .eq("id", newReq.id)
      .eq("customer_id", user.id);

    redirect(`/events/${event_id}?error=no_eligible_vendors`);
  }

  const { error: recipientError } = await supabase
    .from("quotation_recipients")
    .insert(
      eligibleVendorIds.map((vendorId) => ({
        quotation_request_id: newReq.id,
        vendor_id: vendorId,
        status: "invited",
      }))
    );

  if (recipientError) {
    await supabase
      .from("event_items")
      .update({ quotation_request_id: null })
      .eq("quotation_request_id", newReq.id);

    await supabase
      .from("quotation_requests")
      .delete()
      .eq("id", newReq.id)
      .eq("customer_id", user.id);

    redirect(`/events/${event_id}?error=recipient_creation_failed`);
  }

  const { data: vms } = await supabase
    .from("vendor_members")
    .select("user_id")
    .in("vendor_id", eligibleVendorIds)
    .eq("is_active", true);

  const userIds = Array.from(
    new Set(
      ((vms ?? []) as any[])
        .map((m) => String(m.user_id))
        .filter(Boolean)
    )
  );

  if (userIds.length) {
    await supabase.from("notifications").insert(
      userIds.map((uid) => ({
        user_id: uid,
        type: "request",
        title: "New Bidding Opportunity",
        body: `${ev.event_name} — ${
          structure === "complete" ? "complete order" : "item-wise"
        } bidding`,
        link: `/vendor/rfqs/${newReq.id}`,
      }))
    );
  }

  await supabase
    .from("events")
    .update({
      procurement_state: "published",
      procurement_structure: structure,
      vendor_access: access,
    })
    .eq("id", event_id);

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?published=1`);
}

export async function createEventVendorRequestAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const event_id = String(formData.get("event_id") || "").trim();
  const vendor_id = String(formData.get("vendor_id") || "").trim();
  const itemsRaw = String(formData.get("items_raw") || "").trim();

  if (!event_id || !vendor_id) {
    redirect(`/events/${event_id}?error=missing`);
  }

  const items: any[] = [];

  for (const line of itemsRaw.split("\n")) {
    const parts = line.split("|").map((s) => s.trim());
    const name = parts[0];

    if (!name) continue;

    items.push({
      name,
      quantity: parts[1] ? Number(parts[1]) || null : null,
      unit: parts[2] || null,
      notes: parts[3] || null,
    });
  }

  if (items.length === 0) {
    redirect(`/events/${event_id}?error=no_items`);
  }

  const { data: ev } = await supabase
    .from("events")
    .select("*")
    .eq("id", event_id)
    .maybeSingle();

  if (!ev || ev.customer_id !== user.id) {
    redirect("/events");
  }

  const { data: newReq, error: reqErr } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id,
      title: `${ev.event_name} — direct request`,
      event_type: ev.event_type,
      event_date: ev.event_date,
      event_time: ev.event_time,
      guest_count: ev.guest_count,
      event_location: ev.event_location,
      budget_min: ev.budget_min,
      budget_max: ev.budget_max,
      additional_instructions: ev.special_instructions,
      ordering_method: "direct_custom",
      is_public: false,
      status: "open",
    })
    .select("id")
    .single();

  if (reqErr || !newReq) {
    redirect(
      `/events/${event_id}?error=${encodeURIComponent(
        reqErr?.message || "failed"
      )}`
    );
  }

  await supabase.from("quotation_recipients").insert({
    quotation_request_id: newReq.id,
    vendor_id,
    status: "invited",
  });

  await supabase.from("event_items").insert(
    items.map((it) => ({
      event_id,
      quotation_request_id: newReq.id,
      customer_id: user.id,
      name: it.name,
      quantity: it.quantity,
      unit: it.unit,
      notes: it.notes,
    }))
  );

  const { data: vms } = await supabase
    .from("vendor_members")
    .select("user_id")
    .eq("vendor_id", vendor_id)
    .eq("is_active", true);

  const userIds = Array.from(
    new Set(
      ((vms ?? []) as any[])
        .map((m) => String(m.user_id))
        .filter(Boolean)
    )
  );

  if (userIds.length) {
    await supabase.from("notifications").insert(
      userIds.map((uid) => ({
        user_id: uid,
        type: "request",
        title: "New Direct Request",
        body: `${ev.event_name} — ${items.length} item${
          items.length > 1 ? "s" : ""
        } requested`,
        link: `/vendor/rfqs/${newReq.id}`,
      }))
    );
  }

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?request_sent=1`);
}

export async function cancelSuborderAction(
  formData: FormData
): Promise<void> {
  const { supabase, user } = await ctx();

  const order_id = String(formData.get("order_id") || "").trim();
  const event_id = String(formData.get("event_id") || "").trim();

  if (!order_id) return;

  const { data: order } = await supabase
    .from("orders")
    .select("id, customer_id, vendor_id, status, event_id")
    .eq("id", order_id)
    .maybeSingle();

  if (!order || order.customer_id !== user.id) {
    redirect("/dashboard");
  }

  if (
    ["completed", "delivered", "cancelled"].includes(
      String(order.status)
    )
  ) {
    redirect(
      `/events/${event_id || order.event_id}?error=cannot_cancel`
    );
  }

  await supabase
    .from("orders")
    .update({
      status: "cancelled",
      updated_at: new Date().toISOString(),
    })
    .eq("id", order_id);

  const { data: vms } = await supabase
    .from("vendor_members")
    .select("user_id")
    .eq("vendor_id", order.vendor_id)
    .eq("is_active", true);

  const userIds = Array.from(
    new Set(
      ((vms ?? []) as any[])
        .map((m) => String(m.user_id))
        .filter(Boolean)
    )
  );

  if (userIds.length) {
    await supabase.from("notifications").insert(
      userIds.map((uid) => ({
        user_id: uid,
        type: "order",
        title: "Order Cancelled",
        body: "A customer cancelled one of their suborders.",
        link: "/vendor/my-work",
      }))
    );
  }

  revalidatePath(`/events/${event_id || order.event_id}`);
  revalidatePath("/dashboard");

  redirect(
    `/events/${event_id || order.event_id}?suborder_cancelled=1`
  );
}
