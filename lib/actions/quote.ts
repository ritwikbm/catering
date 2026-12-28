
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
  targeting: z
    .enum([
      "direct_vendor",
      "public_open",
      "selected_only",
      "selected_open",
    ])
    .default("public_open"),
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/quote");

  const raw = Object.fromEntries(formData.entries());
  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const d = parsed.data;
  const targeting = d.targeting;

  const vendorIds = Array.from(
    new Set(
      formData
        .getAll("vendor_ids")
        .map((value) => String(value).trim())
        .filter(Boolean)
    )
  );

  const eventId =
    d.event_id && d.event_id.trim() ? d.event_id.trim() : null;

  // A direct request must go to exactly one vendor.
  if (targeting === "direct_vendor" && vendorIds.length !== 1) {
    return {
      error: {
        vendor_ids: ["Please choose exactly one caterer."],
      },
    };
  }

  // Selected-vendor modes require at least one vendor.
  if (
    (targeting === "selected_only" ||
      targeting === "selected_open") &&
    vendorIds.length === 0
  ) {
    return {
      error: {
        vendor_ids: ["Select at least one caterer."],
      },
    };
  }

  let ev: any = null;

  // Load and verify ownership of the selected Event.
  if (eventId) {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .eq("customer_id", user.id)
      .maybeSingle();

    if (error || !data) {
      return {
        error: {
          _form: ["Selected event was not found or does not belong to you."],
        },
      };
    }

    ev = data;

    // Existing Events must use the direct-vendor journey.
    // Public Event procurement is configured separately.
    if (targeting !== "direct_vendor") {
      return {
        error: {
          _form: [
            "An existing Event can only be used for a direct vendor request here. Configure public procurement from the Event page.",
          ],
        },
      };
    }
  }

  // Verify every selected vendor is currently verified.
  if (vendorIds.length > 0) {
    const { data: verifiedVendors, error: vendorError } = await supabase
      .from("vendors")
      .select("id")
      .in("id", vendorIds)
      .eq("status", "verified");

    if (vendorError) {
      return {
        error: {
          _form: ["Could not verify the selected caterers. Please try again."],
        },
      };
    }

    const verifiedIds = new Set(
      (verifiedVendors ?? []).map((vendor: any) => String(vendor.id))
    );

    if (vendorIds.some((id) => !verifiedIds.has(id))) {
      return {
        error: {
          vendor_ids: [
            "One or more selected caterers are no longer verified. Refresh and try again.",
          ],
        },
      };
    }
  }

  // Existing Event details take priority over manually entered details.
  const event_type = ev?.event_type || d.event_type;
  const event_date = ev?.event_date || d.event_date;
  const event_time = ev?.event_time || d.event_time || null;
  const event_location = ev?.event_location || d.event_location;
  const guest_count = ev?.guest_count || d.guest_count;

  if (
    !event_type ||
    !event_date ||
    !event_location ||
    !guest_count ||
    guest_count < 1
  ) {
    return {
      error: {
        _form: [
          "Fill event type, date, location and guest count — or attach to an existing Event.",
        ],
      },
    };
  }

  const budgetMin =
    ev?.budget_min ?? (d.budget_min ? Number(d.budget_min) : null);

  const budgetMax =
    ev?.budget_max ?? (d.budget_max ? Number(d.budget_max) : null);

  if (
    budgetMin !== null &&
    (!Number.isFinite(budgetMin) || budgetMin < 0)
  ) {
    return {
      error: {
        budget_min: ["Enter a valid minimum budget."],
      },
    };
  }

  if (
    budgetMax !== null &&
    (!Number.isFinite(budgetMax) || budgetMax < 0)
  ) {
    return {
      error: {
        budget_max: ["Enter a valid maximum budget."],
      },
    };
  }

  if (
    budgetMin !== null &&
    budgetMax !== null &&
    budgetMin > budgetMax
  ) {
    return {
      error: {
        budget_max: ["Maximum budget must be greater than minimum budget."],
      },
    };
  }

  const cuisines = d.cuisine_preferences
    ? d.cuisine_preferences
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
    : [];

  const isPublic =
    targeting === "public_open" || targeting === "selected_open";

  const orderingMethod =
    targeting === "direct_vendor"
      ? "direct_custom"
      : "public_bidding";

  // Existing Event requests remain private.
  // Standalone public requests have no Event relationship.
  const { data: inserted, error } = await supabase
    .from("quotation_requests")
    .insert({
      customer_id: user.id,
      event_id: eventId,
      title:
        d.title ||
        `${event_type} catering${ev ? ` — ${ev.event_name}` : ""}`,
      event_type,
      event_date,
      event_time,
      event_location,
      guest_count,
      budget_min: budgetMin,
      budget_max: budgetMax,
      cuisine_preferences: cuisines,
      dietary_requirements: d.dietary_requirements || null,
      additional_instructions: d.additional_instructions || null,
      status: "open",
      ordering_method: orderingMethod,
      is_public: isPublic,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return {
      error: {
        _form: ["Could not submit your request. Please try again."],
      },
    };
  }

  // Create vendor invitations.
  if (vendorIds.length > 0) {
    const { error: recipientError } = await supabase
      .from("quotation_recipients")
      .insert(
        vendorIds.map((vendor_id) => ({
          quotation_request_id: inserted.id,
          vendor_id,
          status: "invited",
        }))
      );

    if (recipientError) {
      await supabase
        .from("quotation_requests")
        .delete()
        .eq("id", inserted.id)
        .eq("customer_id", user.id);

      return {
        error: {
          _form: ["Could not invite the selected caterers. Please try again."],
        },
      };
    }

    const { data: members } = await supabase
      .from("vendor_members")
      .select("user_id")
      .in("vendor_id", vendorIds)
      .eq("is_active", true);

    const userIds = Array.from(
      new Set(
        ((members ?? []) as any[])
          .map((member) => String(member.user_id))
          .filter(Boolean)
      )
    );

    if (userIds.length > 0) {
      await supabase.from("notifications").insert(
        userIds.map((userId) => ({
          user_id: userId,
          type: "request",
          title: "New Catering Request",
          body: `${event_type} • ${event_date} • ${guest_count} guests`,
          link: `/vendor/rfqs/${inserted.id}`,
        }))
      );
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/requests");

  if (eventId) {
    revalidatePath(`/events/${eventId}`);
  }

  redirect(`/dashboard/requests/${inserted.id}?created=1`);
}
