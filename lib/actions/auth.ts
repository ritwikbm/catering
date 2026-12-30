"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { registerSchema, loginSchema } from "@/lib/validations/auth";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

function safeInternalPath(value: FormDataEntryValue | null): string {
  const path = String(value || "").trim();

  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\")
  ) {
    return "/dashboard";
  }

  return path;
}

export async function registerAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const raw = Object.fromEntries(formData);
  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const {
    accountType,
    fullName,
    email,
    phone,
    password,
    companyName,
    businessName,
  } = parsed.data;

  const supabase = createClient();

  const metadata: Record<string, unknown> = {
    full_name: fullName,
    phone,
    role: accountType === "vendor" ? "vendor" : "customer",
  };

  if (accountType === "vendor") {
    metadata.business_name = businessName || `${fullName}'s Catering`;
    metadata.business_type = "catering_company";
    metadata.city = process.env.NEXT_PUBLIC_DEFAULT_CITY ?? "Dhaka";
    metadata.district =
      process.env.NEXT_PUBLIC_DEFAULT_DISTRICT ?? "Dhaka";
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: metadata },
  });

  if (error) {
    return { error: { _form: [error.message] } };
  }

  if (!data.user) {
    return { error: { _form: ["Signup failed. Please try again."] } };
  }

  if (accountType === "vendor") {
    if (!data.session) {
      redirect(
        "/login?check_email=1&role=vendor&next=%2Fvendor%2Fonboarding"
      );
    }

    redirect("/vendor/onboarding?welcome=1");
  }

  if (!data.session) {
    return {
      error: {
        _form: [
          "Please check your email to confirm your account, then log in.",
        ],
      },
    };
  }

  if (accountType === "corporate") {
    const { error: rpcErr } = await supabase.rpc(
      "register_corporate_account",
      {
        p_company_name: companyName || fullName,
      }
    );

    if (rpcErr) {
      return { error: { _form: [rpcErr.message] } };
    }

    redirect("/corporate/dashboard");
  }

  redirect("/dashboard");
}

export async function loginAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { email, password } = parsed.data;
  const nextPath = safeInternalPath(formData.get("next"));

  const supabase = createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: { _form: [error.message] } };
  }

  redirect(nextPath);
}

export async function signOutAction() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/");
}