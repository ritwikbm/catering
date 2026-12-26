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
  event_type: z.string().trim().min(1, "Please select what kind of event it is"),
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date"),
  event_time: z.string().trim().optional(),
  event_location: z.string().trim().min(3, "Please enter where the event will be"),
  guest_count: z.coerce.number().int().min(1, "How many guests?"),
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
  const supabase: any = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/quote");

  const raw = Object.fromEntries(formData.entries());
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

  if (targeting === "direct_vendor" && vendorIds.length !== 1) {
    return {
      error: {
        vendor_ids: ["Please choose the one caterer you want to ask"],
      },
    };
  }

  if (
    (targeting === "selected_only" || targeting === "selected_open") &&
    vendorIds.length === 0
  ) {
    return {
      error: {
        vendor_ids: ["Please select at least one caterer"],
      },
    };
  }

  const customEventType = String(formData.get("event_type_custom") || "").trim();
  const eventTypeFinal = customEventType || d.event_type;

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

  const { data: insertedRaw, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      title: d.title || `${eventTypeFinal} catering`,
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

  const inserted = insertedRaw as any;
  if (error || !inserted) {
    return {
      error: {
        _form: ["Could not submit your request. Please try again."],
      },
    };
  }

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
      await supabase.from("quotation_requests").delete().eq("id", inserted.id);
      return {
        error: { _form: ["Could not invite the selected caterers. Please try again."] },
      };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/requests");
  redirect(`/dashboard/requests/${inserted.id}?created=1`);
}