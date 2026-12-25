"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function adminVendorAction(formData: FormData) {
  const supabase = createClient();
  const vendorId = String(formData.get("vendor_id") || "").trim();
  const action = String(formData.get("action") || "").trim();
  const note = String(formData.get("note") || "").trim();
  if (!vendorId || !action) return;

  let status = "submitted";
  if (action === "approve") status = "verified";
  if (action === "reject") status = "rejected";
  if (action === "suspend") status = "suspended";
  if (action === "reactivate") status = "verified";

  await supabase.rpc("admin_set_vendor_status", {
    p_vendor_id: vendorId,
    p_status: status,
    p_note: note || null,
  });

  revalidatePath("/admin/vendors");
  revalidatePath("/admin/verifications");
  revalidatePath("/admin");
}

export async function adminUserAction(formData: FormData) {
  const supabase = createClient();
  const userId = String(formData.get("user_id") || "").trim();
  const action = String(formData.get("action") || "").trim();
  const note = String(formData.get("note") || "").trim();
  if (!userId || !action) return;

  const suspended = action === "suspend";
  await supabase.rpc("admin_set_user_suspended", {
    p_user_id: userId,
    p_suspended: suspended,
    p_note: note || null,
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function adminOrderAction(formData: FormData) {
  const supabase = createClient();
  const orderId = String(formData.get("order_id") || "").trim();
  const status = String(formData.get("status") || "").trim();
  const reason = String(formData.get("reason") || "").trim();
  if (!orderId || !status) return;

  await supabase.rpc("admin_override_order", {
    p_order_id: orderId,
    p_status: status,
    p_reason: reason || null,
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin/confirmations");
  revalidatePath(`/orders/${orderId}`);
}

export async function adminDisputeAction(formData: FormData) {
  const supabase = createClient();
  const disputeId = String(formData.get("dispute_id") || "").trim();
  const status = String(formData.get("status") || "").trim();
  const resolution = String(formData.get("resolution") || "").trim();
  if (!disputeId || !status) return;

  await supabase.rpc("admin_update_dispute", {
    p_dispute_id: disputeId,
    p_status: status,
    p_resolution: resolution || null,
  });

  revalidatePath("/admin/disputes");
  revalidatePath("/admin");
}