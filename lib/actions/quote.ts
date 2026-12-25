"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

const quoteSchema = z.object({
  title: z.string().trim().optional(),
  targeting: z
    .enum(["direct_vendor", "public_open", "selected_only", "selected_open"])
    .default("public_open"),
  event_type: z.string().trim().min(1, "Select an event type"),
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date"),
  event_time: z.string().trim().optional(),
  event_location: z.string().trim().min(3, "Enter event location"),
  guest_count: z.coerce.number().int().min(1, "Guest count must be at least 1"),
  budget_min: z.string().optional(),
  budget_max: z.string().optional(),
  cuisine_preferences: z.string().optional(),
  dietary_requirements: z.string().optional(),
  service_type: z.string().optional(),
  additional_instructions: z.string().optional(),
});

export async function createQuotationRequestAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/quote");

  const raw = Object.fromEntries(formData);
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const d = parsed.data;
  const targeting = d.targeting;

  const vendorIds = formData
    .getAll("vendor_ids")
    .map((v) => String(v))
    .filter(Boolean);

  // টার্গেটিং অনুযায়ী ভ্যালিডেশন
  if (targeting === "direct_vendor" && vendorIds.length !== 1) {
    return {
      error: {
        vendor_ids: ["Select exactly one caterer for a direct custom request"],
      },
    };
  }
  if (
    (targeting === "selected_only" || targeting === "selected_open") &&
    vendorIds.length === 0
  ) {
    return {
      error: {
        vendor_ids: ["Select at least one caterer for this targeting mode"],
      },
    };
  }

  const customEventType = String(formData.get("event_type_custom") || "").trim();
  const eventTypeFinal = customEventType || d.event_type;
  if (d.event_type === "Other" && !customEventType) {
    return {
      error: { event_type: ["Please specify the custom event type"] },
    };
  }

  const isPublic =
    targeting === "public_open" || targeting === "selected_open";
  const orderingMethod =
    targeting === "direct_vendor" ? "direct_custom" : "public_bidding";

  const cuisines = d.cuisine_preferences
    ? d.cuisine_preferences
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const budgetMin = d.budget_min ? Number(d.budget_min) : null;
  const budgetMax = d.budget_max ? Number(d.budget_max) : null;

  const { data: inserted, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      title: d.title || null,
      event_type: eventTypeFinal,
      event_date: d.event_date,
      event_time: d.event_time || null,
      event_location: d.event_location,
      guest_count: d.guest_count,
      budget_min: Number.isFinite(budgetMin) ? budgetMin : null,
      budget_max: Number.isFinite(budgetMax) ? budgetMax : null,
      cuisine_preferences: cuisines,
      dietary_requirements: d.dietary_requirements || null,
      service_type: d.service_type || null,
      additional_instructions: d.additional_instructions || null,
      status: "open",
      ordering_method: orderingMethod,
      is_public: isPublic,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return {
      error: {
        _form: [error?.message ?? "Failed to submit quotation request"],
      },
    };
  }

  // ভেন্ডর রিসিপিয়েন্ট যোগ (থাকলে)
  if (vendorIds.length > 0) {
    const recipients = vendorIds.map((vendor_id) => ({
      quotation_request_id: inserted.id,
      vendor_id,
      status: "invited",
    }));

    const { error: recErr } = await supabase
      .from("quotation_recipients")
      .insert(recipients);

    if (recErr) {
      // ব্যর্থ হলে তৈরি হওয়া রিকোয়েস্ট মুছে ফেলা
      await supabase.from("quotation_requests").delete().eq("id", inserted.id);
      return { error: { _form: [recErr.message] } };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/requests");
  redirect(`/dashboard/requests/${inserted.id}?created=1`);
}