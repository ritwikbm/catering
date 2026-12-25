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
  event_type: z.string().trim().min(1, "Select an event type"),
  event_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date"),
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
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/quote");

  const raw = Object.fromEntries(formData);
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const vendorIds = formData
    .getAll("vendor_ids")
    .map((v) => String(v))
    .filter(Boolean);

  if (vendorIds.length === 0) {
    return { error: { vendor_ids: ["Select at least one caterer"] } };
  }

  const d = parsed.data;
  const cuisines = d.cuisine_preferences
    ? d.cuisine_preferences.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const budgetMin = d.budget_min ? Number(d.budget_min) : null;
  const budgetMax = d.budget_max ? Number(d.budget_max) : null;

  const { data: inserted, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_type: d.event_type,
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
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: { _form: [error?.message ?? "Failed to submit quotation request"] } };
  }

  const recipients = vendorIds.map((vendor_id) => ({
    quotation_request_id: inserted.id,
    vendor_id,
    status: "invited",
  }));

  const { error: recErr } = await supabase
    .from("quotation_recipients")
    .insert(recipients);

  if (recErr) {
    return { error: { _form: [recErr.message] } };
  }

  revalidatePath("/dashboard");
  redirect("/dashboard?quote=submitted");
}
