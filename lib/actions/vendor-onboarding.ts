"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function getCtx() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let { data: vm } = await supabase
    .from("vendor_members").select("vendor_id")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();

  if (!vm?.vendor_id) {
    try {
      const { data: newId } = await supabase.rpc("ensure_my_vendor");
      if (newId) vm = { vendor_id: newId };
    } catch {}
  }
  if (!vm?.vendor_id) redirect("/vendor/register?error=no_vendor");
  return { supabase, vendorId: String(vm.vendor_id), user };
}

export async function saveVendorOnboardingAction(formData: FormData): Promise<void> {
  const { supabase, vendorId } = await getCtx();
  const business_name = String(formData.get("business_name") || "").trim();
  const business_type = String(formData.get("business_type") || "").trim() || null;
  const description = String(formData.get("description") || "").trim() || null;
  const city = String(formData.get("city") || "").trim() || null;
  const district = String(formData.get("district") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const min_order_quantity = Number(formData.get("min_order_quantity") || 0) || null;
  const lead_time_hours = Number(formData.get("lead_time_hours") || 0) || null;
  const yearsRaw = String(formData.get("years_experience") || "").trim();
  const years_experience = yearsRaw ? Number(yearsRaw) : null;

  if (!business_name) redirect("/vendor/onboarding?error=missing_name");

  const payload: any = {
    business_name, business_type, description, city, district, phone,
    min_order_quantity, lead_time_hours,
    years_experience: years_experience !== null && Number.isFinite(years_experience) ? years_experience : null,
  };

  const { error } = await supabase.from("vendors").update(payload).eq("id", vendorId);
  if (error) redirect(`/vendor/onboarding?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/vendor/onboarding");
  revalidatePath("/vendor/profile-builder");
  revalidatePath("/caterers");
  redirect("/vendor/onboarding?saved=1");
}

export async function submitVendorVerificationAction(): Promise<void> {
  const { supabase, vendorId } = await getCtx();
  const { data: vendor } = await supabase.from("vendors").select("business_name, status").eq("id", vendorId).maybeSingle();
  if (!vendor) redirect("/vendor/onboarding?error=not_found");

  const current = String(vendor.status || "").toLowerCase();
  if (current === "verified") redirect("/vendor/onboarding?already_verified=1");

  const { error } = await supabase.from("vendors").update({ status: "submitted" }).eq("id", vendorId);
  if (error) redirect(`/vendor/onboarding?error=${encodeURIComponent(error.message)}`);

  const { data: admins } = await supabase.from("user_roles").select("user_id").eq("role", "admin");
  const rows = ((admins ?? []) as any[]).map((a) => ({
    user_id: a.user_id,
    type: "verification",
    title: "New Vendor Verification Request",
    body: `${vendor.business_name || "A vendor"} submitted their business for verification.`,
    link: "/admin/verifications",
  }));
  if (rows.length) {
    try { await supabase.from("notifications").insert(rows); } catch {}
  }

  revalidatePath("/vendor/onboarding");
  revalidatePath("/admin/verifications");
  redirect("/vendor/onboarding?submitted=1");
}

export async function uploadVendorDocumentAction(formData: FormData): Promise<void> {
  const { supabase, vendorId } = await getCtx();
  const docType = String(formData.get("document_type") || "other").trim();
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) redirect("/vendor/onboarding?error=no_file");
  if (file.size > 5 * 1024 * 1024) redirect("/vendor/onboarding?error=file_too_large");

  const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) redirect("/vendor/onboarding?error=invalid_file_type");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${vendorId}/${Date.now()}-${safeName}`;

  const { error: upErr } = await supabase.storage.from("vendor-documents").upload(path, file, { upsert: true });
  if (upErr) redirect(`/vendor/onboarding?error=${encodeURIComponent(upErr.message)}`);

  const { error: insErr } = await supabase.from("vendor_documents").insert({
    vendor_id: vendorId,
    document_type: docType,
    file_url: path,
    status: "submitted",
  });
  if (insErr) redirect(`/vendor/onboarding?error=${encodeURIComponent(insErr.message)}`);

  revalidatePath("/vendor/onboarding");
  redirect("/vendor/onboarding?doc_uploaded=1");
}