"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function respondToQuotationAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const quotationId = String(formData.get("quotation_id") || "").trim();
  const response = String(formData.get("response") || "").trim();
  const requestId = String(formData.get("request_id") || "").trim();
  if (!quotationId || !["accept", "reject"].includes(response)) return;

  const { data: qRaw } = await supabase
    .from("quotations")
    .select("*, quotation_requests(*)")
    .eq("id", quotationId)
    .maybeSingle();
  const q = qRaw as any;
  if (!q) return;
  const req = q.quotation_requests;
  if (!req || req.customer_id !== user.id) return;

  const newStatus = response === "accept" ? "accepted" : "rejected";

  if (response === "accept") {
    const { data: existingOrder } = await supabase
      .from("orders")
      .select("id")
      .eq("quotation_id", quotationId)
      .maybeSingle();

    if (!existingOrder?.id) {
      const total = Number(q.total_amount ?? q.grand_total ?? q.amount ?? 0);
      const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

      const { data: insertedOrder, error: orderErr } = await supabase
        .from("orders")
        .insert({
          order_number: orderNumber,
          customer_id: user.id,
          corporate_account_id: req.corporate_account_id || null,
          vendor_id: q.vendor_id,
          quotation_id: quotationId,
          event_id: req.event_id || null,
          event_type: req.event_type || null,
          event_date: req.event_date || null,
          event_time: req.event_time || null,
          guest_count: req.guest_count || null,
          delivery_address: req.event_location || null,
          special_instructions: req.additional_instructions || null,
          status: "awaiting_confirmation",
          payment_status: "unpaid",
          subtotal: total,
          discount_total: 0,
          delivery_charge: 0,
          service_charge: 0,
          tax_total: 0,
          platform_commission: 0,
          vendor_payable: total,
          grand_total: total,
          currency: "BDT",
          ordering_method: req.ordering_method || "public_bidding",
        })
        .select("id")
        .single();

      if (orderErr) {
        console.error("order create failed:", orderErr.message);
        redirect(`/dashboard/requests/${requestId}?error=order_failed`);
      }

      if (insertedOrder?.id) {
        try {
          await supabase.from("order_status_history").insert({
            order_id: insertedOrder.id,
            to_status: "awaiting_confirmation",
            note: "Order created from accepted quotation",
          });
        } catch {}
      }
    }
  }

  await supabase.from("quotations").update({ status: newStatus }).eq("id", quotationId);

  if (q.vendor_id) {
    const { data: vm } = await supabase
      .from("vendor_members")
      .select("user_id")
      .eq("vendor_id", q.vendor_id)
      .eq("is_active", true);
    const userIds = ((vm ?? []) as any[]).map((r) => String(r.user_id || "")).filter(Boolean);
    if (userIds.length) {
      await supabase.from("notifications").insert(
        userIds.map((uid) => ({
          user_id: uid,
          type: "quotation",
          title: response === "accept" ? "Quotation Accepted — Order Created" : "Quotation Rejected",
          body:
            response === "accept"
              ? "A customer accepted your quotation. Please confirm the order from your dashboard."
              : "A customer declined your quotation.",
          link: "/vendor/dashboard",
        }))
      );
    }
  }

  revalidatePath(`/dashboard/requests/${requestId}`);
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  revalidatePath("/dashboard/activity");
  revalidatePath("/dashboard");
  redirect(`/dashboard/requests/${requestId}?responded=${response}`);
}

export async function closeRequestAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const requestId = String(formData.get("request_id") || "").trim();
  if (!requestId) return;

  await supabase
    .from("quotation_requests")
    .update({ status: "closed", updated_at: new Date().toISOString() })
    .eq("id", requestId)
    .eq("customer_id", user.id);

  revalidatePath(`/dashboard/requests/${requestId}`);
  redirect(`/dashboard/requests/${requestId}?closed=1`);
}