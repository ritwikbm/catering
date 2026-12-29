"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function getCtx() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let { data: vm } = await supabase
    .from("vendor_members").select("vendor_id,role")
    .eq("user_id", user.id).eq("is_active", true).eq("role", "owner").maybeSingle();

  if (!vm?.vendor_id) {
    try {
      const { data: newId } = await supabase.rpc("ensure_my_vendor");
      if (newId) {
        const { data: ownerMembership } = await supabase
          .from("vendor_members")
          .select("vendor_id")
          .eq("vendor_id", newId)
          .eq("user_id", user.id)
          .eq("is_active", true)
          .eq("role", "owner")
          .maybeSingle();
        vm = ownerMembership;
      }
    } catch {}
  }
  if (!vm?.vendor_id) redirect("/vendor/register?error=no_vendor");
  return { supabase, vendorId: String(vm.vendor_id), user };
}

export async function saveVendorOnboardingAction(formData: FormData): Promise<void> {
  const { supabase, vendorId } = await getCtx();
  const business_name = String(formData.get("business_name") || "").trim();
  const requestedBusinessType = String(formData.get("business_type") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const city = String(formData.get("city") || "").trim() || null;
  const district = String(formData.get("district") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const min_order_quantity = Number(formData.get("min_order_quantity") || 0) || null;
  const lead_time_hours = Number(formData.get("lead_time_hours") || 0) || null;
  const yearsRaw = String(formData.get("years_experience") || "").trim();
  const years_experience = yearsRaw ? Number(yearsRaw) : null;

  if (!business_name || business_name.length > 160) {
    redirect("/vendor/onboarding?error=invalid_business_name");
  }

  const { data: currentVendor, error: currentVendorError } = await supabase
    .from("vendors")
    .select("status,business_type")
    .eq("id", vendorId)
    .maybeSingle();
  if (currentVendorError || !currentVendor) {
    redirect("/vendor/onboarding?error=vendor_not_found");
  }

  const isVerified = ["verified", "approved"].includes(String(currentVendor.status || "").toLowerCase());
  const allowedBusinessTypes = new Set([
    "individual_caterer",
    "catering_company",
    "restaurant",
    "home_food",
    "hotel_banquet",
    "event_management",
  ]);
  if (!isVerified && !allowedBusinessTypes.has(requestedBusinessType)) {
    redirect("/vendor/onboarding?error=invalid_business_type");
  }

  const numericFieldsValid =
    (min_order_quantity === null || (Number.isInteger(min_order_quantity) && min_order_quantity >= 0)) &&
    (lead_time_hours === null || (Number.isInteger(lead_time_hours) && lead_time_hours >= 0)) &&
    (years_experience === null || (Number.isInteger(years_experience) && years_experience >= 0));
  if (!numericFieldsValid) {
    redirect("/vendor/onboarding?error=invalid_numeric_value");
  }

  const payload = {
    business_name,
    business_type: isVerified ? currentVendor.business_type : requestedBusinessType,
    description,
    city,
    district,
    phone,
    min_order_quantity,
    lead_time_hours,
    years_experience,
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

  const { error } = await supabase.rpc("submit_vendor_verification", {
    p_vendor_id: vendorId,
  });

  if (error) {
    redirect(`/vendor/onboarding?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/vendor/onboarding");
  revalidatePath("/admin/verifications");
  revalidatePath("/admin");
  redirect("/vendor/onboarding?submitted=1");
}

export async function uploadVendorDocumentAction(formData: FormData): Promise<void> {
  const { supabase, vendorId } = await getCtx();
  const docType = String(formData.get("document_type") || "other").trim();
  const allowedDocTypes = new Set(["trade_license", "nid", "food_safety", "tin", "other"]);
  const file = formData.get("file") as File | null;

  if (!allowedDocTypes.has(docType)) redirect("/vendor/onboarding?error=invalid_document_type");
  if (!file || file.size === 0) redirect("/vendor/onboarding?error=no_file");
  if (file.size > 5 * 1024 * 1024) redirect("/vendor/onboarding?error=file_too_large");

  const allowedMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
  if (!allowedMimeTypes.has(file.type)) redirect("/vendor/onboarding?error=invalid_file_type");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
  const path = `${vendorId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("vendor-documents")
    .upload(path, file, { upsert: false, contentType: file.type });
  if (uploadError) {
    redirect(`/vendor/onboarding?error=${encodeURIComponent(uploadError.message)}`);
  }

  const { error: insertError } = await supabase.from("vendor_documents").insert({
    vendor_id: vendorId,
    doc_type: docType,
    document_type: docType,
    file_path: path,
    file_url: path,
  });

  if (insertError) {
    await supabase.storage.from("vendor-documents").remove([path]);
    redirect(`/vendor/onboarding?error=${encodeURIComponent(insertError.message)}`);
  }

  revalidatePath("/vendor/onboarding");
  revalidatePath("/admin/verifications");
  redirect("/vendor/onboarding?doc_uploaded=1");
}
