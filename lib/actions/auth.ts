"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { registerSchema, loginSchema } from "@/lib/validations/auth";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

export async function registerAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const raw = Object.fromEntries(formData);
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const { accountType, fullName, email, phone, password, companyName, businessName } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone } },
  });

  if (error) return { error: { _form: [error.message] } };
  if (!data.user) return { error: { _form: ["Signup failed. Please try again."] } };

  if (!data.session) {
    return {
      error: { _form: ["Please check your email to confirm your account, then log in."] },
    };
  }

  if (accountType === "vendor") {
    const { error: rpcErr } = await supabase.rpc("register_vendor", {
      p_business_name: businessName || `${fullName}'s Catering`,
      p_city: process.env.NEXT_PUBLIC_DEFAULT_CITY ?? "Dhaka",
      p_district: process.env.NEXT_PUBLIC_DEFAULT_DISTRICT ?? "Dhaka",
      p_business_type: "catering_company",
    });
    if (rpcErr) return { error: { _form: [rpcErr.message] } };
    redirect("/vendor/onboarding");
  }

  if (accountType === "corporate") {
    const { error: rpcErr } = await supabase.rpc("register_corporate_account", {
      p_company_name: companyName || fullName,
    });
    if (rpcErr) return { error: { _form: [rpcErr.message] } };
    redirect("/corporate/dashboard");
  }

  redirect("/dashboard");
}

export async function loginAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const { email, password } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: { _form: [error.message] } };
  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function signOutAndRedirectAction(formData: FormData) {
  const requestedDestination = String(formData.get("destination") || "/login");
  const destination = requestedDestination === "/register" ? "/register" : "/login";

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(destination);
}
