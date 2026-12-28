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
  event_type_custom: z.string().optional(),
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

const MAX_PHOTOS = 5;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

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

  const photos = formData
    .getAll("reference_photos")
    .filter(
      (value): value is File =>
        value instanceof File && value.size > 0
    );

  if (photos.length > MAX_PHOTOS) {
    return {
      error: {
        _form: ["You can upload a maximum of 5 reference photos."],
      },
    };
  }

  if (
    photos.some(
      (file) =>
        !ALLOWED_TYPES.includes(file.type) ||
        file.size > MAX_PHOTO_SIZE
    )
  ) {
    return {
      error: {
        _form: [
          "Use JPG, PNG or WebP photos under 5 MB each.",
        ],
      },
    };
  }

  const vendorIds = Array.from(
    new Set(
      formData
        .getAll("vendor_ids")
        .map((value) => String(value).trim())
        .filter(Boolean)
    )
  );

  const eventId =
    d.event_id && d.event_id.trim()
      ? d.event_id.trim()
      : null;

  if (targeting === "direct_vendor" && vendorIds.length !== 1) {
    return {
      error: {
        vendor_ids: ["Please choose exactly one caterer."],
      },
    };
  }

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
          _form: [
            "Selected event was not found or does not belong to you.",
          ],
        },
      };
    }

    ev = data;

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

  if (vendorIds.length > 0) {
    const { data: verifiedVendors, error: vendorError } =
      await supabase
        .from("vendors")
        .select("id")
        .in("id", vendorIds)
        .eq("status", "verified");

    if (vendorError) {
      return {
        error: {
          _form: [
            "Could not verify the selected caterers. Please try again.",
          ],
        },
      };
    }

    const verifiedIds = new Set(
      (verifiedVendors ?? []).map((vendor: any) =>
        String(vendor.id)
      )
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

  const event_type =
    ev?.event_type ||
    (d.event_type === "Other"
      ? d.event_type_custom
      : d.event_type);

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
    ev?.budget_min ??
    (d.budget_min ? Number(d.budget_min) : null);

  const budgetMax =
    ev?.budget_max ??
    (d.budget_max ? Number(d.budget_max) : null);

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
        budget_max: [
          "Maximum budget must be greater than minimum budget.",
        ],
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
    targeting === "public_open" ||
    targeting === "selected_open";

  const orderingMethod =
    targeting === "direct_vendor"
      ? "direct_custom"
      : "public_bidding";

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
      dietary_requirements:
        d.dietary_requirements || null,
      additional_instructions:
        d.additional_instructions || null,
      status: "open",
      ordering_method: orderingMethod,
      is_public: isPublic,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return {
      error: {
        _form: [
          "Could not submit your request. Please try again.",
        ],
      },
    };
  }

  const uploadedPaths: string[] = [];

  if (photos.length > 0) {
    for (const photo of photos) {
      const extension =
        photo.type === "image/jpeg"
          ? "jpg"
          : photo.type === "image/png"
            ? "png"
            : "webp";

      const path = `${user.id}/${inserted.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("quotation-attachments")
        .upload(path, photo, {
          contentType: photo.type,
          upsert: false,
        });

      if (uploadError) {
        if (uploadedPaths.length > 0) {
          await supabase.storage
            .from("quotation-attachments")
            .remove(uploadedPaths);
        }

        await supabase
          .from("quotation_requests")
          .delete()
          .eq("id", inserted.id)
          .eq("customer_id", user.id);

        return {
          error: {
            _form: [
              "One or more photos could not be uploaded. Please try again.",
            ],
          },
        };
      }

      uploadedPaths.push(path);
    }

    const { error: attachmentError } = await supabase
      .from("quotation_requests")
      .update({
        attachment_path: JSON.stringify(uploadedPaths),
      })
      .eq("id", inserted.id)
      .eq("customer_id", user.id);

    if (attachmentError) {
      await supabase.storage
        .from("quotation-attachments")
        .remove(uploadedPaths);

      await supabase
        .from("quotation_requests")
        .delete()
        .eq("id", inserted.id)
        .eq("customer_id", user.id);

      return {
        error: {
          _form: [
            "Photos were uploaded but could not be attached to the request. Please try again.",
          ],
        },
      };
    }
  }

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
      await supabase.storage
        .from("quotation-attachments")
        .remove(uploadedPaths);

      await supabase
        .from("quotation_requests")
        .delete()
        .eq("id", inserted.id)
        .eq("customer_id", user.id);

      return {
        error: {
          _form: [
            "Could not invite the selected caterers. Please try again.",
          ],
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
  revalidatePath("/vendor/rfqs");

  if (eventId) {
    revalidatePath(`/events/${eventId}`);
  }

  redirect(`/dashboard/requests/${inserted.id}?created=1`);
}