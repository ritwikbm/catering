"use server";

import { requireReadableDocuments } from "@/lib/verification-documents";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateVendorVerificationAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Unauthorized");

  const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
  if (roleError || !isAdmin) throw new Error("Unauthorized");

  const vendorId = String(formData.get("vendor_id") || "").trim();
  const action = String(formData.get("action") || "").trim();
  const note = String(formData.get("note") || "").trim().slice(0, 2000);

  if (!vendorId) throw new Error("Vendor is required");

  const statusByAction: Record<string, string> = {
    approve: "verified",
    reject: "rejected",
    suspend: "suspended",
    request_action: "action_required",
  };
  const newStatus = statusByAction[action];
  if (!newStatus) throw new Error("Invalid verification action");

  if (newStatus === "verified") await requireReadableDocuments(supabase, vendorId);

  const { data, error } = await supabase.rpc("admin_set_vendor_status", {
    p_vendor_id: vendorId,
    p_status: newStatus,
    p_note: note || null,
  });

  if (error) throw new Error(error.message);
  if (data === false) throw new Error("Vendor status was not updated");

  revalidatePath("/admin/verifications");
  revalidatePath("/admin/registrations.ts");
  revalidatePath("/admin");
  revalidatePath("/caterers");
}
