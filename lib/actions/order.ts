"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type OrderActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

const orderSchema = z.object({
  vendor_id: z.string().uuid("Invalid vendor"),
  event_type: z.string().trim().min(1, "Select an event type"),
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid event date"),
  event_time: z.string().trim().optional(),
  guest_count: z.coerce.number().int().min(1, "Guest count must be at least 1"),
  delivery_address: z.string().trim().min(5, "Enter delivery address"),
  special_instructions: z.string().trim().optional(),
});

export async function createMenuOrderAction(
  _prev: OrderActionResult,
  formData: FormData
): Promise<OrderActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const raw = Object.fromEntries(formData);
  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const d = parsed.data;

  // ভেন্ডরের মেনু আইটেমগুলো ফেচ করা (দাম সার্ভার থেকেই নেওয়া হবে)
  const { data: menuItems, error: menuErr } = await supabase
    .from("menu_items")
    .select("id, vendor_id, name, price, serving_size, min_quantity, is_available")
    .eq("vendor_id", d.vendor_id)
    .eq("is_available", true);

  if (menuErr || !menuItems) {
    return { error: { _form: ["Could not load vendor menu"] } };
  }

  const selectedItems: {
    menu_item_id: string;
    name: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }[] = [];

  for (const item of menuItems) {
    const selected = formData.get(`select_${item.id}`);
    if (!selected) continue;

    const qty = Number(formData.get(`qty_${item.id}`) || 0);
    const minQty = Number(item.min_quantity || 1);

    if (!Number.isFinite(qty) || qty < minQty) {
      return {
        error: {
          _form: [
            `Quantity for "${item.name}" must be at least ${minQty}`,
          ],
        },
      };
    }

    const unitPrice = Number(item.price || 0);
    selectedItems.push({
      menu_item_id: item.id,
      name: item.name,
      quantity: qty,
      unit_price: unitPrice,
      line_total: qty * unitPrice,
    });
  }

  if (selectedItems.length === 0) {
    return {
      error: {
        _form: ["Select at least one menu item to place an order"],
      },
    };
  }

  const subtotal = selectedItems.reduce((sum, it) => sum + it.line_total, 0);
  const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;

  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_id: user.id,
      vendor_id: d.vendor_id,
      status: "awaiting_confirmation",
      payment_status: "unpaid",
      event_type: d.event_type,
      event_date: d.event_date,
      event_time: d.event_time || null,
      guest_count: d.guest_count,
      delivery_address: d.delivery_address,
      special_instructions: d.special_instructions || null,
      subtotal,
      discount_total: 0,
      delivery_charge: 0,
      service_charge: 0,
      tax_total: 0,
      platform_commission: 0,
      vendor_payable: subtotal,
      grand_total: subtotal,
      currency: "BDT",
      ordering_method: "menu_direct",
    })
    .select("id")
    .single();

  if (orderErr || !order) {
    return {
      error: {
        _form: [orderErr?.message || "Failed to create order"],
      },
    };
  }

  const orderItemsRows = selectedItems.map((it, idx) => ({
    order_id: order.id,
    description: it.name,
    quantity: it.quantity,
    unit_price: it.unit_price,
    per_person: false,
    line_total: it.line_total,
    sort_order: idx,
  }));

  const { error: itemsErr } = await supabase
    .from("order_items")
    .insert(orderItemsRows);

  if (itemsErr) {
    await supabase.from("orders").delete().eq("id", order.id);
    return { error: { _form: [itemsErr.message] } };
  }

  revalidatePath("/orders");
  revalidatePath("/dashboard");
  redirect(`/orders/${order.id}?created=1`);
}
// ... existing code ...

// Admin action to manually confirm a payment for an order
export async function confirmManualPaymentAction(
  prevState: any,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const orderId = String(formData.get("order_id") || "");
  if (!orderId) {
    return { error: "Missing order ID" };
  }

  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
    })
    .eq("id", orderId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath(`/orders/${orderId}`);

  return { success: true };
}
export async function confirmManualPaymentAction(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const paymentId = String(formData.get("payment_id") || "");
  if (!paymentId) return;

  await supabase
    .from("orders")
    .update({ payment_status: "paid" })
    .eq("id", paymentId);

  revalidatePath("/admin");
  revalidatePath(`/orders/${paymentId}`);
}