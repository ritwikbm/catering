"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type RequestItem = {
  name: string;
  quantity: number | null;
  unit: string | null;
  notes: string | null;
};

export async function createVendorEventRequestAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const eventId = String(formData.get("event_id") || "").trim();
  const vendorId = String(formData.get("vendor_id") || "").trim();
  const itemsRaw = String(formData.get("items_raw") || "").trim();
  if (!eventId || !vendorId || !itemsRaw) redirect("/events?error=missing_details");

  const items: RequestItem[] = [];
  for (const line of itemsRaw.split(/\r?\n/)) {
    const parts = line.split("|").map((part) => part.trim());
    const name = parts[0];
    if (!name) continue;
    const quantity = parts[1] ? Number(parts[1]) : null;
    if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0)) {
      redirect(`/events/${eventId}?error=invalid_item_quantity`);
    }
    items.push({
      name: name.slice(0, 200),
      quantity,
      unit: parts[2] ? parts[2].slice(0, 50) : null,
      notes: parts[3] ? parts[3].slice(0, 500) : null,
    });
  }
  if (!items.length) redirect(`/events/${eventId}?error=no_items`);
  if (items.length > 50) redirect(`/events/${eventId}?error=too_many_items`);

  const { data: event } = await supabase.from("events").select("event_name").eq("id", eventId).eq("customer_id", user.id).maybeSingle();
  if (!event) redirect("/events?error=event_not_found");

  const { data: requestId, error } = await supabase.rpc("create_direct_event_vendor_request", {
    p_event_id: eventId,
    p_vendor_id: vendorId,
    p_items: items,
  });
  if (error || !requestId) {
    const message = String(error?.message || "").toLowerCase();
    const code = message.includes("verified") ? "vendor_unavailable"
      : message.includes("private") ? "private_event_required"
      : message.includes("published") ? "procurement_already_published"
      : "request_creation_failed";
    redirect(`/events/${eventId}?error=${code}`);
  }

  const { data: members } = await supabase.from("vendor_members").select("user_id").eq("vendor_id", vendorId).eq("is_active", true);
  const userIds = Array.from(new Set(((members || []) as any[]).map((member) => String(member.user_id || "")).filter(Boolean)));
  if (userIds.length) {
    await supabase.from("notifications").insert(userIds.map((userId) => ({
      user_id: userId,
      type: "request",
      title: "New Direct Catering Request",
      body: `${event.event_name} — ${items.length} item${items.length > 1 ? "s" : ""} requested`,
      link: `/vendor/rfqs/${requestId}`,
    })));
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");
  revalidatePath("/vendor/dashboard");
  redirect(`/events/${eventId}?request_sent=1`);
}
