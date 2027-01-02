"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

const profileSchema = z.object({
  vendor_id: z.string().uuid(),
  tagline: z.string().trim().optional(),
  description: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email("Valid email required").optional().or(z.literal("")),
  min_order_quantity: z.coerce.number().int().min(1),
  lead_time_hours: z.coerce.number().int().min(1),
  city: z.string().trim().min(2),
  district: z.string().trim().min(2),
});

export async function updateVendorProfileAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const d = parsed.data;
  const { error } = await supabase
    .from("vendors")
    .update({
      tagline: d.tagline || null,
      description: d.description || null,
      phone: d.phone || null,
      email: d.email || null,
      min_order_quantity: d.min_order_quantity,
      lead_time_hours: d.lead_time_hours,
      city: d.city,
      district: d.district,
    })
    .eq("id", d.vendor_id);

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/vendor/dashboard");
  revalidatePath("/caterers");
  return { success: true };
}

const menuItemSchema = z.object({
  vendor_id: z.string().uuid(),
  name: z.string().trim().min(2, "Item name required"),
  description: z.string().trim().optional(),
  price: z.coerce.number().min(0, "Valid price required"),
  serving_size: z.string().trim().optional(),
  dietary_tags: z.string().optional(),
  min_quantity: z.coerce.number().int().min(1),
  category_id: z.string().optional(),
});

export async function createMenuItemAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const parsed = menuItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const d = parsed.data;
  const tags = d.dietary_tags
    ? d.dietary_tags.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  const { error } = await supabase.from("menu_items").insert({
    vendor_id: d.vendor_id,
    category_id: d.category_id || null,
    name: d.name,
    description: d.description || null,
    price: d.price,
    serving_size: d.serving_size || null,
    dietary_tags: tags,
    min_quantity: d.min_quantity,
    is_available: true,
  });

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/vendor/dashboard");
  revalidatePath("/caterers");
  return { success: true };
}

const packageSchema = z.object({
  vendor_id: z.string().uuid(),
  name: z.string().trim().min(2, "Package name required"),
  description: z.string().trim().optional(),
  pricing_model: z.enum(["per_person", "fixed"]),
  price: z.coerce.number().min(0),
  min_guests: z.coerce.number().int().min(1),
  max_guests: z.string().optional(),
  service_type: z.string().trim().optional(),
  delivery_charge: z.coerce.number().min(0).default(0),
  includes: z.string().optional(),
});

export async function createPackageAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const parsed = packageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const d = parsed.data;
  const maxGuests = d.max_guests ? Number(d.max_guests) : null;
  const includesList = d.includes
    ? d.includes.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const { error } = await supabase.from("catering_packages").insert({
    vendor_id: d.vendor_id,
    name: d.name,
    description: d.description || null,
    pricing_model: d.pricing_model,
    price: d.price,
    min_guests: d.min_guests,
    max_guests: Number.isFinite(maxGuests) ? maxGuests : null,
    service_type: d.service_type || null,
    delivery_charge: d.delivery_charge ?? 0,
    includes: includesList,
    is_available: true,
  });

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/vendor/dashboard");
  revalidatePath("/caterers");
  return { success: true };
}
