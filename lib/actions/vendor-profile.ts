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

  const business_name = String(formData.get("business_name") || "").trim();
  const tagline = String(formData.get("tagline") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const yearsRaw = String(formData.get("years_experience") || "").trim();
  const years_experience = yearsRaw ? Number(yearsRaw) : null;

  let logo_url = (currentVendor as any).logo_url || null;
  let cover_url = (currentVendor as any).cover_url || null;
  let gallery_urls: string[] = Array.isArray((currentVendor as any).gallery_urls)
    ? (currentVendor as any).gallery_urls
    : [];

  // File uploads -> Supabase Storage bucket "vendor-public"
  const uploadFile = async (file: File, prefix: string) => {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${vendorId}/${prefix}-${Date.now()}.${ext}`;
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

  const logoFile = formData.get("logo") as File | null;
  if (logoFile && logoFile.size > 0) {
    const url = await uploadFile(logoFile, "logo");
    if (url) logo_url = url;
  }

  const coverFile = formData.get("cover") as File | null;
  if (coverFile && coverFile.size > 0) {
    const url = await uploadFile(coverFile, "cover");
    if (url) cover_url = url;
  }

  const galleryFiles = formData.getAll("gallery") as File[];
  const uploadedGallery: string[] = [];
  for (const gf of galleryFiles) {
    if (gf && gf.size > 0) {
      const url = await uploadFile(gf, "gallery");
      if (url) uploadedGallery.push(url);
    }
  }
  if (uploadedGallery.length > 0) {
    gallery_urls = [...gallery_urls, ...uploadedGallery];
  }

  const { error } = await supabase
    .from("vendors")
    .update({
      business_name: business_name || currentVendor.business_name,
      tagline: tagline || null,
      description: description || null,
      city: city || currentVendor.city,
      district: district || currentVendor.district,
      phone: phone || currentVendor.phone,
      years_experience: Number.isFinite(years_experience as number)
        ? years_experience
        : (currentVendor as any).years_experience ?? null,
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
  if (currentVendor.slug) {
    revalidatePath(`/caterers/${currentVendor.slug}`);
  }
  revalidatePath("/caterers");
}