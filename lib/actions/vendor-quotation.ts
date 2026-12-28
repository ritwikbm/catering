
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function submitQuotationAction(
  formData: FormData
): Promise<void> {
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const requestId = String(
    formData.get("request_id") || ""
  ).trim();

  const eventItemId =
    String(formData.get("event_item_id") || "").trim() || null;

  const total = Number(
    formData.get("total_amount") || 0
  );

  const notes = String(
    formData.get("notes") || ""
  ).trim();

  if (!requestId) {
    redirect("/vendor/dashboard");
  }

  if (
    !Number.isFinite(total) ||
    total <= 0 ||
    total > 999999999999
  ) {
    redirect(
      `/vendor/rfqs/${requestId}?error=invalid_amount`
    );
  }

  // Resolve the authenticated user's active vendor membership.
  const { data: membership, error: membershipError } =
    await supabase
      .from("vendor_members")
      .select(
        "vendor_id, vendors(status, business_name)"
      )
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

  if (membershipError || !membership?.vendor_id) {
    redirect("/vendor/onboarding");
  }

  const vendorId = String(membership.vendor_id);

  const vendor = Array.isArray(membership.vendors)
    ? membership.vendors[0]
    : membership.vendors;

  if (String(vendor?.status || "") !== "verified") {
    redirect(
      `/vendor/rfqs/${requestId}?error=not_verified`
    );
  }

  // Build a compatible quotation payload.
  const payload = {
    subtotal: total,
    service_charge: 0,
    delivery_charge: 0,
    discount: 0,
    tax: 0,
    total_amount: total,
    valid_until: null,
    payment_terms: null,
    special_conditions: null,
    notes: notes || null,
    items: [
      {
        description: eventItemId
          ? "Event item quotation"
          : "Catering quotation",
        quantity: 1,
        unit_price: total,
        per_person: false,
      },
    ],
  };

  // The database function handles validation, authorization,
  // quotation versioning and line-item creation transactionally.
  const { error: submissionError } = await supabase.rpc(
    "submit_vendor_quotation",
    {
      p_request_id: requestId,
      p_vendor_id: vendorId,
      p_event_item_id: eventItemId,
      p_payload: payload,
    }
  );

  if (submissionError) {
    console.error(
      "Quotation submission failed:",
      submissionError.message
    );

    const message = String(
      submissionError.message || ""
    ).toLowerCase();

    if (message.includes("not verified")) {
      redirect(
        `/vendor/rfqs/${requestId}?error=not_verified`
      );
    }

    if (
      message.includes("not eligible") ||
      message.includes("not available to this vendor") ||
      message.includes("not authorized")
    ) {
      redirect(
        `/vendor/rfqs/${requestId}?error=not_eligible`
      );
    }

    if (
      message.includes("event item is not available")
    ) {
      redirect(
        `/vendor/rfqs/${requestId}?error=item_unavailable`
      );
    }

    if (
      message.includes("can no longer be revised")
    ) {
      redirect(
        `/vendor/rfqs/${requestId}?error=quotation_locked`
      );
    }

    if (message.includes("request is not open")) {
      redirect(
        `/vendor/rfqs/${requestId}?error=request_unavailable`
      );
    }

    redirect(
      `/vendor/rfqs/${requestId}?error=quotation_save_failed`
    );
  }

  // Notify the customer after the quotation has been saved.
  // Notification failure must not undo a successful quotation.
  const { data: request } = await supabase
    .from("quotation_requests")
    .select("customer_id")
    .eq("id", requestId)
    .maybeSingle();

  if (request?.customer_id) {
    await supabase.from("notifications").insert({
      user_id: request.customer_id,
      type: "quotation",
      title: "New Catering Offer",
      body: `${
        vendor?.business_name || "A caterer"
      } sent you an offer.`,
      link: `/dashboard/requests/${requestId}`,
    });
  }

  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  revalidatePath(`/vendor/rfqs/${requestId}`);
  revalidatePath(`/dashboard/requests/${requestId}`);
  revalidatePath("/dashboard/activity");
  revalidatePath("/notifications");

  redirect(
    `/vendor/rfqs/${requestId}?saved=1`
  );
}
