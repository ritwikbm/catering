"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function submitQuotationAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const request_id = String(formData.get("request_id") || "").trim();
  const total = Number(formData.get("total_amount") || 0);
  const notes = String(formData.get("notes") || "").trim();
  if (!request_id || !Number.isFinite(total) || total <= 0) return;

  const { data: vm } = await supabase
    .from("vendor_members")
    .select("vendor_id, vendors(status)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!vm?.vendor_id) redirect("/vendor/onboarding");

  // Verification gate
  const status = String((vm as any)?.vendors?.status || "");
  if (status !== "verified") {
    redirect(`/vendor/rfqs/${request_id}?error=not_verified`);
  }

  const vendorId = String(vm.vendor_id);

  const { data: existing } = await supabase
    .from("quotations")
    .select("id")
    .eq("quotation_request_id", request_id)
    .eq("vendor_id", vendorId)
    .maybeSingle();

  if (existing?.id) {
    await supabase.from("quotations")
      .update({ total_amount: total, notes, status: "sent" })
      .eq("id", existing.id);
  } else {
    await supabase.from("quotations").insert({
      quotation_request_id: request_id,
      vendor_id: vendorId,
      total_amount: total,
      notes,
      status: "sent",
    });
  }

  const { data: req } = await supabase.from("quotation_requests")
    .select("customer_id").eq("id", request_id).maybeSingle();
  const { data: vendor } = await supabase.from("vendors")
    .select("business_name").eq("id", vendorId).maybeSingle();

  if (req?.customer_id) {
    await supabase.from("notifications").insert({
      user_id: req.customer_id,
      type: "quotation",
      title: "New Catering Offer",
      body: `${vendor?.business_name || "A caterer"} sent you an offer.`,
      link: `/dashboard/requests/${request_id}`,
    });
  }

  revalidatePath(`/vendor/rfqs/${request_id}`);
  revalidatePath(`/dashboard/requests/${request_id}`);
  redirect(`/vendor/rfqs/${request_id}?saved=1`);
}