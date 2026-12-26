"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveSettingsAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const keys = ["support_email", "commission_percent", "min_notice_hours", "allow_public_requests", "maintenance_mode"];
  for (const k of keys) {
    const v = formData.get(k);
    if (v !== null) {
      await supabase.rpc("admin_upsert_setting", {
        p_key: k,
        p_value: v === "on" ? "true" : String(v),
      });
    }
  }
  revalidatePath("/admin/settings");
}

export async function addCategoryAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  await supabase.rpc("admin_add_category", { p_name: name });
  revalidatePath("/admin/settings");
  revalidatePath("/vendor/menu");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const id = String(formData.get("category_id") || "").trim();
  if (!id) return;
  await supabase.rpc("admin_delete_category", { p_id: id });
  revalidatePath("/admin/settings");
  revalidatePath("/vendor/menu");
}