"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const BUSINESS_TYPES = [
  "individual_caterer",
  "catering_company",
  "restaurant",
  "home_based",
  "hotel_banquet",
  "event_management",
] as const;

export async function registerVendorAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();

  const business_name = String(formData.get("business_name") || "").trim();
  const business_type = String(
    formData.get("business_type") || "individual_caterer"
  ).trim();
  const full_name = String(formData.get("full_name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");

  if (
    !business_name ||
    !full_name ||
    !phone ||
    !email ||
    !password ||
    password.length < 6
  ) {
    redirect("/vendor/register?error=missing");
  }

  if (
    !BUSINESS_TYPES.includes(
      business_type as (typeof BUSINESS_TYPES)[number]
    )
  ) {
    redirect("/vendor/register?error=invalid_business_type");
  }

  const { data: signup, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: "vendor",
        business_name,
        business_type,
        full_name,
        phone,
        city: city || null,
        district: district || null,
      },
    },
  });

  if (error) {
    redirect(`/vendor/register?error=${encodeURIComponent(error.message)}`);
  }

  if (!signup?.user) {
    redirect("/vendor/register?error=signup_failed");
  }

  if (signup.session) {
    redirect("/vendor/onboarding?welcome=1");
  }

  redirect(
    "/login?check_email=1&role=vendor&next=%2Fvendor%2Fonboarding"
  );
}