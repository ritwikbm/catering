"use server";

import { requireReadableDocuments } from "@/lib/verification-documents";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setVendorStatusAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const vendorId = String(formData.get("vendor_id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const notes = String(formData.get("approval_notes") ?? "").trim() || null;
  const allowed = ["draft", "pending_verification", "action_required", "verified", "rejected", "suspended", "submitted", "pending", "under_review", "approved"];
  if (!vendorId || !allowed.includes(status)) return;

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) throw new Error("Unauthorized");

  if (status === "verified" || status === "approved") await requireReadableDocuments(supabase, vendorId);

  const { error } = await supabase.rpc("admin_set_vendor_status", {
    p_vendor_id: vendorId,
    p_status: status,
    p_note: notes,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
  revalidatePath("/admin/verifications");
  revalidatePath("/caterers");
}
