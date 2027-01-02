"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function sendAnnouncementAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return;

  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  const audience = String(formData.get("audience") || "all").trim();

  if (!title || title.length > 120 || !body || body.length > 1000) return;
  if (!["all", "customers", "vendors"].includes(audience)) return;

  const { error } = await supabase.rpc("admin_send_announcement", {
    p_title: title,
    p_body: body,
    p_audience: audience,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/announcements");
}
