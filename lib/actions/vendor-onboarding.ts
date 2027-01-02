"use server";
import { activeVendor } from "@/lib/active-vendor";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function getCtx() {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const readMembership = () => activeVendor(
    supabase.from("vendor_members").select("vendor_id,role"), user.id
  );
  let membership = await readMembership();
  if (!membership.error && !membership.data) {
    const { error } = await supabase.rpc("ensure_my_vendor");
    if (error) redirect("/vendor/onboarding?error=Could+not+prepare+business");
    membership = await readMembership();
  }
  if (membership.error) redirect("/vendor/onboarding?error=Could+not+load+membership");
  const vm = membership.data;
  if (!vm?.vendor_id) redirect("/vendor/register?error=no_vendor");
  if (vm.role !== "owner") redirect("/vendor/onboarding?error=Only+the+owner+can+submit+changes");
  return { supabase, vendorId: String(vm.vendor_id), user };
}

export async function saveVendorOnboardingAction(formData: FormData): Promise<void> {
  const { supabase, vendorId } = await getCtx();
  const business_name = String(formData.get("business_name") || "").trim();
  const requestedBusinessType = String(formData.get("business_type") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const phone = String(formData.get("phone") || "").trim() || null;
  const numbers: Record<string, number | null> = {};
  for (const key of ["min_order_quantity", "lead_time_hours", "years_experience"]) {
    if (!formData.has(key)) continue;
    const raw = String(formData.get(key)).trim();
    if (!raw) {
      if (key === "years_experience") numbers[key] = null;
      continue;
    }
    if (!/^[0-9]+$/.test(raw) || Number(raw) > 2147483647) {
      redirect("/vendor/onboarding?error=Enter+whole+numbers+from+0+to+2147483647");
    }
    numbers[key] = Number(raw);
  }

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

  const payload = {
    business_name,
    business_type: isVerified ? currentVendor.business_type : requestedBusinessType,
    description,
    ...(isVerified && !city ? {} : { city }),
    ...(isVerified && !district ? {} : { district }),
    phone,
    ...numbers,
  };

  const { data: updated, error } = await supabase.from("vendors").update(payload).eq("id", vendorId)
    .select("id")
    .maybeSingle();
  if (!error && !updated) redirect("/vendor/onboarding?error=No+profile+was+updated");
  if (error) redirect(`/vendor/onboarding?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/vendor/onboarding");
  revalidatePath("/vendor/profile-builder");
  revalidatePath("/caterers");
  redirect("/vendor/onboarding?saved=1");
}

export async function submitVendorVerificationAction(): Promise<void> {
  const { supabase, vendorId } = await getCtx();

  const { data: submitted, error } = await supabase.rpc("submit_vendor_verification", {
    p_vendor_id: vendorId,
  });

  if (error) {
    redirect(`/vendor/onboarding?error=${encodeURIComponent(error.message)}`);
  }

  if (submitted === false) redirect("/vendor/onboarding?error=Submission+failed");
  revalidatePath("/vendor/onboarding");
  revalidatePath("/admin/registrations.ts");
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
