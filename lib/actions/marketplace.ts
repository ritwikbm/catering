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
  if (!profile?.contact_verified) {
    redirect("/dashboard?verify=1");
  }
  return { supabase, user, profile };
}

export async function verifyContactAction(formData: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (fullName.length < 2) return { error: "Please enter your full name" };
  if (phone.length < 6) return { error: "Please enter a valid phone number" };

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone, contact_verified: true })
    .eq("id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { success: true };
}

async function createEventRow(supabase: ReturnType<typeof createClient>, userId: string, fd: FormData): Promise<string> {
  const eventType = String(fd.get("event_type") ?? "Other");
  const customType = String(fd.get("custom_event_type") ?? "").trim();
  const finalType = eventType === "Other" && customType ? customType : eventType;

  const { data, error } = await supabase
    .from("events")
    .insert({
      customer_id: userId,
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
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create event");
  }
  return data.id as string;
}

export async function submitFixedPackageOrderAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireVerifiedCustomer();

  const packageId = String(fd.get("package_id") ?? "");
  const vendorId = String(fd.get("vendor_id") ?? "");
  if (!packageId || !vendorId) return { error: "Missing package or vendor" };

  const guests = Math.max(1, num(fd.get("guest_count"), 1));
  const price = num(fd.get("package_price"), 0);
  const pricingModel = String(fd.get("pricing_model") ?? "per_person");
  const deliveryCharge = num(fd.get("delivery_charge"), 0);
  const packageName = String(fd.get("package_name") ?? "Fixed Package");

  const subtotal = pricingModel === "per_person" ? price * guests : price;
  const estimatedTotal = subtotal + deliveryCharge;

  const eventId = await createEventRow(supabase, user.id, fd);

  const { data: inserted, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id: eventId,
      event_type: String(fd.get("event_type") ?? "Other"),
      event_date: String(fd.get("event_date") ?? new Date().toISOString().slice(0, 10)),
      event_time: String(fd.get("event_time") ?? "") || null,
      event_location: String(fd.get("event_location") ?? "Dhaka"),
      guest_count: guests,
      budget_min: num(fd.get("budget_min")) || null,
      budget_max: num(fd.get("budget_max")) || null,
      additional_instructions: `Fixed Package Order: ${packageName} (ID: ${packageId}). Estimated total BDT ${estimatedTotal}. ${String(fd.get("special_instructions") ?? "")}`,
      ordering_method: "fixed_package",
      status: "open",
      title: `Fixed Package: ${packageName}`,
    })
    .select("id")
    .single();

  if (error || !inserted) return { error: error?.message ?? "Failed to submit order request" };

  await supabase.from("quotation_recipients").insert({
    quotation_request_id: inserted.id,
    vendor_id: vendorId,
    status: "invited",
  });

  revalidatePath("/dashboard");
  redirect(`/dashboard/requests/${inserted.id}`);
}

export async function submitCustomMenuRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireVerifiedCustomer();

  const vendorId = String(fd.get("vendor_id") ?? "");
  if (!vendorId) return { error: "Missing vendor" };

  const itemsRaw = String(fd.get("items_json") ?? "[]");
  let items: { item_name: string; quantity: number; unit?: string; notes?: string }[] = [];
  try {
    const parsed = JSON.parse(itemsRaw);
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    items = [];
  }
  if (items.length === 0) return { error: "Add at least one food item to your custom menu" };

  const eventId = await createEventRow(supabase, user.id, fd);

  const { data: inserted, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id: eventId,
      event_type: String(fd.get("event_type") ?? "Other"),
      event_date: String(fd.get("event_date") ?? new Date().toISOString().slice(0, 10)),
      event_time: String(fd.get("event_time") ?? "") || null,
      event_location: String(fd.get("event_location") ?? "Dhaka"),
      guest_count: Math.max(1, num(fd.get("guest_count"), 100)),
      budget_min: num(fd.get("budget_min")) || null,
      budget_max: num(fd.get("budget_max")) || null,
      additional_instructions: String(fd.get("special_instructions") ?? "") || null,
      ordering_method: "custom_menu",
      status: "open",
      title: "Custom Menu Request",
    })
    .select("id")
    .single();

  if (error || !inserted) return { error: error?.message ?? "Failed to submit custom menu request" };

  await supabase.from("quotation_recipients").insert({
    quotation_request_id: inserted.id,
    vendor_id: vendorId,
    status: "invited",
  });

  const rows = items.map((it) => ({
    quotation_request_id: inserted.id,
    item_name: String(it.item_name ?? "Item"),
    quantity: num(String(it.quantity ?? 1), 1),
    unit: it.unit || "serving",
    notes: it.notes || null,
  }));
  await supabase.from("custom_menu_request_items").insert(rows);

  revalidatePath("/dashboard");
  redirect(`/dashboard/requests/${inserted.id}`);
}

