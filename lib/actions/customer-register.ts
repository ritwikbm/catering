"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type RegisterResult = { error: Record<string, string[] | undefined> } | null;

export async function registerCustomerAction(_prev: RegisterResult, formData: FormData): Promise<RegisterResult> {
  const supabase: any = await createClient();
  const customer_type = String(formData.get("customer_type") || "individual");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const phone = String(formData.get("phone") || "").trim();

  if (!email || !password || password.length < 6) {
    return { error: { _form: ["Enter valid email and password (6+ characters)."] } };
  }

  const meta: any = { role: "customer", customer_type, phone, email };

  if (customer_type === "organization") {
    const org_name = String(formData.get("org_name") || "").trim();
    const org_type = String(formData.get("org_type") || "").trim();
    const contact_person = String(formData.get("contact_person") || "").trim();
    if (!org_name || !org_type || !contact_person) {
      return { error: { _form: ["Fill organization name, type and contact person."] } };
    }
    meta.org_name = org_name; meta.org_type = org_type; meta.contact_person = contact_person; meta.full_name = contact_person;
  } else {
    const full_name = String(formData.get("full_name") || "").trim();
    if (!full_name) return { error: { _form: ["Enter your full name."] } };
    meta.full_name = full_name;
  }

  const { data: signup, error: suErr } = await supabase.auth.signUp({ email, password, options: { data: meta } });
  if (suErr) return { error: { _form: [suErr.message] } };
  if (signup?.session) redirect("/dashboard?welcome=1");
  redirect("/login?check_email=1");
}