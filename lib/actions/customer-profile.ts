"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED = ["image/jpeg","image/png","image/webp","image/jpg"];
const MAX = 5 * 1024 * 1024;

function okFile(f: File) {
  if (!f || f.size === 0) return true;
  if (!ALLOWED.includes(f.type)) return false;
  if (f.size > MAX) return false;
  return true;
}

async function uploadOne(supabase: any, userId: string, file: File, prefix: string) {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${userId}/${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,6)}.${ext}`;
  const { error } = await supabase.storage.from("customer-public").upload(path, file, { upsert: true });
  if (error) return null;
  const { data: pub } = supabase.storage.from("customer-public").getPublicUrl(path);
  return pub?.publicUrl as string | null;
}

export async function updateCustomerProfileAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: current } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const cv = current as any;

  const isOrg = String(formData.get("customer_type") || cv?.customer_type || "individual") === "organization";
  const payload: any = {
    full_name: String(formData.get("full_name") || "").trim() || null,
    phone: String(formData.get("phone") || "").trim() || null,
    about: String(formData.get("about") || "").trim() || null,
    city: String(formData.get("city") || "").trim() || null,
  };

  if (isOrg) {
    payload.org_name = String(formData.get("org_name") || "").trim() || null;
    payload.org_type = String(formData.get("org_type") || "").trim() || null;
    payload.contact_person = String(formData.get("contact_person") || "").trim() || null;
    if (!payload.full_name) payload.full_name = payload.contact_person;
  }

  let avatar_url: string | null = cv?.avatar_url || null;
  let cover_url: string | null = cv?.cover_url || null;
  if (formData.get("remove_avatar") === "on") avatar_url = null;
  if (formData.get("remove_cover") === "on") cover_url = null;

  const avatarFile = formData.get("avatar");
  if (avatarFile instanceof File && avatarFile.size > 0) {
    if (!okFile(avatarFile)) redirect("/profile?error=invalid_image");
    const url = await uploadOne(supabase, user.id, avatarFile, "avatar");
    if (url) avatar_url = url;
  }
  const coverFile = formData.get("cover");
  if (coverFile instanceof File && coverFile.size > 0) {
    if (!okFile(coverFile)) redirect("/profile?error=invalid_image");
    const url = await uploadOne(supabase, user.id, coverFile, "cover");
    if (url) cover_url = url;
  }

  payload.avatar_url = avatar_url;
  payload.cover_url = cover_url;

  const { error } = await supabase.from("profiles").update(payload).eq("id", user.id);
  if (error) redirect(`/profile?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/profile");
  revalidatePath(`/customers/${user.id}`);
  redirect("/profile?saved=1");
}

export async function updateBasicProfileAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const full_name = String(formData.get("full_name") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  await supabase.from("profiles").update({ full_name, phone }).eq("id", user.id);
  revalidatePath("/profile");
  redirect("/profile?saved=1");
}