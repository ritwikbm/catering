
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function respondToQuotationAction(
  formData: FormData
): Promise<void> {
  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const quotationId = String(
    formData.get("quotation_id") || ""
  ).trim();

  const response = String(
    formData.get("response") || ""
  ).trim();

  if (
    !quotationId ||
    !["accept", "reject"].includes(response)
  ) {
    return;
  }

  // Identify the quotation and its request.
  const { data: quotation, error: quotationError } =
    await supabase
      .from("quotations")
      .select("id, quotation_request_id")
      .eq("id", quotationId)
      .maybeSingle();

  if (quotationError || !quotation) return;

  const requestId = String(
    quotation.quotation_request_id
  );

  // Verify ownership before invoking the database action.
  const { data: request, error: requestError } =
    await supabase
      .from("quotation_requests")
      .select("id")
      .eq("id", requestId)
      .eq("customer_id", user.id)
      .maybeSingle();

  if (requestError || !request) return;

  if (response === "accept") {
    const { data: orderId, error: acceptError } =
      await supabase.rpc(
        "accept_customer_quotation",
        {
          p_quotation_id: quotationId,
        }
      );

    if (acceptError || !orderId) {
      console.error(
        "Quotation acceptance failed:",
        acceptError?.message
      );

      const message = String(
        acceptError?.message || ""
      ).toLowerCase();

      const errorCode =
        message.includes("no longer open")
          ? "request_closed"
          : message.includes("no longer available")
            ? "item_already_awarded"
            : message.includes("invalid quotation amount")
              ? "invalid_amount"
              : message.includes("only sent quotations")
                ? "quotation_unavailable"
                : "order_failed";

      redirect(
        `/dashboard/requests/${requestId}?error=${errorCode}`
      );
    }
  } else {
    const { data: rejected, error: rejectError } =
      await supabase.rpc(
        "reject_customer_quotation",
        {
          p_quotation_id: quotationId,
        }
      );

    if (rejectError || rejected !== true) {
      console.error(
        "Quotation rejection failed:",
        rejectError?.message
      );

      const message = String(
        rejectError?.message || ""
      ).toLowerCase();

      const errorCode =
        message.includes("no longer open")
          ? "request_closed"
          : message.includes("only sent quotations")
            ? "quotation_unavailable"
            : "quotation_update_failed";

      redirect(
        `/dashboard/requests/${requestId}?error=${errorCode}`
      );
    }
  }

  revalidatePath(
    `/dashboard/requests/${requestId}`
  );
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  revalidatePath("/vendor/register/rfqs");
  revalidatePath("/dashboard/activity");
  revalidatePath("/dashboard");

  redirect(
    `/dashboard/requests/${requestId}?responded=${response}`
  );
}

export async function closeRequestAction(
  formData: FormData
): Promise<void> {
  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const requestId = String(
    formData.get("request_id") || ""
  ).trim();

  if (!requestId) return;

  // Verify that this request belongs to the customer.
  const { data: request, error: requestError } =
    await supabase
      .from("quotation_requests")
      .select("id, status")
      .eq("id", requestId)
      .eq("customer_id", user.id)
      .maybeSingle();

  if (requestError || !request) return;

  if (request.status !== "open") {
    redirect(
      `/dashboard/requests/${requestId}?error=already_closed`
    );
  }

  // Conditional update prevents closing a request that
  // was accepted, converted, or closed concurrently.
  const { data: updated, error: closeError } =
    await supabase
      .from("quotation_requests")
      .update({
        status: "closed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .eq("customer_id", user.id)
      .eq("status", "open")
      .select("id")
      .maybeSingle();

  if (closeError) {
    console.error(
      "Request close failed:",
      closeError.message
    );

    redirect(
      `/dashboard/requests/${requestId}?error=close_failed`
    );
  }

  // No updated row means another action changed the request.
  if (!updated) {
    redirect(
      `/dashboard/requests/${requestId}?error=already_closed`
    );
  }

  // Closing a request deliberately does not change quotation statuses.
  revalidatePath(
    `/dashboard/requests/${requestId}`
  );
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activity");
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/my-work");
  revalidatePath("/vendor/register/rfqs");
  revalidatePath(
    `/vendor/rfqs/${requestId}`
  );

  redirect(
    `/dashboard/requests/${requestId}?closed=1`
  );
}
