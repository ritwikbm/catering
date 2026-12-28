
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
  const { supabase } = await ctx();

  const event_id = String(formData.get("event_id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const quantityRaw = String(formData.get("quantity") || "").trim();
  const quantity = quantityRaw ? Number(quantityRaw) : null;
  const unit = String(formData.get("unit") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  const eligible = formData.getAll("eligible_vendor_types").map((x) => String(x)).filter(Boolean);

  if (!event_id || !name) redirect(`/events/${event_id}?error=missing`);
  if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0)) {
    redirect(`/events/${event_id}?error=invalid_quantity`);
  }

  const { error } = await supabase.rpc("add_customer_event_item", {
    p_event_id: event_id,
    p_name: name,
    p_quantity: quantity,
    p_unit: unit,
    p_notes: notes,
    p_eligible_vendor_types: eligible,
  });

  if (error) {
    const message = String(error.message || "").toLowerCase();
    const code = message.includes("already published") ? "already_published"
      : message.includes("invalid eligible") ? "invalid_vendor_types"
      : "item_add_failed";
    redirect(`/events/${event_id}?error=${code}`);
  }

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?item_added=1`);
}

export async function removeEventItemAction(
  formData: FormData
): Promise<void> {
  const { supabase } = await ctx();

  const item_id = String(formData.get("item_id") || "").trim();
  const event_id = String(formData.get("event_id") || "").trim();
  if (!item_id || !event_id) return;

  const { data: removed, error } = await supabase.rpc("remove_customer_event_item", {
    p_event_id: event_id,
    p_item_id: item_id,
  });

  if (error || removed !== true) {
    const message = String(error?.message || "").toLowerCase();
    const code = message.includes("already published") ? "already_published" : "item_not_found";
    redirect(`/events/${event_id}?error=${code}`);
  }

  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?item_removed=1`);
}

export async function configureProcurementAction(formData: FormData): Promise<void> {
  const { supabase, user } = await ctx();
  const event_id = String(formData.get("event_id") || "").trim();
  const structure = String(formData.get("procurement_structure") || "").trim();
  const access = String(formData.get("vendor_access") || "").trim();
  const submit = String(formData.get("submit") || "draft").trim();
  if (!event_id) redirect("/events");
  if (!["complete", "item_wise"].includes(structure)) redirect(`/events/${event_id}?error=invalid_structure`);
  if (!["selected", "open_all"].includes(access)) redirect(`/events/${event_id}?error=invalid_access`);

  const selectedVendorIds = access === "selected"
    ? Array.from(new Set(formData.getAll("selected_vendors").map((x) => String(x).trim()).filter(Boolean)))
    : [];

  if (access === "selected" && selectedVendorIds.length === 0) redirect(`/events/${event_id}?error=no_vendors_selected`);

  const { data: requestId, error } = await supabase.rpc("create_event_procurement_request", {
    p_event_id: event_id,
    p_structure: structure,
    p_access: access,
    p_selected_vendor_ids: selectedVendorIds,
    p_publish: submit !== "draft",
  });

  if (error) {
    const message = String(error.message || "").toLowerCase();
    const code = message.includes("no verified eligible") ? "no_eligible_vendors"
      : message.includes("add at least") ? "no_items"
      : message.includes("published") ? "already_published"
      : message.includes("public") ? "not_public"
      : message.includes("select at least") ? "no_vendors_selected"
      : "procurement_failed";
    redirect(`/events/${event_id}?error=${code}`);
  }

  if (submit === "draft") {
    revalidatePath(`/events/${event_id}`);
    redirect(`/events/${event_id}?draft_saved=1`);
  }
  if (!requestId) redirect(`/events/${event_id}?error=procurement_failed`);

  const { data: event } = await supabase.from("events").select("event_name").eq("id", event_id).eq("customer_id", user.id).maybeSingle();
  const { data: recipients } = await supabase.from("quotation_recipients").select("vendor_id").eq("quotation_request_id", requestId);
  const vendorIds = Array.from(new Set(((recipients || []) as any[]).map((row) => String(row.vendor_id))));
  if (vendorIds.length) {
    const { data: members } = await supabase.from("vendor_members").select("user_id").in("vendor_id", vendorIds).eq("is_active", true);
    const userIds = Array.from(new Set(((members || []) as any[]).map((row) => String(row.user_id)).filter(Boolean)));
    if (userIds.length) await supabase.from("notifications").insert(userIds.map((uid) => ({
      user_id: uid, type: "request", title: "New Bidding Opportunity",
      body: `${event?.event_name || "Event"} — ${structure === "complete" ? "complete order" : "item-wise"} bidding`,
      link: `/vendor/rfqs/${requestId}`,
    })));
  }
  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?published=1`);
}

export async function createEventVendorRequestAction(formData: FormData): Promise<void> {
  const { supabase } = await ctx();
  const event_id = String(formData.get("event_id") || "").trim();
  const vendor_id = String(formData.get("vendor_id") || "").trim();
  const itemsRaw = String(formData.get("items_raw") || "").trim();
  if (!event_id || !vendor_id || !itemsRaw) redirect(`/events/${event_id}?error=missing`);

  const items = itemsRaw.split(/\r?\n/).map((line) => {
    const parts = line.split("|").map((value) => value.trim());
    return { name: parts[0]?.slice(0, 200), quantity: parts[1] ? Number(parts[1]) : null, unit: parts[2]?.slice(0, 50) || null, notes: parts[3]?.slice(0, 500) || null };
  }).filter((item) => item.name);

  if (!items.length) redirect(`/events/${event_id}?error=no_items`);
  if (items.length > 50 || items.some((item) => item.quantity !== null && (!Number.isFinite(item.quantity) || item.quantity <= 0))) redirect(`/events/${event_id}?error=invalid_items`);

  const { data: requestId, error } = await supabase.rpc("create_direct_event_vendor_request", {
    p_event_id: event_id, p_vendor_id: vendor_id, p_items: items,
  });
  if (error || !requestId) redirect(`/events/${event_id}?error=request_creation_failed`);

  const { data: event } = await supabase.from("events").select("event_name").eq("id", event_id).eq("customer_id", user.id).maybeSingle();
  const { data: members } = await supabase.from("vendor_members").select("user_id").eq("vendor_id", vendor_id).eq("is_active", true);
  const userIds = Array.from(new Set(((members || []) as any[]).map((row) => String(row.user_id)).filter(Boolean)));
  if (userIds.length) await supabase.from("notifications").insert(userIds.map((uid) => ({
    user_id: uid, type: "request", title: "New Direct Request",
    body: `${event?.event_name || "Event"} — ${items.length} item${items.length > 1 ? "s" : ""} requested`,
    link: `/vendor/rfqs/${requestId}`,
  })));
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

  const { error: cancelError } = await supabase.rpc("update_order_status", {
    p_order_id: order_id,
    p_new_status: "cancelled",
    p_note: "Customer cancelled the order",
  });
  if (cancelError) redirect(`/events/${event_id || order.event_id}?error=cannot_cancel`);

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
