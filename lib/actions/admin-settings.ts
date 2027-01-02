"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveSettingsAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (!user || authError) throw new Error("Unauthorized");
  const admin = await supabase.rpc("is_admin");
  if (admin.error || admin.data !== true) throw new Error("Unauthorized");

  const entries = [
    ["support_email", formData.get("support_email")],
    ["min_notice_hours", formData.get("min_notice_hours")],
    ["allow_public_requests", String(formData.has("allow_public_requests"))],
    ["maintenance_mode", String(formData.has("maintenance_mode"))],
  ];
  if (entries.some(([, value]) => typeof value !== "string")) throw new Error("Incomplete settings form");
  for (const [key, value] of entries) {
    const { data, error } = await supabase.rpc("admin_upsert_setting", {
      p_key: key,
      p_value: value,
    });
    if (error || data !== true) throw new Error("Could not save all settings. Reload before retrying.");
  }
  revalidatePath("/admin/settings");
}

export async function addCategoryAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  await supabase.rpc("admin_add_category", { p_name: name });
  revalidatePath("/admin/settings");
  revalidatePath("/vendor/menu");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const id = String(formData.get("category_id") || "").trim();
  if (!id) return;
  await supabase.rpc("admin_delete_category", { p_id: id });
  revalidatePath("/admin/settings");
  revalidatePath("/vendor/menu");
}