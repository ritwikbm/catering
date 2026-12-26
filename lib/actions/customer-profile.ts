"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateCustomerProfileAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const isOrg = String(formData.get("customer_type") || "") === "organization";
  const payload: any = {
    full_name: String(formData.get("full_name") || "").trim() || null,
    phone: String(formData.get("phone") || "").trim() || null,
  };
  if (isOrg) {
    payload.org_name = String(formData.get("org_name") || "").trim() || null;
    payload.org_type = String(formData.get("org_type") || "").trim() || null;
    payload.contact_person = String(formData.get("contact_person") || "").trim() || null;
  }
  await supabase.from("profiles").update(payload).eq("id", user.id);
  revalidatePath("/profile");
}