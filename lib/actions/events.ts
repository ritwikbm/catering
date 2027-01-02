
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function ctx() {
  const supabase: any = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return { supabase, user };
}

export async function createEventAction(
  formData: FormData
): Promise<void> {
  const { supabase } = await ctx();

  const payload = {
    event_name: String(formData.get("event_name") || "").trim(),
    event_type: String(formData.get("event_type") || "Wedding").trim(),
    custom_event_type: String(formData.get("custom_event_type") || "").trim() || null,
    event_date: String(formData.get("event_date") || "").trim(),
    event_time: String(formData.get("event_time") || "").trim() || null,
    guest_count: Number(formData.get("guest_count") || 0),
    event_location: String(formData.get("event_location") || "").trim(),
    delivery_location: String(formData.get("delivery_location") || "").trim() || null,
    budget_min: formData.get("budget_min") ? Number(formData.get("budget_min")) : null,
    budget_max: formData.get("budget_max") ? Number(formData.get("budget_max")) : null,
    special_instructions: String(formData.get("special_instructions") || "").trim() || null,
    visibility: String(formData.get("visibility") || "private") === "public" ? "public" : "private",
  };

  if (!payload.event_name || !payload.event_date || !payload.event_location || !Number.isInteger(payload.guest_count) || payload.guest_count < 1) {
    redirect("/events/new?error=missing");
  }

  const { data: eventId, error } = await supabase.rpc("create_customer_event", {
    p_payload: payload,
  });

  if (error || !eventId) {
    const message = String(error?.message || "").toLowerCase();
    const code = message.includes("budget") ? "invalid_budget"
      : message.includes("guest") ? "invalid_guests"
      : "failed";
    redirect(`/events/new?error=${code}`);
  }

  revalidatePath("/dashboard/events");
  redirect(`/events/${eventId}?created=1`);
}

export async function makeEventPublicAction(
  formData: FormData
): Promise<void> {
  const { supabase } = await ctx();
  const event_id = String(formData.get("event_id") || "").trim();
  if (!event_id) return;

  const { error } = await supabase.rpc("make_customer_event_public", {
    p_event_id: event_id,
  });

  if (error) {
    const message = String(error.message || "").toLowerCase();
    const code = message.includes("already published") ? "already_published" : "visibility_update_failed";
    redirect(`/events/${event_id}?error=${code}`);
  }

  revalidatePath(`/events/${event_id}`);
  revalidatePath("/dashboard/events");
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

  const { data: event } = await supabase.from("events")
    .select("event_name")
    .eq("id", event_id)
    .eq("customer_id", user.id)
    .maybeSingle();

  await supabase.rpc("notify_related_participants", {
    p_entity_type: "request",
    p_entity_id: requestId,
    p_direction: "vendors",
    p_type: "request",
    p_title: "New Bidding Opportunity",
    p_body: `${event?.event_name || "Event"} — ${structure === "complete" ? "complete order" : "item-wise"} bidding`,
    p_link: `/vendor/rfqs/${requestId}`,
  });
  revalidatePath(`/events/${event_id}`);
  redirect(`/events/${event_id}?published=1`);
}

export async function createEventVendorRequestAction(formData: FormData): Promise<void> {
  const { supabase, user } = await ctx();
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
  if (error || !requestId) {
    const guidance = new Map([
      ["Direct requests require a private event", "Create a private event to send a direct request."],
      ["Procurement already published", "Procurement is already published. Create a new private event to send a direct request."],
      ["Vendor is not verified", "Select a verified vendor and try again."],
      ["Event not found", "This event is unavailable. Choose an event you own."],
      ["Authentication required", "Sign in again to send your request."],
      ["Provide between 1 and 50 request items", "Enter 1 to 50 items."],
      ["Invalid request item", "Enter one item per line."],
      ["Item name is required", "Enter a name for each item."],
      ["Item quantity must be positive", "Leave quantities blank or enter positive numbers."],
    ]);
    const message = error?.code === "P0001" ? guidance.get(error.message) : undefined;
    redirect(`/events/${event_id}?error=${encodeURIComponent(message ?? "Could not send the request. Refresh the page and try again.")}`);
  }

  const { data: event } = await supabase.from("events")
    .select("event_name")
    .eq("id", event_id)
    .eq("customer_id", user.id)
    .maybeSingle();

  await supabase.rpc("notify_related_participants", {
    p_entity_type: "request",
    p_entity_id: requestId,
    p_direction: "vendors",
    p_type: "request",
    p_title: "New Direct Request",
    p_body: `${event?.event_name || "Event"} — ${items.length} item${items.length > 1 ? "s" : ""} requested`,
    p_link: `/vendor/rfqs/${requestId}`,
  });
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

  await supabase.rpc("notify_related_participants", {
    p_entity_type: "order",
    p_entity_id: order_id,
    p_direction: "vendors",
    p_type: "order",
    p_title: "Order Cancelled",
    p_body: "A customer cancelled one of their suborders.",
    p_link: "/vendor/my-work",
  });

  revalidatePath(`/events/${event_id || order.event_id}`);
  revalidatePath("/dashboard");

  redirect(
    `/events/${event_id || order.event_id}?suborder_cancelled=1`
  );
}
