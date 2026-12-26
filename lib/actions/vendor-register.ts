"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function registerVendorAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();

  const business_name = String(formData.get("business_name") || "").trim();
  const business_type = String(formData.get("business_type") || "individual_caterer").trim();
  const full_name = String(formData.get("full_name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!business_name || !email || !password || password.length < 6) {
    redirect("/vendor/register?error=missing");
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

  if (suErr) {
    redirect(`/vendor/register?error=${encodeURIComponent(suErr.message)}`);
  }

  if (signup?.session) {
    redirect("/vendor/onboarding?welcome=1");
  }

  redirect("/login?check_email=1");
}