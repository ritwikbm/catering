"use server";

import { requireReadableDocuments } from "@/lib/verification-documents";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin(supabase: any) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Unauthorized");
  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || !isAdmin) throw new Error("Unauthorized");
}

function requiredValue(formData: FormData, key: string, maxLength = 200) {
  const value = String(formData.get(key) ?? "").trim();
  if (!value || value.length > maxLength) throw new Error(`Invalid ${key}`);
  return value;
}

async function runAdminRpc(supabase: any, name: string, args: Record<string, unknown>) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  if (data === false) throw new Error("Admin action was not applied");
  return data;
}

export async function adminVendorAction(formData: FormData) {
  const supabase = await createClient();
  await requireAdmin(supabase);
  const vendorId = requiredValue(formData, "vendor_id", 64);
  const action = requiredValue(formData, "action", 32);
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);
  const statusByAction: Record<string, string> = {
    approve: "verified",
    reject: "rejected",
    suspend: "suspended",
    reactivate: "verified",
    request_action: "action_required",
  };
  const status = statusByAction[action];
  if (!status) throw new Error("Invalid vendor action");

  if (status === "verified") await requireReadableDocuments(supabase, vendorId);

  await runAdminRpc(supabase, "admin_set_vendor_status", {
    p_vendor_id: vendorId,
    p_status: status,
    p_note: note || null,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/verifications");
  revalidatePath("/admin/registrations.ts");
  revalidatePath("/admin/vendors");
  revalidatePath("/caterers");
}

export async function adminUserAction(formData: FormData) {
  const supabase = await createClient();
  await requireAdmin(supabase);
  const userId = requiredValue(formData, "user_id", 64);
  const action = requiredValue(formData, "action", 32);
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);
  if (action !== "suspend" && action !== "reactivate") {
    throw new Error("Invalid user action");
  }

  await runAdminRpc(supabase, "admin_set_user_suspended", {
    p_user_id: userId,
    p_suspended: action === "suspend",
    p_note: note || null,
  });
  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function adminOrderAction(formData: FormData) {
  const supabase = await createClient();
  await requireAdmin(supabase);
  const orderId = requiredValue(formData, "order_id", 64);
  const status = requiredValue(formData, "status", 64);
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 2000);
  const allowed = new Set([
    "draft", "pending_vendor_confirmation", "quotation_sent",
    "awaiting_customer_acceptance", "awaiting_payment", "confirmed",
    "preparing", "ready_for_dispatch", "out_for_delivery", "delivered",
    "completed", "cancellation_requested", "cancelled", "disputed",
    "refunded", "awaiting_confirmation", "in_preparation", "ready",
  ]);
  if (!allowed.has(status)) throw new Error("Invalid order status");

  await runAdminRpc(supabase, "admin_override_order", {
    p_order_id: orderId,
    p_status: status,
    p_reason: reason || null,
  });
  revalidatePath("/admin");
  revalidatePath("/admin/orders.ts");
  revalidatePath("/admin/confirmations.ts");
  revalidatePath(`/orders/${orderId}`);
}

export async function adminDisputeAction(formData: FormData) {
  const supabase = await createClient();
  await requireAdmin(supabase);
  const disputeId = requiredValue(formData, "dispute_id", 64);
  const status = requiredValue(formData, "status", 64);
  const resolution = String(formData.get("resolution") ?? "").trim().slice(0, 2000);
  const allowed = new Set(["open", "investigating", "resolved", "closed"]);
  if (!allowed.has(status)) throw new Error("Invalid dispute status");

  await runAdminRpc(supabase, "admin_update_dispute", {
    p_dispute_id: disputeId,
    p_status: status,
    p_resolution: resolution || null,
  });
  revalidatePath("/admin/disputes.ts");
  revalidatePath("/admin");
}
