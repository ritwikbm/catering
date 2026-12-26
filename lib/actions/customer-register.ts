"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type RegisterResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

export async function registerCustomerAction(
  _prev: RegisterResult,
  formData: FormData
): Promise<RegisterResult> {
  const supabase: any = createClient();
  const customer_type = String(formData.get("customer_type") || "individual").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const phone = String(formData.get("phone") || "").trim();

  if (!email || !password || password.length < 6) {
    return { error: { _form: ["Enter a valid email and a password of at least 6 characters."] } };
  }

  let profileData: any = {
    customer_type,
    phone: phone || null,
    email,
  };

  if (customer_type === "organization") {
    const org_name = String(formData.get("org_name") || "").trim();
    const org_type = String(formData.get("org_type") || "").trim();
    const contact_person = String(formData.get("contact_person") || "").trim();
    if (!org_name || !org_type || !contact_person) {
      return { error: { _form: ["Please fill in organization name, type and contact person."] } };
    }
    profileData.org_name = org_name;
    profileData.org_type = org_type;
    profileData.contact_person = contact_person;
    profileData.full_name = contact_person;
  } else {
    const full_name = String(formData.get("full_name") || "").trim();
    if (!full_name) return { error: { _form: ["Please enter your full name."] } };
    profileData.full_name = full_name;
  }

  const { data: signup, error: suErr } = await supabase.auth.signUp({ email, password });
  if (suErr) {
    return { error: { _form: [suErr.message] } };
  }
  const user = signup?.user;
  if (!user) {
    return { error: { _form: ["Could not create account. Please try again."] } };
  }

  await supabase.from("profiles").upsert({ id: user.id, ...profileData }, { onConflict: "id" });

  const { data: existingRole } = await supabase.from("user_roles")
    .select("id").eq("user_id", user.id).eq("role", "customer").maybeSingle();
  if (!existingRole) {
    await supabase.from("user_roles").insert({ user_id: user.id, role: "customer" });
  }

  revalidatePath("/dashboard");
  if (signup?.session) {
    redirect("/dashboard?welcome=1");
  } else {
    redirect("/login?check_email=1");
  }
}