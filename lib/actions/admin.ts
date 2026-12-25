"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setVendorStatusAction(formData: FormData) {
  const supabase = createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) throw new Error("Unauthorized");

  const vendorId = String(formData.get("vendor_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const notes = String(formData.get("approval_notes") ?? "").trim() || null;
  const allowed = ["draft", "pending_verification", "action_required", "verified", "rejected", "suspended"];
  if (!vendorId || !allowed.includes(status)) return;

  await supabase
    .from("vendors")
    .update({
      status,
      approval_notes: notes,
      verified_at: status === "verified" ? new Date().toISOString() : null,
    })
    .eq("id", vendorId);

  revalidatePath("/admin");
  revalidatePath("/caterers");
}
