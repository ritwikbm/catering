"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function isValidImageFile(file: File) {
  if (!file || file.size === 0) return true;
  return (
    ALLOWED_IMAGE_TYPES.includes(file.type) &&
    file.size <= MAX_FILE_SIZE
  );
}

async function uploadOne(
  supabase: any,
  userId: string,
  file: File,
  prefix: string
): Promise<string | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from("customer-public")
    .upload(path, file, { upsert: true });

  if (error) return null;

  const { data } = supabase.storage
    .from("customer-public")
    .getPublicUrl(path);

  return data?.publicUrl || null;
}

export async function updateCustomerProfileAction(
  formData: FormData
): Promise<void> {
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: current, error: readError } = await supabase
    .from("profiles")
    .select("id, full_name, phone, avatar_url, locale, created_at, updated_at, contact_verified, is_suspended, customer_type, org_name, org_type, contact_person, cover_url, email, city, about")
    .eq("id", user.id)
    .maybeSingle();

  if (readError || !current) {
    redirect("/profile?error=profile_unavailable");
  }

  const customerType =
    String(formData.get("customer_type") || "individual") ===
    "organization"
      ? "organization"
      : "individual";

  const fullName = String(formData.get("full_name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const about = String(formData.get("about") || "").trim();

  const orgName = String(formData.get("org_name") || "").trim();
  const orgType = String(formData.get("org_type") || "other").trim();
  const contactPerson = String(
    formData.get("contact_person") || ""
  ).trim();

  const payload: Record<string, any> = {
    customer_type: customerType,
    full_name: fullName || (customerType === "organization" ? contactPerson : null),
    phone: phone || null,
    city: city || null,
    about: about || null,
    org_name: customerType === "organization" ? orgName || null : null,
    org_type: customerType === "organization" ? orgType || "other" : null,
    contact_person:
      customerType === "organization" ? contactPerson || null : null,
  };

  let avatarUrl: string | null = current.avatar_url || null;
  let coverUrl: string | null = current.cover_url || null;

  if (formData.get("remove_avatar") === "on") avatarUrl = null;
  if (formData.get("remove_cover") === "on") coverUrl = null;

  const avatarFile = formData.get("avatar");

  if (avatarFile instanceof File && avatarFile.size > 0) {
    if (!isValidImageFile(avatarFile)) {
      redirect("/profile?error=invalid_image");
    }

    const uploaded = await uploadOne(
      supabase,
      user.id,
      avatarFile,
      "avatar"
    );

    if (!uploaded) redirect("/profile?error=upload_failed");
    avatarUrl = uploaded;
  }

  const coverFile = formData.get("cover");

  if (coverFile instanceof File && coverFile.size > 0) {
    if (!isValidImageFile(coverFile)) {
      redirect("/profile?error=invalid_image");
    }

    const uploaded = await uploadOne(
      supabase,
      user.id,
      coverFile,
      "cover"
    );

    if (!uploaded) redirect("/profile?error=upload_failed");
    coverUrl = uploaded;
  }

  payload.avatar_url = avatarUrl;
  payload.cover_url = coverUrl;

  const { error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", user.id);

  if (error) {
    redirect(`/profile?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/profile");
  revalidatePath(`/customers/${user.id}`);

  redirect("/profile?saved=1");
}

export async function updateBasicProfileAction(
  formData: FormData
): Promise<void> {
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const full_name =
    String(formData.get("full_name") || "").trim() || null;

  const phone =
    String(formData.get("phone") || "").trim() || null;

  const { error } = await supabase
    .from("profiles")
    .update({ full_name, phone })
    .eq("id", user.id);

  if (error) {
    redirect(`/profile?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/profile");
  revalidatePath(`/customers/${user.id}`);

  redirect("/profile?saved=1");
}