"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function sendAnnouncementAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return;

  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  const audience = String(formData.get("audience") || "all");
  if (!title || !body) return;

  let userIds: string[] = [];
  if (audience === "vendors") {
    const { data } = await supabase.from("vendor_members").select("user_id").eq("is_active", true);
    userIds = (data ?? []).map((r: any) => r.user_id);
  } else if (audience === "customers") {
    const { data: allP } = await supabase.from("profiles").select("id");
    const { data: vendU } = await supabase.from("vendor_members").select("user_id").eq("is_active", true);
    const vSet = new Set((vendU ?? []).map((v: any) => v.user_id));
    userIds = (allP ?? []).map((p: any) => p.id).filter((id: string) => !vSet.has(id));
  } else {
    const { data } = await supabase.from("profiles").select("id");
    userIds = (data ?? []).map((r: any) => r.id);
  }
  if (userIds.length === 0) return;

  const rows = userIds.map((uid) => ({
    user_id: uid, type: "announcement", title, body, link: "/notifications",
  }));
  await supabase.from("notifications").insert(rows);
  revalidatePath("/admin/announcements");
}