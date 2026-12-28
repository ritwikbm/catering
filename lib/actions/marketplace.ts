"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; success?: boolean } | null;

function num(val: FormDataEntryValue | null | undefined, fallback = 0): number {
  if (val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

async function requireVerifiedCustomer() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, contact_verified")
    .eq("id", user.id)
    .single();
  if (!profile?.contact_verified) redirect("/dashboard?verify=1");
  return { supabase, user, profile };
}

async function createEventRow(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  fd: FormData,
  visibility: "private" | "public" = "private"
): Promise<string> {
  const eventType = String(fd.get("event_type") ?? "Other");
  const customType = String(fd.get("custom_event_type") ?? "").trim();
  const payload = {
    event_name: String(fd.get("event_name") ?? "My Event").trim() || "My Event",
    event_type: eventType,
    custom_event_type: customType || null,
    event_date: String(fd.get("event_date") ?? new Date().toISOString().slice(0, 10)),
    event_time: String(fd.get("event_time") ?? "") || null,
    guest_count: Math.max(1, num(fd.get("guest_count"), 1)),
    event_location: String(fd.get("event_location") ?? "Dhaka").trim() || "Dhaka",
    delivery_location: String(fd.get("delivery_location") ?? "") || null,
    serving_time: String(fd.get("serving_time") ?? "") || null,
    budget_min: fd.get("budget_min") ? num(fd.get("budget_min")) : null,
    budget_max: fd.get("budget_max") ? num(fd.get("budget_max")) : null,
    special_instructions: String(fd.get("special_instructions") ?? "") || null,
    visibility,
  };

  const { data: eventId, error } = await supabase.rpc("create_customer_event", {
    p_payload: payload,
  });
  if (error || !eventId) throw new Error(error?.message ?? "Failed to create event");
  return String(eventId);
}

function eventPayload(fd: FormData, eventId: string, targeting: "direct_vendor" | "public_open", orderingMethod: "fixed_package" | "custom_menu" | "public_bidding", title: string, instructions?: string) {
  const eventType = String(fd.get("event_type") ?? "Other");
  return {
    targeting,
    ordering_method: orderingMethod,
    event_id: eventId,
    title,
    event_type: eventType,
    event_type_custom: String(fd.get("custom_event_type") ?? "").trim() || null,
    event_date: String(fd.get("event_date") ?? ""),
    event_time: String(fd.get("event_time") ?? "") || null,
    event_location: String(fd.get("event_location") ?? "Dhaka").trim(),
    guest_count: Math.max(1, num(fd.get("guest_count"), 1)),
    budget_min: fd.get("budget_min") ? num(fd.get("budget_min")) : null,
    budget_max: fd.get("budget_max") ? num(fd.get("budget_max")) : null,
    additional_instructions: instructions ?? (String(fd.get("special_instructions") ?? "") || null),
  };
}

async function insertCustomMenuItems(
  supabase: ReturnType<typeof createClient>,
  requestId: string,
  items: { item_name: string; quantity: number; unit?: string; notes?: string }[]
) {
  if (!items.length) return null;
  const { error } = await supabase.from("custom_menu_request_items").insert(
    items.map((item) => ({
      quotation_request_id: requestId,
      item_name: item.item_name,
      quantity: item.quantity,
      unit: item.unit || "serving",
      notes: item.notes || null,
    }))
  );
  return error;
}

export async function verifyContactAction(formData: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (fullName.length < 2) return { error: "Please enter your full name" };
  if (phone.length < 6) return { error: "Please enter a valid phone number" };

  const { error } = await supabase.from("profiles")
    .update({ full_name: fullName, phone, contact_verified: true })
    .eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { success: true };
}

export async function submitFixedPackageOrderAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireVerifiedCustomer();
  const packageId = String(fd.get("package_id") ?? "").trim();
  const vendorId = String(fd.get("vendor_id") ?? "").trim();
  if (!packageId || !vendorId) return { error: "Missing package or vendor" };

  const guests = Math.max(1, num(fd.get("guest_count"), 1));
  const { data: packageRow } = await supabase
    .from("catering_packages")
    .select("id,name,vendor_id,price,delivery_charge,pricing_model,min_guests,max_guests,is_available,vendors(status)")
    .eq("id", packageId)
    .maybeSingle();
  const packageVendor = Array.isArray((packageRow as any)?.vendors)
    ? (packageRow as any).vendors[0]
    : (packageRow as any)?.vendors;
  if (!packageRow || !packageRow.is_available || packageVendor?.status !== "verified") {
    return { error: "This package is no longer available" };
  }
  if (String(packageRow.vendor_id) !== vendorId) return { error: "The selected package and caterer do not match" };
  if (packageRow.min_guests && guests < Number(packageRow.min_guests)) return { error: "Guest count is below this package's minimum" };
  if (packageRow.max_guests && guests > Number(packageRow.max_guests)) return { error: "Guest count exceeds this package's maximum" };

  const price = Number(packageRow.price || 0);
  const deliveryCharge = Number(packageRow.delivery_charge || 0);
  const packageName = String(packageRow.name || "Fixed Package");
  const subtotal = packageRow.pricing_model === "per_person" ? price * guests : price;
  const estimatedTotal = subtotal + deliveryCharge;
  if (subtotal <= 0 || deliveryCharge < 0 || !Number.isFinite(estimatedTotal)) return { error: "Invalid package price" };

  let eventId: string;
  try {
    eventId = await createEventRow(supabase, user.id, fd, "private");
  } catch (error: any) {
    return { error: error?.message ?? "Failed to create event" };
  }

  const instructions = `Fixed Package Order: ${packageName} (ID: ${packageId}). Estimated total BDT ${estimatedTotal}. ${String(fd.get("special_instructions") ?? "")}`.trim();
  const { data: requestId, error } = await supabase.rpc("create_customer_quotation_request", {
    p_payload: eventPayload(fd, eventId, "direct_vendor", "fixed_package", `Fixed Package: ${packageName}`, instructions),
    p_vendor_ids: [vendorId],
  });
  if (error || !requestId) return { error: error?.message ?? "Failed to submit package request" };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/requests");
  revalidatePath("/vendor/dashboard");
  redirect(`/dashboard/requests/${requestId}`);
}

