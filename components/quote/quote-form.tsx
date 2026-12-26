"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  createQuotationRequestAction,
  type ActionResult,
} from "@/lib/actions/quote";
import { Button } from "@/components/ui/button";

type VendorOption = {
  id: string;
  business_name: string;
  city?: string | null;
  district?: string | null;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? "Sending..." : "Send Request"}
    </Button>
  );
}

export function QuoteForm({
  vendors,
  preselectedVendorId,
  preselectedPackageId,
  defaultMode,
}: {
  vendors: VendorOption[];
  preselectedVendorId?: string;
  preselectedPackageId?: string;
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

  return (
    <form
      action={formAction}
      className="mt-6 space-y-6 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card md:p-6"
    >
      {preselectedPackageId && (
        <input
          type="hidden"
          name="additional_instructions"
          value={`Interested in package ID: ${preselectedPackageId}`}
        />
      )}

      {errors._form && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errors._form[0]}
        </div>
      )}

      {/* STEP 1: How do you want to get offers? */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Step 1 — How should caterers see your request?
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label
            className={`cursor-pointer rounded-2xl border p-4 text-sm transition ${
              targeting === "direct_vendor"
                ? "border-forest bg-forest-soft"
                : "border-charcoal/15 bg-white"
            }`}
          >
            <input
              type="radio"
              name="targeting"
              value="direct_vendor"
              checked={targeting === "direct_vendor"}
              onChange={() => setTargeting("direct_vendor")}
              className="sr-only"
            />
            <p className="font-semibold text-forest-deep">
              Ask one specific caterer
            </p>
            <p className="mt-1 text-xs text-muted">
              Send your custom menu directly to one chosen caterer.
            </p>
          </label>

          <label
            className={`cursor-pointer rounded-2xl border p-4 text-sm transition ${
              targeting !== "direct_vendor"
                ? "border-forest bg-forest-soft"
                : "border-charcoal/15 bg-white"
            }`}
          >
            <input
              type="radio"
              name="targeting"
              value="public_open"
              checked={targeting === "public_open"}
              onChange={() => setTargeting("public_open")}
              className="sr-only"
            />
            <p className="font-semibold text-forest-deep">
              Get offers from multiple caterers
            </p>
            <p className="mt-1 text-xs text-muted">
              Publish your event and receive offers from eligible verified caterers.
            </p>
          </label>
        </div>

        {targeting !== "direct_vendor" && (
          <div className="pt-2">
            <label className="text-xs font-medium text-muted">
              Who can send offers?
            </label>
            <select
              name="targeting_extra"
              onChange={(e) => {
                const v = e.target.value;
                if (v) setTargeting(v);
              }}
              value={
                targeting === "public_open" ||
                targeting === "selected_only" ||
                targeting === "selected_open"
                  ? targeting
                  : "public_open"
              }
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

      {/* STEP 2: Event details */}
      <div className="space-y-4 border-t border-charcoal/10 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Step 2 — Tell us about your event
        </p>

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
            <p className="mt-1 text-xs text-red-600">{errors.event_type[0]}</p>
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
            {errors.event_date && (
              <p className="mt-1 text-xs text-red-600">
                {errors.event_date[0]}
              </p>
            )}
          </div>
          <div>
            <label className="text-sm font-medium">Approximate time</label>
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
            {errors.guest_count && (
              <p className="mt-1 text-xs text-red-600">
                {errors.guest_count[0]}
              </p>
            )}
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
            {errors.event_location && (
              <p className="mt-1 text-xs text-red-600">
                {errors.event_location[0]}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* STEP 3: Caterers selection when needed */}
      {(targeting === "direct_vendor" ||
        targeting === "selected_only" ||
        targeting === "selected_open") && (
        <div className="space-y-2 border-t border-charcoal/10 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {targeting === "direct_vendor"
              ? "Choose the caterer"
              : "Choose caterers to invite"}
          </p>

          <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
            {vendors.map((v) => (
              <label
                key={v.id}
                className="flex cursor-pointer items-start gap-2 rounded-xl border border-charcoal/15 p-3 text-sm"
              >
                <input
                  type="checkbox"
                  name="vendor_ids"
                  value={v.id}
                  defaultChecked={
                    preselectedVendorId ? v.id === preselectedVendorId : false
                  }
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">{v.business_name}</span>
                  <span className="block text-xs text-muted">
                    {v.city || ""}
                    {v.district ? `, ${v.district}` : ""}
                  </span>
                </span>
              </label>
            ))}
          </div>

          {errors.vendor_ids && (
            <p className="mt-1 text-xs text-red-600">
              {errors.vendor_ids[0]}
            </p>
          )}
        </div>
      )}

      {/* STEP 4: Food & budget */}
      <div className="space-y-4 border-t border-charcoal/10 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Step 3 — What food do you want? (optional details)
        </p>

        <div>
          <label className="text-sm font-medium">
            Describe the food you need
          </label>
          <textarea
            name="additional_instructions"
            rows={4}
            placeholder="Example: Kacchi Biryani 100 plates, Jorda 100 plates, Polao 50 plates, Salad, Drinks..."
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">
              Minimum budget (BDT) — optional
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
              Maximum budget (BDT) — optional
            </label>
            <input
              name="budget_max"
              type="number"
              placeholder="e.g. 80000"
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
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
      </div>

      <div className="flex flex-col gap-3 border-t border-charcoal/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          Submitting this sends a request — it does not charge you or confirm a booking yet.
        </p>
        <SubmitButton />
      </div>
    </form>
  );
}