
"use server";

import { cookies } from "next/headers";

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
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid event date"),
  event_time: z.string().trim().optional(),
  guest_count: z.coerce.number().int().min(1, "Guest count must be at least 1"),
  delivery_address: z.string().trim().min(5, "Enter delivery address"),
  special_instructions: z.string().trim().optional(),
});

const paymentProofSchema = z.object({
  order_id: z.string().uuid("Invalid order"),
  method: z.enum(["bkash", "nagad", "card", "bank_transfer", "cash", "manual"]),
  provider_ref: z.string().trim().min(3, "Enter a valid transaction reference"),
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

const VENDOR_TRANSITIONS: Record<string, string[]> = {
  confirmed: ["preparing"],
  preparing: ["ready_for_dispatch"],
  ready_for_dispatch: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: ["completed"],
};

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
          _form: [`Quantity for "${item.name}" must be at least ${minQty}`],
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

  const subtotal = selectedItems.reduce((sum, item) => sum + item.line_total, 0);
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

  const orderItemsRows = selectedItems.map((item, index) => ({
    order_id: order.id,
    description: item.name,
    quantity: item.quantity,
    unit_price: item.unit_price,
    per_person: false,
    line_total: item.line_total,
    sort_order: index,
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

export async function submitPaymentProofAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: { _form: ["Please login to submit payment proof"] },
    };
  }

  const parsed = paymentProofSchema.safeParse({
    order_id: formData.get("order_id"),
    method: formData.get("method"),
    provider_ref: formData.get("provider_ref"),
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { order_id, method, provider_ref } = parsed.data;

  const { error: paymentError } = await supabase.rpc(
    "submit_manual_payment",
    {
      p_order_id: order_id,
      p_method: method,
      p_provider_ref: provider_ref,
    }
  );

  if (paymentError) {
    return {
      error: {
        _form: [paymentError.message || "Could not submit payment proof"],
      },
    };
  }

  revalidatePath(`/orders/${order_id}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");

  return { success: true };
}

/**
 * Order status changes:
 * - Customers cannot directly change order status.
 * - Vendors can only move an order through the next delivery stage.
 * - Admins can apply an allowed operational status.
 * The database RPC performs the final authorization and update.
 */
export async function updateOrderStatusAction(formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const orderId = String(
    formData.get("order_id") || formData.get("id") || ""
  ).trim();

  const status = String(formData.get("status") || "").trim();

  if (
    !orderId ||
    !ALLOWED_ORDER_STATUSES.includes(
      status as (typeof ALLOWED_ORDER_STATUSES)[number]
    )
  ) {
    return;
  }

  const { data: order } = await supabase
    .from("orders")
    .select("id, vendor_id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) return;

  const [{ data: isAdmin }, { data: isVendor }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("is_vendor_member", { p_vendor: order.vendor_id }),
  ]);

  const currentStatus = String(order.status || "");

  if (Boolean(isAdmin)) {
    // Admin authorization is checked again inside the database RPC.
  } else if (Boolean(isVendor)) {
    const permittedNextStatuses = VENDOR_TRANSITIONS[currentStatus] || [];
    if (!permittedNextStatuses.includes(status)) return;
  } else {
    return;
  }

  if (currentStatus === status) return;

  const { error } = await supabase.rpc("update_order_status", {
    p_order_id: orderId,
    p_new_status: status as any,
    p_note: "Status updated through the application",
  });

  if (error) return;

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  revalidatePath("/admin");
}

export async function confirmManualPaymentAction(formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const paymentId = String(formData.get("payment_id") || "").trim();
  if (!paymentId) return;

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return;

  const { data: payment } = await supabase
    .from("payments")
    .select("id, order_id")
    .eq("id", paymentId)
    .maybeSingle();

  if (!payment) return;

  const { error } = await supabase.rpc("confirm_manual_payment", {
    p_payment_id: paymentId,
  });

  if (error) return;

  if (payment.order_id) {
    revalidatePath(`/orders/${payment.order_id}`);
  }

  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}


/**
 * Admin-only workspace preview switch.
 * The selected mode is stored in a short-lived, HTTP-only cookie and is
 * only read by the server-side AppShell. This never changes database roles.
 */
export async function switchRoleModeAction(formData: FormData): Promise<void> {
  const mode = String(formData.get("mode") || "").trim();

  if (mode !== "admin" && mode !== "vendor" && mode !== "customer") {
    return;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Never trust the client-side canAdmin flag; verify the role on the server.
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || isAdmin !== true) {
    redirect("/dashboard");
  }

  const cookieStore = cookies();
  cookieStore.set("caterhub_mode", mode, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  revalidatePath("/", "layout");
  redirect(mode === "admin" ? "/admin" : mode === "vendor" ? "/vendor/dashboard" : "/dashboard");
}