export async function createPublicRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireVerifiedCustomer();

  const title = String(fd.get("title") ?? "").trim();
  if (title.length < 3) return { error: "Please enter a request title" };

  const foodSummary = String(fd.get("food_requirements") ?? "").trim();
  const itemsRaw = String(fd.get("items_json") ?? "[]");
  let items: { item_name: string; quantity: number; notes?: string }[] = [];
  try {
    const parsed = JSON.parse(itemsRaw);
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    items = [];
  }

  if (!foodSummary && items.length === 0) {
    return { error: "Please describe your food requirements or add at least one item" };
  }

  const eventId = await createEventRow(supabase, user.id, fd);

  const { data: inserted, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id: eventId,
      title,
      event_type: String(fd.get("event_type") ?? "Other"),
      event_date: String(fd.get("event_date") ?? new Date().toISOString().slice(0, 10)),
      event_time: String(fd.get("event_time") ?? "") || null,
      event_location: String(fd.get("event_location") ?? "Dhaka"),
      guest_count: Math.max(1, num(fd.get("guest_count"), 1)),
      budget_min: num(fd.get("budget_min")) || null,
      budget_max: num(fd.get("budget_max")) || null,
      additional_instructions: `${foodSummary}\n${String(fd.get("special_instructions") ?? "")}`.trim(),
      ordering_method: "public_bidding",
      is_public: true,
      status: "open",
    })
    .select("id")
    .single();

  if (error || !inserted) return { error: error?.message ?? "Failed to publish request" };

  if (items.length > 0) {
    await supabase.from("custom_menu_request_items").insert(
      items.map((it) => ({
        quotation_request_id: inserted.id,
        item_name: String(it.item_name ?? "Item"),
        quantity: num(String(it.quantity ?? 1), 1),
        unit: "serving",
        notes: it.notes || null,
      }))
    );
  }

  revalidatePath("/public-requests");
  revalidatePath("/dashboard");
  redirect(`/public-requests/${inserted.id}`);
}

