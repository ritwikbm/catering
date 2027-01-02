"use server";

import { activeVendor } from "@/lib/active-vendor";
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

export async function updateVendorProfileAction(
  formData: FormData
): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: membership } = await activeVendor(supabase.from("vendor_members").select("vendor_id"), user.id);

  if (!membership?.vendor_id) {
    redirect("/vendor/onboarding");
  }

  const vendorId = membership.vendor_id as string;

  const { data: vendorRows, error: vendorProfileError } = await supabase.rpc("get_my_vendor_profile");
  const currentVendor = Array.isArray(vendorRows)
    ? vendorRows.find((row: any) => String(row.id) === String(vendorId))
    : null;

  if (vendorProfileError || !currentVendor) redirect("/vendor/onboarding");

  const cv = currentVendor as any;
  const isVerified = ["verified", "approved"].includes(String(cv.status || "").toLowerCase());

  const business_name =
    String(formData.get("business_name") || "").trim();

  const tagline = String(formData.get("tagline") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const district = String(formData.get("district") || "").trim();
  const phone = String(formData.get("phone") || "").trim();

  const yearsRaw = String(
    formData.get("years_experience") || ""
  ).trim();

  const years_experience = yearsRaw ? Number(yearsRaw) : null;
  const business_type = String(
    formData.get("business_type") || ""
  ).trim();

  if (!business_name) {
    redirect("/vendor/profile-builder?error=business_name_required");
  }

  if (
    years_experience !== null &&
    (!/^[0-9]+$/.test(yearsRaw) || years_experience > 2147483647)
  ) {
    redirect("/vendor/profile-builder?error=Enter+whole+years+from+0+to+2147483647");
  }

  const allowedBusinessTypes = new Set([
    "individual_caterer",
    "catering_company",
    "restaurant",
    "home_food",
    "hotel_banquet",
    "event_management",
  ]);

  if (!isVerified && business_type && !allowedBusinessTypes.has(business_type)) {
    redirect("/vendor/profile-builder?error=invalid_business_type");
  }

  if (
    isVerified &&
    business_type &&
    business_type !== cv.business_type
  ) {
    redirect("/vendor/profile-builder?error=business_type_locked");
  }

  const categoriesRaw = String(
    formData.get("service_categories") || ""
  ).trim();

  const service_categories = categoriesRaw
    ? Array.from(
        new Set(
          categoriesRaw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        )
      )
    : [];

  const areasRaw = String(
    formData.get("service_areas") || ""
  ).trim();

  const areasList = areasRaw
    ? Array.from(
        new Set(
          areasRaw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        )
      )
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
    .map((value) => String(value))
    .filter(Boolean);

  if (removeGallery.length > 0) {
    gallery_urls = gallery_urls.filter(
      (url) => !removeGallery.includes(url)
    );
  }

  const uploadFile = async (
    file: File,
    prefix: string
  ): Promise<string | null> => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";

    const path = `${vendorId}/${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from("vendor-public")
      .upload(path, file, { upsert: true });

    if (error) return null;

    const { data } = supabase.storage
      .from("vendor-public")
      .getPublicUrl(path);

    return data?.publicUrl || null;
  };

  const logoFile = formData.get("logo");

  if (logoFile instanceof File && logoFile.size > 0) {
    if (!isValidImageFile(logoFile)) {
      redirect("/vendor/profile-builder?error=invalid_image");
    }

    const url = await uploadFile(logoFile, "logo");

    if (!url) {
      redirect("/vendor/profile-builder?error=upload_failed");
    }

    logo_url = url;
  }

  const coverFile = formData.get("cover");

  if (coverFile instanceof File && coverFile.size > 0) {
    if (!isValidImageFile(coverFile)) {
      redirect("/vendor/profile-builder?error=invalid_image");
    }

    const url = await uploadFile(coverFile, "cover");

    if (!url) {
      redirect("/vendor/profile-builder?error=upload_failed");
    }

    cover_url = url;
  }

  const galleryFiles = formData
    .getAll("gallery")
    .filter(
      (file): file is File =>
        file instanceof File && file.size > 0
    );

  for (const file of galleryFiles) {
    if (!isValidImageFile(file)) {
      redirect("/vendor/profile-builder?error=invalid_image");
    }
  }

  const uploadedGallery: string[] = [];

  for (const file of galleryFiles) {
    const url = await uploadFile(file, "gallery");

    if (!url) {
      redirect("/vendor/profile-builder?error=upload_failed");
    }

    uploadedGallery.push(url);
  }

  gallery_urls = [...gallery_urls, ...uploadedGallery];

  const updatePayload: Record<string, any> = {
    business_name,
    tagline: tagline || null,
    description: description || null,
    ...(isVerified && !city ? {} : { city }),
    ...(isVerified && !district ? {} : { district }),
    phone: phone || null,
    ...(formData.has("years_experience") ? { years_experience } : {}),
    service_categories,
    logo_url,
    cover_url,
    gallery_urls,
  };

  if (!isVerified && business_type) {
    updatePayload.business_type = business_type;
  }

  const { data: updated, error } = await supabase
    .from("vendors")
    .update(updatePayload)
    .eq("id", vendorId)
    .select("id")
    .maybeSingle();
  if (!error && !updated) redirect("/vendor/profile-builder?error=No+profile+was+updated");

  if (error) {
    redirect(
      `/vendor/profile-builder?error=${encodeURIComponent(error.message)}`
    );
  }

  const { error: deleteAreaError } = await supabase
    .from("vendor_service_areas")
    .delete()
    .eq("vendor_id", vendorId);

  if (deleteAreaError) {
    redirect("/vendor/profile-builder?error=service_area_update_failed");
  }

  if (areasList.length > 0) {
    const areaRows = areasList.map((area) => ({
      vendor_id: vendorId,
      area,
      city: city || cv.city || "",
      is_active: true,
    }));

    const { error: insertAreaError } = await supabase
      .from("vendor_service_areas")
      .insert(areaRows);

    if (insertAreaError) {
      redirect("/vendor/profile-builder?error=service_area_update_failed");
    }
  }

  revalidatePath("/vendor/profile-builder");
  revalidatePath("/vendor/preview");
  revalidatePath("/caterers");

  if (cv.slug) {
    revalidatePath(`/caterers/${cv.slug}`);
  }

  redirect("/vendor/profile-builder?saved=1");
}