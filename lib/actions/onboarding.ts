"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type OnboardingResult = { error?: string; success?: boolean; vendorId?: string } | null;

export async function ensureVendorDraftAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/vendor/onboarding");

  const businessName = String(formData.get("business_name") ?? "My Catering Business").trim() || "My Catering Business";
  await supabase.rpc("register_vendor", {
    p_business_name: businessName,
    p_city: process.env.NEXT_PUBLIC_DEFAULT_CITY ?? "Dhaka",
    p_district: process.env.NEXT_PUBLIC_DEFAULT_DISTRICT ?? "Dhaka",
    p_business_type: "catering_company",
  });

  revalidatePath("/vendor/onboarding");
  redirect("/vendor/onboarding");
}

export async function saveVendorOnboardingStepAction(
  _prev: OnboardingResult,
  formData: FormData
): Promise<OnboardingResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in first" };

  const vendorId = String(formData.get("vendor_id") ?? "");
  if (!vendorId) return { error: "Vendor profile not found" };

  const step = Number(formData.get("step") ?? 1);
  const submitNow = String(formData.get("submit_now") ?? "") === "1";

  const businessName = String(formData.get("business_name") ?? "").trim();
  const businessType = String(formData.get("business_type") ?? "catering_company");
  const tagline = String(formData.get("tagline") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const city = String(formData.get("city") ?? "Dhaka").trim();
  const district = String(formData.get("district") ?? "Dhaka").trim();
  const years = Number(formData.get("years_experience") ?? 0) || null;

  // category-specific fields passed as JSON
  let categoryDetails: Record<string, string> = {};
  const rawDetails = String(formData.get("category_details_json") ?? "{}");
  try {
    const parsed = JSON.parse(rawDetails);
    if (parsed && typeof parsed === "object") categoryDetails = parsed;
  } catch {
    categoryDetails = {};
  }

  const serviceCategories = formData
    .getAll("service_categories")
    .map((s) => String(s))
    .filter(Boolean);

  const portfolioRaw = String(formData.get("portfolio_urls_text") ?? "");
  const portfolioUrls = portfolioRaw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const areaNames = formData
    .getAll("service_areas")
    .map((s) => String(s).trim())
    .filter(Boolean);

  const updatePayload: Record<string, unknown> = {
    business_name: businessName || "My Catering Business",
    business_type: businessType,
    tagline: tagline || null,
    description: description || null,
    phone: phone || null,
    email: email || null,
    city: city || "Dhaka",
    district: district || "Dhaka",
    years_experience: years,
    category_details: categoryDetails,
    service_categories: serviceCategories,
    portfolio_urls: portfolioUrls,
    onboarding_step: submitNow ? 5 : step,
  };

  if (submitNow) {
    updatePayload.status = "pending_verification";
    updatePayload.submitted_at = new Date().toISOString();
  } else {
    updatePayload.status = "draft";
  }

  const { error } = await supabase
    .from("vendors")
    .update(updatePayload)
    .eq("id", vendorId);

  if (error) return { error: error.message };

  if (areaNames.length > 0) {
    const rows = areaNames.map((area) => ({
      vendor_id: vendorId,
      district: district || "Dhaka",
      city: city || "Dhaka",
      area,
      delivery_charge: 0,
      is_active: true,
    }));
    await supabase.from("vendor_service_areas").upsert(rows, {
      onConflict: "vendor_id,district,city,area",
    });
  }

  revalidatePath("/vendor/onboarding");
  revalidatePath("/vendor/dashboard");
  revalidatePath("/admin");

  return { success: true, vendorId };
}
