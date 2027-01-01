
"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";
import {
  createQuotationRequestAction,
  type ActionResult,
} from "@/lib/actions/quote";
import { Button } from "@/components/ui/button";
import { ReferencePhotoPicker } from "@/components/quote/reference-photo-picker";

type VendorOption = {
  id: string;
  business_name: string;
  slug?: string | null;
  city?: string | null;
  district?: string | null;
};

type EventOption = {
  id: string;
  event_name: string;
  event_date: string;
  event_code?: string | null;
};

function SubmitBtn() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className="w-full sm:w-auto"
    >
      {pending ? "Sending..." : "Send Request"}
    </Button>
  );
}

export function QuoteForm({
  vendors,
  events,
  preselectedVendorId,
  preselectedPackageId,
  preselectedEventId,
  defaultMode,
}: {
  vendors: VendorOption[];
  events: EventOption[];
  preselectedVendorId?: string;
  preselectedPackageId?: string;
  preselectedEventId?: string;
  defaultMode?: "direct_vendor" | "public_open";
}) {
  const [state, formAction] = useFormState<ActionResult, FormData>(
    createQuotationRequestAction,
    null
  );

  const errors = state && "error" in state ? state.error : {};

  const initialTargeting =
    defaultMode || (preselectedVendorId ? "direct_vendor" : "public_open");

  const [targeting, setTargeting] = useState<string>(initialTargeting);
  const [eventType, setEventType] = useState<string>("Wedding");
  const [eventId, setEventId] = useState<string>(
    preselectedEventId || ""
  );

  const isDirect = targeting === "direct_vendor";
  const hasEvent = Boolean(eventId);

  return (
    <form
      action={formAction}
      encType="multipart/form-data"
      className="mt-6 space-y-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5 md:p-6"
    >
      <input type="hidden" name="targeting" value={targeting} />
      <input type="hidden" name="event_id" value={eventId} />

      {errors._form && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors._form[0]}
        </div>
      )}

      {/* STEP 1: Targeting */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Step 1 — How should caterers see your request?
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTargeting("direct_vendor")}
            className={`min-h-24 rounded-2xl border p-4 text-left text-sm transition ${
              isDirect
                ? "border-forest bg-forest-soft"
                : "border-charcoal/15 bg-white"
            }`}
          >
            <p className="font-semibold text-forest-deep">
              Ask one specific caterer
            </p>
            <p className="mt-1 text-xs text-muted">
              Send your custom menu directly to one chosen caterer.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTargeting("public_open")}
            className={`rounded-2xl border p-4 text-left text-sm transition ${
              !isDirect
                ? "border-forest bg-forest-soft"
                : "border-charcoal/15 bg-white"
            }`}
          >
            <p className="font-semibold text-forest-deep">
              Get offers from multiple caterers
            </p>
            <p className="mt-1 text-xs text-muted">
              Publish a request and receive offers from eligible verified
              caterers.
            </p>
          </button>
        </div>

        {!isDirect && (
          <div className="pt-2">
            <label className="text-xs font-medium text-muted">
              Who can send offers?
            </label>

            <select
              value={targeting}
              onChange={(e) => setTargeting(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
            >
              <option value="public_open">
                Open to all verified caterers (recommended)
              </option>
              <option value="selected_open">
                Invite specific caterers + allow other caterers
              </option>
              <option value="selected_only">
                Only the caterers I select below
              </option>
            </select>
          </div>
        )}
      </div>

      {/* STEP 2: Existing Event or standalone request */}
      <div className="space-y-4 border-t border-charcoal/10 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Step 2 — Event context
        </p>

        {events.length > 0 && (
          <div>
            <label className="text-sm font-medium">
              Attach to an existing event (optional)
            </label>

            <p className="mt-0.5 text-xs text-muted">
              Select an existing Event to automatically attach its details.
              Leave it empty for a standalone request.
            </p>

            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
            >
              <option value="">Standalone request (no event)</option>

              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.event_name} — {ev.event_date}
                  {ev.event_code ? ` (${ev.event_code})` : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        {!hasEvent && (
          <>
            <div>
              <label className="text-sm font-medium">
                What kind of event is it? *
              </label>

              <select
                name="event_type"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                required
                className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
              >
                <option value="Wedding">Wedding</option>
                <option value="Corporate Event">Corporate Event</option>
                <option value="Office Lunch">Office Lunch</option>
                <option value="Birthday / Party">Birthday / Party</option>
                <option value="Conference">Conference</option>
                <option value="Home Event">Home Event</option>
                <option value="Iftar / Ramadan">Iftar / Ramadan</option>
                <option value="Other">Other (write below)</option>
              </select>

              {errors.event_type && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.event_type[0]}
                </p>
              )}
            </div>

            {eventType === "Other" && (
              <div>
                <label className="text-sm font-medium">
                  Write your event type
                </label>

                <input
                  name="event_type_custom"
                  placeholder="e.g. Mehfil, Akika, Product Launch"
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Event date *</label>
                <input
                  name="event_date"
                  type="date"
                  required
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium">
                  Approximate time
                </label>
                <input
                  name="event_time"
                  placeholder="e.g. 7:00 PM"
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">
                  How many guests? *
                </label>
                <input
                  name="guest_count"
                  type="number"
                  min={1}
                  required
                  placeholder="e.g. 100"
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium">
                  Where is the event? *
                </label>
                <input
                  name="event_location"
                  required
                  placeholder="House / Office / Venue, Area, City"
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">
                  Budget min (BDT) — optional
                </label>
                <input
                  name="budget_min"
                  type="number"
                  placeholder="e.g. 30000"
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium">
                  Budget max (BDT) — optional
                </label>
                <input
                  name="budget_max"
                  type="number"
                  placeholder="e.g. 80000"
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
                />
              </div>
            </div>
          </>
        )}

        {hasEvent && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Event details will be attached from the selected event. You do not
            need to enter them again.
          </div>
        )}
      </div>

      {/* Vendor selection */}
      {(isDirect ||
        targeting === "selected_only" ||
        targeting === "selected_open") && (
        <div className="space-y-2 border-t border-charcoal/10 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {isDirect
              ? "Choose the caterer (select one)"
              : "Choose caterers to invite"}
          </p>

          <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
            {vendors.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-2 rounded-xl border border-charcoal/15 p-3 text-sm">
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                  <input
                    type={isDirect ? "radio" : "checkbox"}
                    name="vendor_ids"
                    value={v.id}
                    defaultChecked={preselectedVendorId ? v.id === preselectedVendorId : false}
                    className="mt-1"
                  />
                  <span className="min-w-0">
                    <span className="block font-medium">{v.business_name}</span>
                    <span className="block text-xs text-muted">{v.city || ""}{v.district ? `, ${v.district}` : ""}</span>
                  </span>
                </label>
                {v.slug && <Link href={`/caterers/${v.slug}`} target="_blank" className="shrink-0 text-xs font-medium text-emerald-700 underline">View profile</Link>}
              </div>
            ))}
          </div>

          {errors.vendor_ids && (
            <p className="mt-1 text-xs text-red-600">
              {errors.vendor_ids[0]}
            </p>
          )}
        </div>
      )}

      {!isDirect && targeting === "public_open" && (
        <section className="space-y-3 border-t border-charcoal/10 pt-5">
          <div>
            <p className="text-sm font-semibold text-forest-deep">Verified caterers who can respond</p>
            <p className="mt-1 text-xs text-muted">Your request will be available to all {vendors.length} verified caterer(s). You do not need to invite them one by one.</p>
          </div>
          {vendors.length === 0 ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">No verified caterers are currently available. You can browse the directory or try again later.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {vendors.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-2 rounded-xl border border-charcoal/10 px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-forest-deep">{v.business_name}</span>
                    <span className="block truncate text-xs text-muted">{v.city || ""}{v.district ? `, ${v.district}` : ""}</span>
                  </span>
                  {v.slug && <Link href={`/caterers/${v.slug}`} target="_blank" className="shrink-0 text-xs font-medium text-emerald-700 underline">Profile</Link>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STEP 3: Food details */}
      <div className="space-y-4 border-t border-charcoal/10 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Step 3 — What food do you need?
        </p>

        <div>
          <label className="text-sm font-medium">
            Describe the food you need
          </label>

          <textarea
            name="additional_instructions"
            rows={4}
            defaultValue={
              preselectedPackageId
                ? `Interested in package ID: ${preselectedPackageId}`
                : ""
            }
            placeholder="Example: Chicken Biryani 100 plates, Jorda 100 plates, Polao 50 plates, Salad, Drinks..."
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium">
            Any dietary needs or special notes?
          </label>

          <input
            name="dietary_requirements"
            placeholder="e.g. Halal, less spicy, vegetarian options"
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        {/* Reference photo upload */}
        <div className="border-t border-charcoal/10 pt-5">
          <ReferencePhotoPicker />
        </div>
      </div>

      <div className="mobile-sticky-form-action flex flex-col gap-3 border-t border-charcoal/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          Submitting sends a request — not a booking or charge.
        </p>

        <SubmitBtn />
      </div>
    </form>
  );
}
