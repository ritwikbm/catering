"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { error: Record<string, string[] | undefined> }
  | { success: true }
  | null;

const quoteItemSchema = z.object({
  description: z.string().trim().min(1),
  quantity: z.coerce.number().min(0),
  unit_price: z.coerce.number().min(0),
  per_person: z.boolean().optional(),
});

const buildQuotationSchema = z.object({
  quotation_request_id: z.string().uuid(),
  vendor_id: z.string().uuid(),
  subtotal: z.coerce.number().min(0),
  service_charge: z.coerce.number().min(0).default(0),
  delivery_charge: z.coerce.number().min(0).default(0),
  discount: z.coerce.number().min(0).default(0),
  tax: z.coerce.number().min(0).default(0),
  total_amount: z.coerce.number().min(0),
  valid_until: z.string().optional(),
  payment_terms: z.string().optional(),
  special_conditions: z.string().optional(),
  notes: z.string().optional(),
  items_json: z.string().optional(),
});

export async function submitQuotationAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = buildQuotationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const d = parsed.data;
  const isMember = await supabase.rpc("is_vendor_member", { p_vendor: d.vendor_id });
  if (!isMember.data) return { error: { _form: ["Not authorized for this vendor"] } };

  let items: z.infer<typeof quoteItemSchema>[] = [];
  if (d.items_json) {
    try {
      const raw = JSON.parse(d.items_json);
      if (Array.isArray(raw)) {
        items = raw
          .map((it) => quoteItemSchema.safeParse(it))
          .filter((r) => r.success)
          .map((r) => (r as { success: true; data: z.infer<typeof quoteItemSchema> }).data);
      }
    } catch {
      items = [];
    }
  }

  const { data: existing } = await supabase
    .from("quotations")
    .select("id")
    .eq("quotation_request_id", d.quotation_request_id)
    .eq("vendor_id", d.vendor_id)
    .maybeSingle();

  let quotationId = existing?.id as string | undefined;

  if (!quotationId) {
    const { data: inserted, error } = await supabase
      .from("quotations")
      .insert({
        quotation_request_id: d.quotation_request_id,
        vendor_id: d.vendor_id,
        status: "sent",
        total_amount: d.total_amount,
        valid_until: d.valid_until || null,
        payment_terms: d.payment_terms || null,
        special_conditions: d.special_conditions || null,
      })
      .select("id")
      .single();
    if (error || !inserted) return { error: { _form: [error?.message ?? "Failed to create quotation"] } };
    quotationId = inserted.id;
  }

  const { data: versions } = await supabase
    .from("quotation_versions")
    .select("version_number")
    .eq("quotation_id", quotationId)
    .order("version_number", { ascending: false })
    .limit(1);

  const nextVersion = ((versions?.[0]?.version_number as number | undefined) ?? 0) + 1;

  const { data: ver, error: verErr } = await supabase
    .from("quotation_versions")
    .insert({
      quotation_id: quotationId,
      version_number: nextVersion,
      total_amount: d.total_amount,
      subtotal: d.subtotal,
      service_charge: d.service_charge ?? 0,
      delivery_charge: d.delivery_charge ?? 0,
      discount: d.discount ?? 0,
      tax: d.tax ?? 0,
      notes: d.notes || null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (verErr || !ver) return { error: { _form: [verErr?.message ?? "Version save failed"] } };

  if (items.length > 0) {
    const rows = items.map((it, idx) => ({
      quotation_version_id: ver.id,
      description: it.description,
      quantity: it.quantity,
      unit_price: it.unit_price,
      per_person: !!it.per_person,
      sort_order: idx,
    }));
    const { error: itemErr } = await supabase.from("quotation_items").insert(rows);
    if (itemErr) return { error: { _form: [itemErr.message] } };
  }

  await supabase
    .from("quotations")
    .update({
      current_version_id: ver.id,
      status: "sent",
      total_amount: d.total_amount,
      valid_until: d.valid_until || null,
      payment_terms: d.payment_terms || null,
      special_conditions: d.special_conditions || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", quotationId);

  await supabase
    .from("quotation_recipients")
    .update({ status: "quoted" })
    .eq("quotation_request_id", d.quotation_request_id)
    .eq("vendor_id", d.vendor_id);

  revalidatePath("/vendor/dashboard");
  revalidatePath(`/vendor/rfqs/${d.quotation_request_id}`);
  revalidatePath(`/dashboard/requests/${d.quotation_request_id}`);
  return { success: true };
}

export async function acceptQuotationAction(formData: FormData) {
  const supabase = createClient();
  const quotationId = String(formData.get("quotation_id") ?? "");
  if (!quotationId) redirect("/dashboard");

  const { data: orderId, error } = await supabase.rpc("accept_quotation", {
    p_quotation_id: quotationId,
  });

  if (error || !orderId) {
    redirect(`/dashboard?error=${encodeURIComponent(error?.message ?? "Could not accept quotation")}`);
  }

  redirect(`/orders/${orderId}`);
}
