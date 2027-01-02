"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function registerVendorAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();

  const business_name = String(formData.get("business_name") || "").trim();
  const requestedBusinessType = String(formData.get("business_type") || "individual_caterer").trim();
  const business_type = requestedBusinessType === "home_based" ? "home_food" : requestedBusinessType;
  const allowedBusinessTypes = new Set([
    "individual_caterer", "catering_company", "restaurant",
    "home_food", "hotel_banquet", "event_management",
  ]);
  const full_name = String(formData.get("full_name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!business_name || business_name.length < 2 || business_name.length > 160 || !full_name || !phone || !email || !password || password.length < 6) {
    redirect("/vendor/register?error=missing");
  }
  if (!allowedBusinessTypes.has(business_type)) {
    redirect("/vendor/register?error=invalid_business_type");
  }

  const { data: signup, error: suErr } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: "vendor",
        business_name,
        business_type,
        full_name: full_name || business_name,
        phone,
        city,
        district,
      },
    },
  });

  if (suErr) redirect(`/vendor/register?error=${encodeURIComponent(suErr.message)}`);
  if (signup?.session) redirect("/vendor/onboarding?welcome=1");
  redirect("/login?check_email=1&role=vendor");
}