export async function submitCustomMenuRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireVerifiedCustomer();
  const vendorId = String(fd.get("vendor_id") ?? "").trim();
  if (!vendorId) return { error: "Missing vendor" };

  let parsed: unknown;
  try { parsed = JSON.parse(String(fd.get("items_json") ?? "[]")); }
  catch { return { error: "Menu items are not valid JSON" }; }
  if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 50) return { error: "Add between 1 and 50 food items" };

  const items = parsed.map((item: any) => ({
    item_name: String(item?.item_name ?? "").trim().slice(0, 200),
    quantity: num(String(item?.quantity ?? 1), 1),
    unit: String(item?.unit ?? "serving").trim().slice(0, 50) || "serving",
    notes: String(item?.notes ?? "").trim().slice(0, 500) || undefined,
  }));
  if (items.some((item) => !item.item_name || !Number.isFinite(item.quantity) || item.quantity <= 0)) return { error: "One or more menu items are invalid" };

  let eventId: string;
  try { eventId = await createEventRow(supabase, user.id, fd, "private"); }
  catch (error: any) { return { error: error?.message ?? "Failed to create event" }; }

  const { data: requestId, error } = await supabase.rpc("create_customer_quotation_request", {
    p_payload: eventPayload(fd, eventId, "direct_vendor", "custom_menu", "Custom Menu Request"),
    p_vendor_ids: [vendorId],
  });
  if (error || !requestId) return { error: error?.message ?? "Failed to submit custom menu request" };

  const itemError = await insertCustomMenuItems(supabase, requestId, items);
  if (itemError) {
    await supabase.rpc("delete_customer_draft_request", { p_request_id: requestId });
    return { error: "The request was created but its menu items could not be saved. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/requests");
  revalidatePath("/vendor/dashboard");
  redirect(`/dashboard/requests/${requestId}`);
}

