"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

export type OrderActionResult = ActionResult;

const orderSchema = z.object({
  vendor_id: z.string().uuid("Invalid vendor"),
  event_type: z.string().trim().min(1, "Select an event type"),
  event_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid event date"),
  event_time: z.string().trim().optional(),
  guest_count: z.coerce.number().int().min(1, "Guest count must be at least 1"),
  delivery_address: z.string().trim().min(5, "Enter delivery address"),
  special_instructions: z.string().trim().optional(),
});

const paymentProofSchema = z.object({
  order_id: z.string().uuid("Invalid order"),
  method: z.string().trim().min(1, "Select payment method"),
  provider_ref: z.string().trim().min(3, "Enter a valid transaction reference").max(200),
});

const ALLOWED_ORDER_STATUSES = [
  "awaiting_confirmation",
  "confirmed",
  "preparing",
  "ready_for_dispatch",
  "out_for_delivery",
  "delivered",
  "completed",
  "cancellation_requested",
  "cancelled",
  "disputed",
  "refunded",
] as const;

export async function createMenuOrderAction(
  _prev: OrderActionResult,
  formData: FormData
): Promise<OrderActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = orderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const { data: menuItems, error: menuErr } = await supabase
    .from("menu_items")
    .select("id, vendor_id, name, price, min_quantity, is_available")
    .eq("vendor_id", d.vendor_id)
    .eq("is_available", true);

  if (menuErr || !menuItems) return { error: { _form: ["Could not load vendor menu"] } };

  const selectedItems: { menu_item_id: string; quantity: number }[] = [];
  for (const item of menuItems) {
    if (!formData.get(`select_${item.id}`)) continue;
    const quantity = Number(formData.get(`qty_${item.id}`) || 0);
    const minQuantity = Number(item.min_quantity || 1);
    if (!Number.isFinite(quantity) || quantity < minQuantity) {
      return { error: { _form: [`Quantity for "${item.name}" must be at least ${minQuantity}`] } };
    }
    selectedItems.push({ menu_item_id: item.id, quantity });
  }

  if (!selectedItems.length) return { error: { _form: ["Select at least one menu item to place an order"] } };

  const { data: orderId, error } = await supabase.rpc("create_customer_menu_order", {
    p_vendor_id: d.vendor_id,
    p_event_type: d.event_type,
    p_event_date: d.event_date,
    p_event_time: d.event_time || null,
    p_guest_count: d.guest_count,
    p_delivery_address: d.delivery_address,
    p_special_instructions: d.special_instructions || null,
    p_items: selectedItems,
  });

  if (error || !orderId) {
    const message = String(error?.message || "").toLowerCase();
    const friendly = message.includes("unavailable") ? "A selected menu item is no longer available. Refresh and try again."
      : message.includes("minimum quantity") ? (error?.message || "A selected item is below its minimum quantity.")
      : message.includes("verified") ? "This caterer is not currently accepting orders."
      : "Could not place your order. Please review the details and try again.";
    return { error: { _form: [friendly] } };
  }

  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/vendor/my-work");
  redirect(`/orders/${orderId}?created=1`);
}

export async function submitPaymentProofAction(
  _prev: OrderActionResult,
  formData: FormData
): Promise<OrderActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: { _form: ["Please login to submit payment proof"] } };

  const parsed = paymentProofSchema.safeParse({
    order_id: formData.get("order_id"),
    method: formData.get("method"),
    provider_ref: formData.get("provider_ref"),
  });
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const { order_id, method, provider_ref } = parsed.data;
  const { data: order } = await supabase.from("orders")
    .select("id, customer_id, payment_status, status")
    .eq("id", order_id)
    .maybeSingle();

  if (order?.customer_id !== user.id) return { error: { _form: ["Order not found or unauthorized"] } };
  if (["cancelled", "refunded"].includes(String(order.status)) || ["paid", "refunded"].includes(String(order.payment_status))) {
    return { error: { _form: ["This order cannot accept another payment proof"] } };
  }

  const { error } = await supabase.rpc("submit_manual_payment", {
    p_order_id: order_id,
    p_method: method,
    p_provider_ref: provider_ref,
  });

  if (error) {
    const message = String(error.message || "").toLowerCase();
    const friendly = message.includes("already been used") ? "This transaction reference has already been used."
      : message.includes("does not accept") ? "This order does not accept another payment."
      : message.includes("not authorized") ? "You are not authorised to submit payment for this order."
      : "Could not submit payment proof. Please check the details and try again.";
    return { error: { _form: [friendly] } };
  }

  revalidatePath(`/orders/${order_id}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { success: true };
}

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const orderId = String(formData.get("order_id") || formData.get("id") || "").trim();
  const status = String(formData.get("status") || "").trim();
  const note = String(formData.get("note") || "").trim() || null;

  if (!orderId || !ALLOWED_ORDER_STATUSES.includes(status as (typeof ALLOWED_ORDER_STATUSES)[number])) return;

  const { error } = await supabase.rpc("update_order_status", {
    p_order_id: orderId,
    p_new_status: status,
    p_note: note,
  });
  if (error) return;

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  revalidatePath("/admin");
}

export async function confirmManualPaymentAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const paymentId = String(formData.get("payment_id") || "").trim();
  if (!paymentId) return;

  const { data: payment } = await supabase.from("payments")
    .select("id, order_id")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment) return;

  const { error } = await supabase.rpc("confirm_manual_payment", {
    p_payment_id: paymentId,
  });
  if (error) return;

  if (payment.order_id) revalidatePath(`/orders/${payment.order_id}`);
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}
