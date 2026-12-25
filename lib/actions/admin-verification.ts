"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateVendorVerificationAction(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const vendorId = String(formData.get("vendor_id") || "").trim();
  const action = String(formData.get("action") || "").trim();
  const note = String(formData.get("note") || "").trim();

  if (!vendorId || !action) return;

  let newStatus = "submitted";
  if (action === "approve") newStatus = "verified";
  if (action === "reject") newStatus = "rejected";
  if (action === "suspend") newStatus = "suspended";
  if (action === "request_action") newStatus = "submitted";

  const { error } = await supabase.rpc("admin_set_vendor_status", {
    p_vendor_id: vendorId,
    p_status: newStatus,
    p_note: note || null,
  });

  if (error) {
    console.error("admin_set_vendor_status error:", error.message);
    return;
  }

  revalidatePath("/admin/verifications");
  revalidatePath("/admin");
  revalidatePath("/caterers");
}