"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function isValidImageFile(file: File) {
  if (!file || file.size === 0) return true;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return false;
  if (file.size > MAX_FILE_SIZE) return false;
  return true;
}

export async function updateVendorProfileAction(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("vendor_members")
    .select("vendor_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!membership?.vendor_id) redirect("/vendor/onboarding");
  const vendorId = membership.vendor_id as string;

  const { data: currentVendor } = await supabase
    .from("vendors")
    .select("*")
    .eq("id", vendorId)
    .maybeSingle();

  if (!currentVendor) redirect("/vendor/onboarding");
  const cv = currentVendor as any;
  const isVerified = cv.status === "verified";

  const business_name = String(formData.get("business_name") || "").trim();
  const tagline = String(formData.get("tagline") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const yearsRaw = String(formData.get("years_experience") || "").trim();
  const years_experience = yearsRaw ? Number(yearsRaw) : null;
  const business_type = String(formData.get("business_type") || "").trim();

  if (isVerified && business_type && business_type !== cv.business_type) {
    redirect("/vendor/profile-builder?error=business_type_locked");
  }

  const categoriesRaw = String(formData.get("service_categories") || "").trim();
  const service_categories = categoriesRaw
    ? categoriesRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const areasRaw = String(formData.get("service_areas") || "").trim();
  const areasList = areasRaw
    ? areasRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  let logo_url: string | null = cv.logo_url || null;
  let cover_url: string | null = cv.cover_url || null;
  let gallery_urls: string[] = Array.isArray(cv.gallery_urls)
    ? [...cv.gallery_urls]
    : [];

  if (formData.get("remove_logo") === "on") logo_url = null;
  if (formData.get("remove_cover") === "on") cover_url = null;

  const removeGallery = formData
    .getAll("remove_gallery")
    .map((x) => String(x))
    .filter(Boolean);
  if (removeGallery.length > 0) {
    gallery_urls = gallery_urls.filter((u) => !removeGallery.includes(u));
  }

  const uploadFile = async (file: File, prefix: string) => {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${vendorId}/${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}.${ext}`;
    const { error } = await supabase.storage
      .from("vendor-public")
      .upload(path, file, { upsert: true });
    if (error) return null;
    const { data: pub } = supabase.storage.from("vendor-public").getPublicUrl(path);
    return pub.publicUrl;
  };

  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    if (!isValidImageFile(logoFile)) redirect("/vendor/profile-builder?error=invalid_image");
    const url = await uploadFile(logoFile, "logo");
    if (url) logo_url = url;
  }

  const coverFile = formData.get("cover");
  if (coverFile instanceof File && coverFile.size > 0) {
    if (!isValidImageFile(coverFile)) redirect("/vendor/profile-builder?error=invalid_image");
    const url = await uploadFile(coverFile, "cover");
    if (url) cover_url = url;
  }

  const galleryFiles = formData
    .getAll("gallery")
    .filter((f): f is File => f instanceof File && f.size > 0);

  for (const gf of galleryFiles) {
    if (!isValidImageFile(gf)) redirect("/vendor/profile-builder?error=invalid_image");
  }

  const uploadedGallery: string[] = [];
  for (const gf of galleryFiles) {
    const url = await uploadFile(gf, "gallery");
    if (url) uploadedGallery.push(url);
  }
  if (uploadedGallery.length > 0) {
    gallery_urls = [...gallery_urls, ...uploadedGallery];
  }

  const updatePayload: any = {
    business_name: business_name || cv.business_name,
    tagline: tagline || null,
    description: description || null,
    city: city || cv.city,
    district: district || cv.district,
    phone: phone || cv.phone,
    years_experience:
      years_experience !== null && Number.isFinite(years_experience)
        ? years_experience
        : cv.years_experience ?? null,
    service_categories,
    logo_url,
    cover_url,
    gallery_urls,
  };

  if (!isVerified && business_type) {
    updatePayload.business_type = business_type;
  }

  const { error } = await supabase
    .from("vendors")
    .update(updatePayload)
    .eq("id", vendorId);

  if (error) {
    redirect(`/vendor/profile-builder?error=${encodeURIComponent(error.message)}`);
  }

  await supabase.from("vendor_service_areas").delete().eq("vendor_id", vendorId);
  if (areasList.length > 0) {
    const areaRows = areasList.map((area) => ({
      vendor_id: vendorId,
      area,
      city: city || cv.city || "",
      is_active: true,
    }));
    await supabase.from("vendor_service_areas").insert(areaRows);
  }

  revalidatePath("/vendor/profile-builder");
  revalidatePath("/vendor/preview");
  revalidatePath("/caterers");
  if (cv.slug) revalidatePath(`/caterers/${cv.slug}`);

  redirect("/vendor/profile-builder?saved=1");
}