export async function createPublicRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireVerifiedCustomer();
  const title = String(fd.get("title") ?? "").trim();
  if (title.length < 3) return { error: "Please enter a request title" };

  const foodSummary = String(fd.get("food_requirements") ?? "").trim();
  let parsed: unknown;
  try { parsed = JSON.parse(String(fd.get("items_json") ?? "[]")); }
  catch { return { error: "Request items are not valid JSON" }; }
  const rawItems = Array.isArray(parsed) ? parsed : [];
  if (!foodSummary && rawItems.length === 0) return { error: "Please describe your food requirements or add at least one item" };
  if (rawItems.length > 50) return { error: "You can add up to 50 request items" };

  const items = rawItems.map((item: any) => ({
    item_name: String(item?.item_name ?? "").trim().slice(0, 200),
    quantity: num(String(item?.quantity ?? 1), 1),
    unit: "serving",
    notes: String(item?.notes ?? "").trim().slice(0, 500) || undefined,
  }));
  if (items.some((item) => !item.item_name || !Number.isFinite(item.quantity) || item.quantity <= 0)) return { error: "One or more request items are invalid" };

  let eventId: string;
  try { eventId = await createEventRow(supabase, user.id, fd, "public"); }
  catch (error: any) { return { error: error?.message ?? "Failed to create event" }; }

  const { data: requestId, error } = await supabase.rpc("create_customer_quotation_request", {
    p_payload: eventPayload(fd, eventId, "public_open", "public_bidding", title,
      `${foodSummary}\n${String(fd.get("special_instructions") ?? "")}`.trim() || null),
    p_vendor_ids: [],
  });
  if (error || !requestId) return { error: error?.message ?? "Failed to publish request" };

  const itemError = await insertCustomMenuItems(supabase, requestId, items);
  if (itemError) {
    await supabase.rpc("delete_customer_draft_request", { p_request_id: requestId });
    return { error: "The request was created but its items could not be saved. Please try again." };
  }

  revalidatePath("/public-requests");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/requests");
  redirect(`/public-requests/${requestId}`);
}

export async function submitPublicBidAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const requestId = String(fd.get("quotation_request_id") ?? "").trim();
  const vendorId = String(fd.get("vendor_id") ?? "").trim();
  const totalAmount = num(fd.get("total_amount"), 0);
  const validUntil = String(fd.get("valid_until") ?? "") || null;
  const paymentTerms = String(fd.get("payment_terms") ?? "") || null;
  const specialConditions = String(fd.get("special_conditions") ?? "") || null;
  if (!requestId || !vendorId) return { error: "Missing request or vendor" };
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || totalAmount > 999999999999) return { error: "Enter a valid total price" };

  const { data: membership } = await supabase.from("vendor_members")
    .select("vendor_id, vendors(status, business_name)")
    .eq("user_id", user.id)
    .eq("vendor_id", vendorId)
    .eq("is_active", true)
    .maybeSingle();
  const vendor = Array.isArray(membership?.vendors) ? membership.vendors[0] : membership?.vendors;
  if (!membership || String(vendor?.status ?? "") !== "verified") return { error: "Your verified vendor account is required to submit a bid" };

  const payload = {
    subtotal: totalAmount,
    service_charge: 0,
    delivery_charge: 0,
    discount: 0,
    tax: 0,
    total_amount: totalAmount,
    valid_until: validUntil,
    payment_terms: paymentTerms,
    special_conditions: specialConditions,
    notes: null,
    items: [{ description: "Public catering bid", quantity: 1, unit_price: totalAmount, per_person: false }],
  };
  const { error } = await supabase.rpc("submit_vendor_quotation", {
    p_request_id: requestId,
    p_vendor_id: vendorId,
    p_event_item_id: null,
    p_payload: payload,
  });
  if (error) {
    const message = String(error.message ?? "").toLowerCase();
    if (message.includes("not open")) return { error: "This request is no longer accepting bids" };
    if (message.includes("not authorized")) return { error: "You are not authorised to bid for this vendor" };
    if (message.includes("not verified")) return { error: "Your business must be verified to submit quotations" };
    return { error: "Could not save your quotation. Please check the amount and try again." };
  }

  const { data: request } = await supabase.from("quotation_requests")
    .select("customer_id")
    .eq("id", requestId)
    .maybeSingle();
  if (request?.customer_id) {
    await supabase.from("notifications").insert({
      user_id: request.customer_id,
      type: "quotation",
      title: "New Catering Offer",
      body: `${vendor?.business_name || "A caterer"} sent you an offer.`,
      link: `/dashboard/requests/${requestId}`,
    });
  }

  revalidatePath(`/public-requests/${requestId}`);
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  return { success: true };
}

