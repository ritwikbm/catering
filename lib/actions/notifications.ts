"use server";
import { redirect } from "next/navigation";
import { notificationLink } from "@/lib/notification-link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function openNotificationAction(formData: FormData): Promise<void> {
  const id = formData.get("id");
  if (typeof id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase.from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("link")
    .maybeSingle();
  if (error || !data) return;

  revalidatePath("/notifications");
  const destination = notificationLink(data.link);
  if (destination) redirect(destination);
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const id = String(formData.get("id") || "").trim();
  if (!id) return;
  await supabase.from("notifications").update({ is_read: true }).eq("id", id).eq("user_id", user.id);
  revalidatePath("/notifications");
}

export async function markAllReadAction(): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
  revalidatePath("/notifications");
}

export async function deleteNotificationAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const id = String(formData.get("id") || "").trim();
  if (!id) return;
  await supabase.from("notifications").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/notifications");
}