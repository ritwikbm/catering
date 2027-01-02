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
  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: current, error: readError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, cover_url, customer_type")
    .eq("id", user.id)
    .maybeSingle();

  if (readError || !current) {
    redirect("/profile/edit?error=profile_unavailable");
  }

  const customerType = String(current.customer_type || "individual") === "organization" ? "organization" : "individual";

  const fullName = String(formData.get("full_name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const about = String(formData.get("about") || "").trim();
  const parseList = (key: string) => String(formData.get(key) || "").split(",").map((item) => item.trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  const preferences = {
    preferred_cuisines: parseList("preferred_cuisines"),
    dietary_requirements: parseList("dietary_requirements"),
    event_types: parseList("event_types"),
    budget_range: String(formData.get("budget_range") || "").trim().slice(0, 60) || null,
    preferred_service_area: String(formData.get("preferred_service_area") || "").trim().slice(0, 120) || null,
  };

  const orgName = String(formData.get("org_name") || "").trim();
  const orgType = String(formData.get("org_type") || "other").trim();
  const contactPerson = String(
    formData.get("contact_person") || ""
  ).trim();

  const payload: Record<string, any> = {
    customer_type: customerType,
    full_name: fullName || (customerType === "organization" ? contactPerson : null) || current.full_name || "",
    phone: phone || null,
    city: city || null,
    ...(customerType === "individual" ? { about: about || null } : {}),
    preferences,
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
      redirect("/profile/edit?error=invalid_image");
    }

    const uploaded = await uploadOne(
      supabase,
      user.id,
      avatarFile,
      "avatar"
    );

    if (!uploaded) redirect("/profile/edit?error=upload_failed");
    avatarUrl = uploaded;
  }

  const coverFile = formData.get("cover");

  if (coverFile instanceof File && coverFile.size > 0) {
    if (!isValidImageFile(coverFile)) {
      redirect("/profile/edit?error=invalid_image");
    }

    const uploaded = await uploadOne(
      supabase,
      user.id,
      coverFile,
      "cover"
    );

    if (!uploaded) redirect("/profile/edit?error=upload_failed");
    coverUrl = uploaded;
  }

  payload.avatar_url = avatarUrl;
  payload.cover_url = coverUrl;

  const { data: updated, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", user.id)
    .select("id")
    .maybeSingle();
  if (!error && !updated) redirect("/profile/edit?error=No+profile+was+updated");

  if (error) {
    redirect(`/profile/edit?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath(`/customers/${user.id}`);

  redirect("/profile/edit?saved=1");
}

export async function updateBasicProfileAction(
  formData: FormData
): Promise<void> {
  const supabase: any = await createClient();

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
    redirect(`/profile/edit?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath(`/customers/${user.id}`);

  redirect("/profile/edit?saved=1");
}