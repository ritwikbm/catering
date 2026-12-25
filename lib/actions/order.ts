"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type PaymentMethod = Database["public"]["Enums"]["payment_method"];

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

export async function updateOrderStatusAction(formData: FormData) {
  const supabase = createClient();
  const orderId = String(formData.get("order_id") ?? "");
  const status = String(formData.get("status") ?? "") as OrderStatus;
  const note = String(formData.get("note") ?? "") || null;

  if (!orderId || !status) return;

  const { error } = await supabase.rpc("update_order_status", {
    p_order_id: orderId,
    p_new_status: status,
    p_note: note,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/vendor/dashboard");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function submitPaymentProofAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = createClient();
  const orderId = String(formData.get("order_id") ?? "");
  const method = String(formData.get("method") ?? "manual") as PaymentMethod;
  const providerRef = String(formData.get("provider_ref") ?? "").trim();

  if (!orderId) return { error: { _form: ["Missing order"] } };
  if (!providerRef) return { error: { provider_ref: ["Enter transaction/reference number"] } };

  const { error } = await supabase.rpc("submit_manual_payment", {
    p_order_id: orderId,
    p_method: method,
    p_provider_ref: providerRef,
  });

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function confirmManualPaymentAction(formData: FormData) {
  const supabase = createClient();
  const paymentId = String(formData.get("payment_id") ?? "");
  if (!paymentId) return;

  const { error } = await supabase.rpc("confirm_manual_payment", {
    p_payment_id: paymentId,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}
