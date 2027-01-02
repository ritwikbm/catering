"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

const quoteItemSchema = z.object({
  description: z.string().trim().min(1).max(500),
  quantity: z.coerce.number().positive().max(99999999.99).multipleOf(0.01),
  unit_price: z.coerce.number().min(0).max(99999999.99).multipleOf(0.01),
  per_person: z.boolean().optional(),
});

const buildQuotationSchema = z.object({
  quotation_request_id: z.string().uuid(),
  vendor_id: z.string().uuid(),
  event_item_id: z.string().uuid().optional(),
  subtotal: z.coerce.number().min(0),
  service_charge: z.coerce.number().min(0).default(0),
  delivery_charge: z.coerce.number().min(0).default(0),
  discount: z.coerce.number().min(0).default(0),
  tax: z.coerce.number().min(0).default(0),
  total_amount: z.coerce.number().min(0),
  valid_until: z.string().optional(),
  payment_terms: z.string().optional(),
  special_conditions: z.string().optional(),
  notes: z.string().optional(),
  items_json: z.string().optional(),
});

export async function submitQuotationAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = buildQuotationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const expectedTotal = d.subtotal + d.service_charge + d.delivery_charge - d.discount + d.tax;
  if (d.discount > d.subtotal + d.service_charge + d.delivery_charge || Math.round(expectedTotal * 100) !== Math.round(d.total_amount * 100)) {
    return { error: { total_amount: ["The quotation total does not match its price breakdown."] } };
  }

  let items: z.infer<typeof quoteItemSchema>[] = [];
  if (d.items_json) {
    let raw: unknown;
    try {
      raw = JSON.parse(d.items_json);
    } catch {
      return { error: { items_json: ["Quotation items are not valid JSON."] } };
    }
    if (!Array.isArray(raw)) return { error: { items_json: ["Quotation items must be a list."] } };
    const parsedItems = raw.map((item) => quoteItemSchema.safeParse(item));
    if (parsedItems.some((item) => !item.success)) {
      return { error: { items_json: ["One or more quotation items are invalid."] } };
    }
    items = parsedItems.map((item) => (item as { success: true; data: z.infer<typeof quoteItemSchema> }).data);
  }

  if (items.length === 0) {
    items = [{
      description: d.event_item_id ? "Event item quotation" : "Catering quotation",
      quantity: 1,
      unit_price: d.subtotal,
      per_person: false,
    }];
  }

  // Multiply hundredths first, then round each positive line to cents like PostgreSQL.
  const itemSubtotal = items.reduce((sum, item) => {
    const units = Math.round(item.quantity * 100);
    const cents = Math.round(item.unit_price * 100);
    return sum + Math.round((units * cents) / 100);
  }, 0);
  if (itemSubtotal !== Math.round(d.subtotal * 100)) {
    return { error: { subtotal: ["The line items do not add up to the quotation subtotal."] } };
  }

  const payload = {
    subtotal: d.subtotal,
    service_charge: d.service_charge,
    delivery_charge: d.delivery_charge,
    discount: d.discount,
    tax: d.tax,
    total_amount: d.total_amount,
    valid_until: d.valid_until || null,
    payment_terms: d.payment_terms || null,
    special_conditions: d.special_conditions || null,
    notes: d.notes || null,
    items: items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
      per_person: Boolean(item.per_person),
    })),
  };

  const { error } = await supabase.rpc("submit_vendor_quotation", {
    p_request_id: d.quotation_request_id,
    p_vendor_id: d.vendor_id,
    p_event_item_id: d.event_item_id || null,
    p_payload: payload,
  });

  if (error) {
    const message = String(error.message || "").toLowerCase();
    const code = message.includes("not verified") ? "not_verified"
      : message.includes("not eligible") || message.includes("not authorized") ? "not_eligible"
      : message.includes("not open") ? "request_unavailable"
      : message.includes("not available") ? "item_unavailable"
      : "quotation_save_failed";
    redirect(`/vendor/rfqs/${d.quotation_request_id}?error=${code}`);
  }

  await supabase.rpc("notify_related_participants", {
    p_entity_type: "request",
    p_entity_id: d.quotation_request_id,
    p_direction: "customer",
    p_type: "quotation",
    p_title: "New Catering Offer",
    p_body: "A caterer sent you an offer.",
    p_link: `/dashboard/requests/${d.quotation_request_id}`,
  });

  revalidatePath("/vendor/dashboard");
  revalidatePath(`/vendor/rfqs/${d.quotation_request_id}`);
  revalidatePath(`/dashboard/requests/${d.quotation_request_id}`);
  return { success: true };
}

export async function acceptQuotationAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const quotationId = String(formData.get("quotation_id") ?? "").trim();
  if (!quotationId) redirect("/dashboard");

  const { data: orderId, error } = await supabase.rpc("accept_customer_quotation", {
    p_quotation_id: quotationId,
  });

  if (error || !orderId) {
    redirect(`/dashboard?error=${encodeURIComponent(error?.message ?? "Could not accept quotation")}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activity");
  revalidatePath("/vendor/dashboard");
  redirect(`/orders/${orderId}`);
}
