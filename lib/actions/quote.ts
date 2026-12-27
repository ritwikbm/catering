"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

const schema = z.object({
  event_id: z.string().optional(),
  targeting: z.enum(["direct_vendor", "public_open", "selected_only", "selected_open"]).default("public_open"),
  title: z.string().optional(),
  event_type: z.string().optional(),
  event_date: z.string().optional(),
  event_time: z.string().optional(),
  event_location: z.string().optional(),
  guest_count: z.coerce.number().optional(),
  budget_min: z.string().optional(),
  budget_max: z.string().optional(),
  cuisine_preferences: z.string().optional(),
  dietary_requirements: z.string().optional(),
  additional_instructions: z.string().optional(),
});

export async function createQuotationRequestAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/quote");

  const raw = Object.fromEntries(formData.entries());
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const d = parsed.data;
  const targeting = d.targeting;
  const vendorIds = formData.getAll("vendor_ids").map((v) => String(v)).filter(Boolean);
  const eventId = d.event_id && d.event_id.trim() ? d.event_id.trim() : null;

  if (targeting === "direct_vendor" && vendorIds.length !== 1) {
    return { error: { vendor_ids: ["Please choose one caterer."] } };
  }
  if ((targeting === "selected_only" || targeting === "selected_open") && vendorIds.length === 0) {
    return { error: { vendor_ids: ["Select at least one caterer."] } };
  }

  let ev: any = null;
  if (eventId) {
    const { data } = await supabase.from("events").select("*")
      .eq("id", eventId).eq("customer_id", user.id).maybeSingle();
    if (!data) return { error: { _form: ["Selected event not found."] } };
    ev = data;
  }

  const event_type = ev?.event_type || d.event_type;
  const event_date = ev?.event_date || d.event_date;
  const event_time = ev?.event_time || d.event_time || null;
  const event_location = ev?.event_location || d.event_location;
  const guest_count = ev?.guest_count || d.guest_count;

  if (!event_type || !event_date || !event_location || !guest_count) {
    return { error: { _form: ["Fill event type, date, location and guest count — or attach to an existing event."] } };
  }

  const budgetMin = ev?.budget_min ?? (d.budget_min ? Number(d.budget_min) : null);
  const budgetMax = ev?.budget_max ?? (d.budget_max ? Number(d.budget_max) : null);
  const cuisines = d.cuisine_preferences
    ? d.cuisine_preferences.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const isPublic = targeting === "public_open" || targeting === "selected_open";
  const orderingMethod = targeting === "direct_vendor" ? "direct_custom" : "public_bidding";

  const { data: insertedRaw, error } = await supabase.from("quotation_requests").insert({
    customer_id: user.id,
    event_id: eventId,
    title: d.title || `${event_type} catering${ev ? ` — ${ev.event_name}` : ""}`,
    event_type, event_date, event_time, event_location, guest_count,
    budget_min: Number.isFinite(budgetMin) ? budgetMin : null,
    budget_max: Number.isFinite(budgetMax) ? budgetMax : null,
    cuisine_preferences: cuisines,
    dietary_requirements: d.dietary_requirements || null,
    additional_instructions: d.additional_instructions || null,
    status: "open",
    ordering_method: orderingMethod,
    is_public: isPublic,
  }).select("id").single();

  const inserted = insertedRaw as any;
  if (error || !inserted) return { error: { _form: ["Could not submit request."] } };

  if (vendorIds.length > 0) {
    const { error: recErr } = await supabase.from("quotation_recipients").insert(
      vendorIds.map((vendor_id) => ({ quotation_request_id: inserted.id, vendor_id, status: "invited" }))
    );
    if (recErr) {
      await supabase.from("quotation_requests").delete().eq("id", inserted.id);
      return { error: { _form: ["Could not invite vendors."] } };
    }
    const { data: vms } = await supabase.from("vendor_members").select("user_id")
      .in("vendor_id", vendorIds).eq("is_active", true);
    const uids = Array.from(new Set(((vms ?? []) as any[]).map((m) => String(m.user_id)).filter(Boolean)));
    if (uids.length) {
      await supabase.from("notifications").insert(uids.map((uid) => ({
        user_id: uid, type: "request", title: "New Catering Request",
        body: `${event_type} • ${event_date} • ${guest_count} guests`,
        link: `/vendor/rfqs/${inserted.id}`,
      })));
    }
  }

  revalidatePath("/dashboard");
  if (eventId) revalidatePath(`/events/${eventId}`);
  redirect(`/dashboard/requests/${inserted.id}?created=1`);
}