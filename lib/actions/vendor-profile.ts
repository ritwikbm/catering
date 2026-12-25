"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateVendorProfileAction(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: membership } = await supabase
    .from("vendor_members")
    .select("vendor_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!membership?.vendor_id) return;
  const vendorId = membership.vendor_id as string;

  const { data: currentVendor } = await supabase
    .from("vendors")
    .select("*")
    .eq("id", vendorId)
    .maybeSingle();

  if (!currentVendor) return;

  const cv = currentVendor as any;

  const business_name = String(formData.get("business_name") || "").trim();
  const tagline = String(formData.get("tagline") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const yearsRaw = String(formData.get("years_experience") || "").trim();
  const years_experience = yearsRaw ? Number(yearsRaw) : null;

  // Specialties / service categories (comma separated)
  const categoriesRaw = String(formData.get("service_categories") || "").trim();
  const service_categories = categoriesRaw
    ? categoriesRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  let logo_url: string | null = cv.logo_url || null;
  let cover_url: string | null = cv.cover_url || null;
  let gallery_urls: string[] = Array.isArray(cv.gallery_urls)
    ? [...cv.gallery_urls]
    : [];

  const uploadFile = async (file: File, prefix: string) => {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${vendorId}/${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}.${ext}`;
    const { error } = await supabase.storage
      .from("vendor-public")
      .upload(path, file, { upsert: true });
    if (error) {
      console.error("storage upload error:", error.message);
      return null;
    }
    const { data: pub } = supabase.storage
      .from("vendor-public")
      .getPublicUrl(path);
    return pub.publicUrl;
  };

  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    const url = await uploadFile(logoFile, "logo");
    if (url) logo_url = url;
  }

  const coverFile = formData.get("cover");
  if (coverFile instanceof File && coverFile.size > 0) {
    const url = await uploadFile(coverFile, "cover");
    if (url) cover_url = url;
  }

  const galleryFiles = formData
    .getAll("gallery")
    .filter((f): f is File => f instanceof File && f.size > 0);

  const uploadedGallery: string[] = [];
  for (const gf of galleryFiles) {
    const url = await uploadFile(gf, "gallery");
    if (url) uploadedGallery.push(url);
  }
  if (uploadedGallery.length > 0) {
    gallery_urls = [...gallery_urls, ...uploadedGallery];
  }

  const { error } = await supabase
    .from("vendors")
    .update({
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
    } as any)
    .eq("id", vendorId);

  if (error) {
    console.error("vendor profile update error:", error.message);
    return;
  }

  revalidatePath("/vendor/profile-builder");
  revalidatePath("/caterers");
  if (cv.slug) {
    revalidatePath(`/caterers/${cv.slug}`);
  }
}