export async function submitPublicBidAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const requestId = String(fd.get("quotation_request_id") ?? "");
  const vendorId = String(fd.get("vendor_id") ?? "");
  const totalAmount = num(fd.get("total_amount"), 0);
  const validUntil = String(fd.get("valid_until") ?? "") || null;
  const paymentTerms = String(fd.get("payment_terms") ?? "") || null;
  const specialConditions = String(fd.get("special_conditions") ?? "") || null;

  if (!requestId || !vendorId) return { error: "Missing request or vendor" };
  if (totalAmount <= 0) return { error: "Enter a valid total price" };

  const { data: vendor } = await supabase.from("vendors").select("status").eq("id", vendorId).single();
  if (!vendor || vendor.status !== "verified") return { error: "Your business must be verified to submit quotations" };

  const { data: existingRec } = await supabase
    .from("quotation_recipients")
    .select("id")
    .eq("quotation_request_id", requestId)
    .eq("vendor_id", vendorId)
    .maybeSingle();

  if (!existingRec) {
    await supabase.from("quotation_recipients").insert({
      quotation_request_id: requestId,
      vendor_id: vendorId,
      status: "quoted",
    });
  }

  const { data: existingQuote } = await supabase
    .from("quotations")
    .select("id")
    .eq("quotation_request_id", requestId)
    .eq("vendor_id", vendorId)
    .maybeSingle();

  let quotationId = existingQuote?.id as string | undefined;

  if (!quotationId) {
    const { data: qIns, error: qErr } = await supabase
      .from("quotations")
      .insert({
        quotation_request_id: requestId,
        vendor_id: vendorId,
        status: "sent",
        total_amount: totalAmount,
        valid_until: validUntil,
        payment_terms: paymentTerms,
        special_conditions: specialConditions,
      })
      .select("id")
      .single();
    if (qErr || !qIns) return { error: qErr?.message ?? "Failed to save quotation" };
    quotationId = qIns.id;
  } else {
    await supabase
      .from("quotations")
      .update({
        status: "sent",
        total_amount: totalAmount,
        valid_until: validUntil,
        payment_terms: paymentTerms,
        special_conditions: specialConditions,
        updated_at: new Date().toISOString(),
      })
      .eq("id", quotationId);
  }

  const { data: versions } = await supabase
    .from("quotation_versions")
    .select("version_number")
    .eq("quotation_id", quotationId)
    .order("version_number", { ascending: false })
    .limit(1);
  const nextVer = ((versions?.[0]?.version_number as number | undefined) ?? 0) + 1;

  const { data: ver, error: verErr } = await supabase
    .from("quotation_versions")
    .insert({
      quotation_id: quotationId,
      version_number: nextVer,
      total_amount: totalAmount,
      subtotal: totalAmount,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (verErr || !ver) return { error: verErr?.message ?? "Failed to save quotation version" };

  await supabase
    .from("quotations")
    .update({ current_version_id: ver.id })
    .eq("id", quotationId);

  await supabase
    .from("quotation_recipients")
    .update({ status: "quoted" })
    .eq("quotation_request_id", requestId)
    .eq("vendor_id", vendorId);

  revalidatePath(`/public-requests/${requestId}`);
  revalidatePath("/vendor/dashboard");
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
    const { data: existingEvent } = await supabase
      .from("events")
      .select("id")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existingEvent?.id) {
      eventId = existingEvent.id as string;
    } else {
      const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      const { data: newEv } = await supabase
        .from("events")
        .insert({
          customer_id: user.id,
          event_name: "Draft Event",
          event_type: "Other",
          event_date: future,
          guest_count: 100,
          event_location: "Dhaka",
        })
        .select("id")
        .single();
      eventId = (newEv?.id as string | undefined) ?? "";
    }
  }

  if (!eventId) redirect("/event-cart");

  await supabase.from("event_cart_items").insert({
    customer_id: user.id,
    event_id: eventId,
    vendor_id: vendorId,
    package_id: String(fd.get("package_id") ?? "") || null,
    menu_item_id: String(fd.get("menu_item_id") ?? "") || null,
    item_name: String(fd.get("item_name") ?? "Catering Item"),
    quantity: Math.max(1, num(fd.get("quantity"), 1)),
    unit: String(fd.get("unit") ?? "serving"),
    unit_price: num(fd.get("unit_price"), 0),
    notes: String(fd.get("notes") ?? "") || null,
  });

  revalidatePath("/event-cart");
  redirect("/event-cart");
}

export async function removeEventCartItemAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const id = String(fd.get("id") ?? "");
  if (!id) return;
  await supabase.from("event_cart_items").delete().eq("id", id);
  revalidatePath("/event-cart");
}

export async function updateEventCartQtyAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const id = String(fd.get("id") ?? "");
  const qty = Math.max(1, num(fd.get("quantity"), 1));
  if (!id) return;
  await supabase.from("event_cart_items").update({ quantity: qty }).eq("id", id);
  revalidatePath("/event-cart");
}

export async function checkoutEventCartAction(fd: FormData): Promise<void> {
  const supabase = createClient();
  const eventId = String(fd.get("event_id") ?? "");
  if (!eventId) redirect("/event-cart");

  const { data, error } = await supabase.rpc("checkout_multi_vendor_cart", {
    p_event_id: eventId,
  });
  if (error || !data) {
    redirect(`/event-cart?error=${encodeURIComponent(error?.message ?? "Checkout failed")}`);
  }
  redirect(`/my-events/${eventId}`);
}

export async function sendMessageAction(fd: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const recipientId = String(fd.get("recipient_id") ?? "");
  const body = String(fd.get("body") ?? "").trim();
  const requestId = String(fd.get("quotation_request_id") ?? "") || null;
  if (!recipientId || !body) return { error: "Message body required" };

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    recipient_id: recipientId,
    quotation_request_id: requestId,
    body,
  });
  if (error) return { error: error.message };
  revalidatePath("/messages");
  return { success: true };
}
