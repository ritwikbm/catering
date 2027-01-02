"use server";

import { activeVendor } from "@/lib/active-vendor";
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

async function getVendorContext() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(slug)"), user.id);

  if (!membership?.vendor_id) redirect("/vendor/onboarding");

  const vendorId = membership.vendor_id as string;
  const slug = (membership as any)?.vendors?.slug as string | undefined;
  return { supabase, vendorId, slug };
}

async function uploadMenuImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  vendorId: string,
  file: File,
  prefix: string
) {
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
}

export async function upsertMenuItemAction(formData: FormData) {
  const { supabase, vendorId, slug } = await getVendorContext();

  const itemId = String(formData.get("item_id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const price = Number(formData.get("price") || 0);
  const serving_size = String(formData.get("serving_size") || "").trim() || null;
  const min_quantity = Number(formData.get("min_quantity") || 1);
  const category_id = String(formData.get("category_id") || "").trim() || null;
  const is_available = formData.get("is_available") === "on" || formData.get("is_available") === "true";

  if (!name || !Number.isFinite(price)) {
    redirect("/vendor/menu?error=invalid_item");
  }

  let image_url: string | null = null;
  const imageFile = formData.get("image");
  if (imageFile instanceof File && imageFile.size > 0) {
    if (!isValidImageFile(imageFile)) redirect("/vendor/menu?error=invalid_image");
    image_url = await uploadMenuImage(supabase, vendorId, imageFile, "menu");
    if (!image_url) redirect("/vendor/menu?error=upload_failed");
  }

  if (itemId) {
    const { data: existing } = await supabase
      .from("menu_items")
      .select("id, vendor_id, image_url")
      .eq("id", itemId)
      .eq("vendor_id", vendorId)
      .maybeSingle();

    if (!existing) redirect("/vendor/menu?error=not_found");

    const updatePayload: any = {
      name,
      description: description || null,
      price,
      serving_size,
      min_quantity: Number.isFinite(min_quantity) ? min_quantity : 1,
      category_id,
      is_available,
    };
    if (image_url) updatePayload.image_url = image_url;

    const { error } = await supabase
      .from("menu_items")
      .update(updatePayload)
      .eq("id", itemId)
      .eq("vendor_id", vendorId);

    if (error) redirect(`/vendor/menu?error=${encodeURIComponent(error.message)}`);
  } else {
    const { data: maxRow } = await supabase
      .from("menu_items")
      .select("sort_order")
      .eq("vendor_id", vendorId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextSort = Number(maxRow?.sort_order || 0) + 1;

    const { error } = await supabase.from("menu_items").insert({
      vendor_id: vendorId,
      name,
      description: description || null,
      price,
      currency: "BDT",
      serving_size,
      min_quantity: Number.isFinite(min_quantity) ? min_quantity : 1,
      category_id,
      is_available,
      image_url,
      dietary_tags: [],
      sort_order: nextSort,
    });

    if (error) redirect(`/vendor/menu?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/vendor/menu");
  revalidatePath("/vendor/preview");
  if (slug) revalidatePath(`/caterers/${slug}`);
  redirect("/vendor/menu?saved=1");
}

export async function deleteMenuItemAction(formData: FormData) {
  const { supabase, vendorId, slug } = await getVendorContext();
  const itemId = String(formData.get("item_id") || "").trim();
  if (!itemId) return;

  await supabase
    .from("menu_items")
    .delete()
    .eq("id", itemId)
    .eq("vendor_id", vendorId);

  revalidatePath("/vendor/menu");
  revalidatePath("/vendor/preview");
  if (slug) revalidatePath(`/caterers/${slug}`);
  redirect("/vendor/menu?deleted=1");
}

export async function moveMenuItemAction(formData: FormData) {
  const { supabase, vendorId, slug } = await getVendorContext();
  const itemId = String(formData.get("item_id") || "").trim();
  const direction = String(formData.get("direction") || "").trim();
  if (!itemId || !["up", "down"].includes(direction)) return;

  const { data: items } = await supabase
    .from("menu_items")
    .select("id, sort_order")
    .eq("vendor_id", vendorId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const list: any[] = items ?? [];
  const idx = list.findIndex((i: any) => i.id === itemId);
  if (idx === -1) return;

  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= list.length) return;

  const newOrder: any[] = [...list];
  [newOrder[idx], newOrder[swapIdx]] = [newOrder[swapIdx], newOrder[idx]];

  for (let i = 0; i < newOrder.length; i++) {
    await supabase
      .from("menu_items")
      .update({ sort_order: i + 1 })
      .eq("id", newOrder[i].id)
      .eq("vendor_id", vendorId);
  }

  revalidatePath("/vendor/menu");
  revalidatePath("/vendor/preview");
  if (slug) revalidatePath(`/caterers/${slug}`);
}

export async function upsertPackageAction(formData: FormData) {
  const { supabase, vendorId, slug } = await getVendorContext();

  const packageId = String(formData.get("package_id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const price = Number(formData.get("price") || 0);
  const pricingModelInput = String(formData.get("pricing_model") || "per_person").trim();
  // The form says "package"; the database stores the equivalent value as "fixed".
  const pricing_model = pricingModelInput === "package" ? "fixed" : pricingModelInput;
  const min_guests = Number(formData.get("min_guests") || 1);
  const max_guests = formData.get("max_guests")
    ? Number(formData.get("max_guests"))
    : null;
  const delivery_charge = Number(formData.get("delivery_charge") || 0);
  const includesRaw = String(formData.get("includes") || "").trim();
  const includes = includesRaw
    ? includesRaw.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)
    : [];
  const is_available = formData.get("is_available") === "on" || formData.get("is_available") === "true";

  if (
    !name ||
    name.length > 160 ||
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isFinite(delivery_charge) ||
    delivery_charge < 0 ||
    !Number.isInteger(min_guests) ||
    min_guests < 1 ||
    (max_guests !== null &&
      (!Number.isInteger(max_guests) || max_guests < min_guests)) ||
    !["per_person", "package"].includes(pricingModelInput)
  ) {
    redirect("/vendor/menu?error=invalid_package");
  }

  let image_url: string | null = null;
  const imageFile = formData.get("image");
  if (imageFile instanceof File && imageFile.size > 0) {
    if (!isValidImageFile(imageFile)) redirect("/vendor/menu?error=invalid_image");
    image_url = await uploadMenuImage(supabase, vendorId, imageFile, "package");
    if (!image_url) redirect("/vendor/menu?error=upload_failed");
  }

  if (packageId) {
    const { data: existing } = await supabase
      .from("catering_packages")
      .select("id, vendor_id, image_url")
      .eq("id", packageId)
      .eq("vendor_id", vendorId)
      .maybeSingle();

    if (!existing) redirect("/vendor/menu?error=not_found");

    const updatePayload: any = {
      name,
      description: description || null,
      price,
      pricing_model,
      min_guests: Number.isFinite(min_guests) ? min_guests : 1,
      max_guests: Number.isFinite(max_guests as number) ? max_guests : null,
      delivery_charge: Number.isFinite(delivery_charge) ? delivery_charge : 0,
      includes,
      is_available,
    };
    if (image_url) updatePayload.image_url = image_url;

    const { error } = await supabase
      .from("catering_packages")
      .update(updatePayload)
      .eq("id", packageId)
      .eq("vendor_id", vendorId);

    if (error) redirect(`/vendor/menu?error=${encodeURIComponent(error.message)}`);
  } else {
    const { data: maxRow } = await supabase
      .from("catering_packages")
      .select("sort_order")
      .eq("vendor_id", vendorId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextSort = Number(maxRow?.sort_order || 0) + 1;

    const { error } = await supabase.from("catering_packages").insert({
      vendor_id: vendorId,
      name,
      description: description || null,
      price,
      pricing_model,
      min_guests: Number.isFinite(min_guests) ? min_guests : 1,
      max_guests: Number.isFinite(max_guests as number) ? max_guests : null,
      delivery_charge: Number.isFinite(delivery_charge) ? delivery_charge : 0,
      includes,
      is_available,
      image_url,
      sort_order: nextSort,
    });

    if (error) redirect(`/vendor/menu?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/vendor/menu");
  revalidatePath("/vendor/preview");
  if (slug) revalidatePath(`/caterers/${slug}`);
  redirect("/vendor/menu?saved=1");
}

export async function deletePackageAction(formData: FormData) {
  const { supabase, vendorId, slug } = await getVendorContext();
  const packageId = String(formData.get("package_id") || "").trim();
  if (!packageId) return;

  await supabase
    .from("catering_packages")
    .delete()
    .eq("id", packageId)
    .eq("vendor_id", vendorId);

  revalidatePath("/vendor/menu");
  revalidatePath("/vendor/preview");
  if (slug) revalidatePath(`/caterers/${slug}`);
  redirect("/vendor/menu?deleted=1");
}

export async function movePackageAction(formData: FormData) {
  const { supabase, vendorId, slug } = await getVendorContext();
  const packageId = String(formData.get("package_id") || "").trim();
  const direction = String(formData.get("direction") || "").trim();
  if (!packageId || !["up", "down"].includes(direction)) return;

  const { data: packages } = await supabase
    .from("catering_packages")
    .select("id, sort_order")
    .eq("vendor_id", vendorId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const list: any[] = packages ?? [];
  const idx = list.findIndex((p: any) => p.id === packageId);
  if (idx === -1) return;

  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= list.length) return;

  const newOrder: any[] = [...list];
  [newOrder[idx], newOrder[swapIdx]] = [newOrder[swapIdx], newOrder[idx]];

  for (let i = 0; i < newOrder.length; i++) {
    await supabase
      .from("catering_packages")
      .update({ sort_order: i + 1 })
      .eq("id", newOrder[i].id)
      .eq("vendor_id", vendorId);
  }

  revalidatePath("/vendor/menu");
  revalidatePath("/vendor/preview");
  if (slug) revalidatePath(`/caterers/${slug}`);
}