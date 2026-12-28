
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type RequestItem = {
  name: string;
  quantity: number;
  unit: string | null;
  notes: string | null;
};

export async function createVendorEventRequestAction(
  formData: FormData
): Promise<void> {
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const eventId = String(formData.get("event_id") || "").trim();
  const vendorId = String(formData.get("vendor_id") || "").trim();
  const itemsRaw = String(formData.get("items_raw") || "").trim();

  if (!eventId || !vendorId || !itemsRaw) {
    redirect("/events?error=missing_details");
  }

  // The event must belong to the logged-in customer.
  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .eq("customer_id", user.id)
    .maybeSingle();

  if (eventError || !event) {
    redirect("/events?error=event_not_found");
  }

  // Direct vendor requests are only for private events.
  if (event.visibility !== "private") {
    redirect(`/events/${eventId}?error=private_event_required`);
  }

  // A published public procurement must use its configured procurement flow.
  if (event.procurement_state === "published") {
    redirect(`/events/${eventId}?error=procurement_already_published`);
  }

  // The selected vendor must currently be verified.
  const { data: vendor, error: vendorError } = await supabase
    .from("vendors")
    .select("id,business_name,status,business_type")
    .eq("id", vendorId)
    .maybeSingle();

  if (
    vendorError ||
    !vendor ||
    vendor.status !== "verified" ||
    !vendor.business_type
  ) {
    redirect("/caterers?error=vendor_unavailable");
  }

  // Parse: item name | quantity | unit | notes
  const items: RequestItem[] = [];

  for (const line of itemsRaw.split(/\r?\n/)) {
    const parts = line.split("|").map((part) => part.trim());
    const name = parts[0];

    if (!name) continue;

    const quantityText = parts[1] || "";
    const quantity = quantityText ? Number(quantityText) : null;

    if (
      quantityText &&
      (!Number.isFinite(quantity) || Number(quantity) <= 0)
    ) {
      redirect(`/events/${eventId}?error=invalid_item_quantity`);
    }

    items.push({
      name: name.slice(0, 200),
      quantity: quantity === null ? null : Number(quantity),
      unit: parts[2] ? parts[2].slice(0, 50) : null,
      notes: parts[3] ? parts[3].slice(0, 500) : null,
    });
  }

  if (items.length === 0) {
    redirect(`/events/${eventId}?error=no_items`);
  }

  if (items.length > 50) {
    redirect(`/events/${eventId}?error=too_many_items`);
  }

  // Create a private request linked to the existing Event.
  const { data: request, error: requestError } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id: eventId,
      title: `${event.event_name} — direct request`,
      event_type: event.event_type,
      event_date: event.event_date,
      event_time: event.event_time,
      guest_count: event.guest_count,
      event_location: event.event_location,
      budget_min: event.budget_min,
      budget_max: event.budget_max,
      additional_instructions: event.special_instructions || null,
      ordering_method: "direct_custom",
      is_public: false,
      status: "open",
    })
    .select("id")
    .single();

  if (requestError || !request) {
    redirect(
      `/events/${eventId}?error=${encodeURIComponent(
        requestError?.message || "request_creation_failed"
      )}`
    );
  }

  // Invite only the vendor selected by the customer.
  const { error: recipientError } = await supabase
    .from("quotation_recipients")
    .insert({
      quotation_request_id: request.id,
      vendor_id: vendorId,
      status: "invited",
    });

  if (recipientError) {
    await supabase
      .from("quotation_requests")
      .delete()
      .eq("id", request.id)
      .eq("customer_id", user.id);

    redirect(`/events/${eventId}?error=request_invitation_failed`);
  }

  // Store each requested item separately.
  const itemRows = items.map((item) => ({
    event_id: eventId,
    quotation_request_id: request.id,
    customer_id: user.id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    notes: item.notes,
    eligible_vendor_types: [vendor.business_type],
  }));

  const { error: itemError } = await supabase
    .from("event_items")
    .insert(itemRows);

  if (itemError) {
    await supabase
      .from("quotation_recipients")
      .delete()
      .eq("quotation_request_id", request.id)
      .eq("vendor_id", vendorId);

    await supabase
      .from("quotation_requests")
      .delete()
      .eq("id", request.id)
      .eq("customer_id", user.id);

    redirect(
      `/events/${eventId}?error=${encodeURIComponent(
        itemError.message || "item_creation_failed"
      )}`
    );
  }

  // Notify active members of the selected vendor.
  const { data: members } = await supabase
    .from("vendor_members")
    .select("user_id")
    .eq("vendor_id", vendorId)
    .eq("is_active", true);

  const userIds = Array.from(
    new Set(
      (members || [])
        .map((member: any) => String(member.user_id || ""))
        .filter(Boolean)
    )
  );

  if (userIds.length > 0) {
    await supabase.from("notifications").insert(
      userIds.map((userId) => ({
        user_id: userId,
        type: "request",
        title: "New Direct Catering Request",
        body: `${event.event_name} — ${items.length} item${
          items.length > 1 ? "s" : ""
        } requested`,
        link: `/vendor/rfqs/${request.id}`,
      }))
    );
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");
  revalidatePath("/vendor/dashboard");

  redirect(`/events/${eventId}?request_sent=1`);
}