export async function addToEventCartAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/event-cart");

  const vendorId = String(fd.get("vendor_id") ?? "");
  if (!vendorId) redirect("/packages");

  let eventId = String(fd.get("event_id") ?? "").trim();
  if (!eventId) {
    const { data: existingEvent } = await supabase.from("events")
      .select("id").eq("customer_id", user.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existingEvent?.id) {
      eventId = existingEvent.id as string;
    } else {
      const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      const { data: newEventId, error: createError } = await supabase.rpc("create_customer_event", {
        p_payload: {
          event_name: "Draft Event",
          event_type: "Other",
          event_date: future,
          guest_count: 100,
          event_location: "Dhaka",
          visibility: "private",
        },
      });
      if (createError || !newEventId) redirect("/event-cart?error=event_create_failed");
      eventId = String(newEventId);
    }
  }
  if (!eventId) redirect("/event-cart");

  const { error } = await supabase.from("event_cart_items").insert({
    customer_id: user.id, event_id: eventId, vendor_id: vendorId,
    package_id: String(fd.get("package_id") ?? "") || null,
    menu_item_id: String(fd.get("menu_item_id") ?? "") || null,
    item_name: String(fd.get("item_name") ?? "Catering Item"),
    quantity: Math.max(1, num(fd.get("quantity"), 1)),
    unit: String(fd.get("unit") ?? "serving"),
    unit_price: num(fd.get("unit_price"), 0),
    notes: String(fd.get("notes") ?? "") || null,
  });
  if (error) redirect(`/event-cart?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/event-cart");
  redirect("/event-cart");
}

export async function removeEventCartItemAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const id = String(fd.get("id") ?? "");
  if (!id) return;
  await supabase.from("event_cart_items").delete().eq("id", id).eq("customer_id", user.id);
  revalidatePath("/event-cart");
}

export async function updateEventCartQtyAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const id = String(fd.get("id") ?? "");
  const qty = Math.max(1, num(fd.get("quantity"), 1));
  if (!id) return;
  await supabase.from("event_cart_items").update({ quantity: qty }).eq("id", id).eq("customer_id", user.id);
  revalidatePath("/event-cart");
}

export async function checkoutEventCartAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const eventId = String(fd.get("event_id") ?? "");
  if (!eventId) redirect("/event-cart");
  const { data, error } = await supabase.rpc("checkout_multi_vendor_cart", { p_event_id: eventId });
  if (error || !data) redirect(`/event-cart?error=${encodeURIComponent(error?.message ?? "Checkout failed")}`);
  redirect(`/my-events/${eventId}`);
}

export async function sendMessageAction(fd: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const recipientId = String(fd.get("recipient_id") ?? "");
  const body = String(fd.get("body") ?? "").trim();
  const requestId = String(fd.get("quotation_request_id") ?? "") || null;
  if (!recipientId || !body || body.length > 10000) return { error: "A valid message body is required" };
  const { error } = await supabase.from("messages").insert({
    sender_id: user.id, recipient_id: recipientId, quotation_request_id: requestId, body,
  });
  if (error) return { error: error.message };
  revalidatePath("/messages");
  return { success: true };
}
