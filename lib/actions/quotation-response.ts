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
    .select("*, quotation_requests(customer_id)")
    .eq("id", quotationId)
    .maybeSingle();
  const q = qRaw as any;
  if (!q) return;
  if (q.quotation_requests?.customer_id !== user.id) return;

  const newStatus = response === "accept" ? "accepted" : "rejected";
  await supabase.from("quotations").update({ status: newStatus }).eq("id", quotationId);

  if (q.vendor_id) {
    const { data: vm } = await supabase
      .from("vendor_members").select("user_id")
      .eq("vendor_id", q.vendor_id).eq("is_active", true);
    const userIds = (vm ?? []).map((r: any) => r.user_id);
    if (userIds.length) {
      await supabase.from("notifications").insert(
        userIds.map((uid: string) => ({
          user_id: uid,
          type: "quotation",
          title: response === "accept" ? "Quotation Accepted" : "Quotation Rejected",
          body: response === "accept"
            ? "A customer accepted your quotation. Please confirm the order."
            : "A customer declined your quotation.",
          link: `/vendor/rfqs/${requestId}`,
        }))
      );
    }
  }

  revalidatePath(`/dashboard/requests/${requestId}`);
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
    .eq("id", requestId).eq("customer_id", user.id);
  revalidatePath(`/dashboard/requests/${requestId}`);
}