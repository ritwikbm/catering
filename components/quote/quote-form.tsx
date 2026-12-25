"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  createQuotationRequestAction,
  type ActionResult,
} from "@/lib/actions/quote";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type VendorOption = {
  id: string;
  business_name: string;
  city: string;
  district: string;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? "Submitting..." : "Submit Quotation Request"}
    </Button>
  );
}

export function QuoteForm({
  vendors,
  preselectedVendorId,
  preselectedPackageId,
}: {
  vendors: VendorOption[];
  preselectedVendorId?: string;
  preselectedPackageId?: string;
}) {
  const [state, formAction] = useFormState<ActionResult, FormData>(
    createQuotationRequestAction,
    null
  );
  const errors = state && "error" in state ? state.error : {};

  const [targeting, setTargeting] = useState<string>(
    preselectedVendorId ? "direct_vendor" : "public_open"
  );

  const showVendorRequirement =
    targeting === "direct_vendor" ||
    targeting === "selected_only" ||
    targeting === "selected_open";

  return (
    <form
      action={formAction}
      className="mt-8 space-y-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card"
    >
      {preselectedPackageId && (
        <input
          type="hidden"
          name="additional_instructions"
          value={`Interested in package ID: ${preselectedPackageId}`}
        />
      )}

      {errors._form && (
        <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">
          {errors._form[0]}
        </p>
      )}

      {/* রিকোয়েস্টের শিরোনাম (ঐচ্ছিক) */}
      <div>
        <label className="text-sm font-medium">
          Request title (optional)
        </label>
        <Input
          name="title"
          placeholder="e.g. Biryani, Borhani & Dessert for 300 guests"
        />
      </div>

      {/* টার্গেটিং মোড */}
      <div>
        <label className="text-sm font-medium">
          Who should receive this request? *
        </label>
        <select
          name="targeting"
          value={targeting}
          onChange={(e) => setTargeting(e.target.value)}
          className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
        >
          <option value="public_open">
            Public — Open to all eligible verified vendors (no vendor selection needed)
          </option>
          <option value="selected_only">
            Selected vendors only — Only chosen vendors can bid
          </option>
          <option value="selected_open">
            Selected vendors + open marketplace — Invited vendors and others can bid
          </option>
          <option value="direct_vendor">
            Direct custom request — Send to one specific vendor
          </option>
        </select>
        {errors.targeting && (
          <p className="mt-1 text-xs text-terracotta">
            {errors.targeting[0]}
          </p>
        )}
      </div>

      {/* ভেন্ডর সিলেকশন */}
      <div>
        <label className="text-sm font-medium">
          {targeting === "public_open"
            ? "Select caterer(s) (optional for public open)"
            : targeting === "direct_vendor"
            ? "Select one specific caterer *"
            : "Select caterer(s) *"}
        </label>

        {targeting === "public_open" && (
          <p className="mt-1 text-xs text-muted">
            Leave unchecked to publish to all eligible verified vendors. You may
            optionally invite specific vendors as well.
          </p>
        )}

        {targeting === "direct_vendor" && (
          <p className="mt-1 text-xs text-muted">
            Select exactly one vendor for a direct custom request.
          </p>
        )}

        <div className="mt-2 grid gap-2 sm:grid-cols-2">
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
                  preselectedVendorId
                    ? v.id === preselectedVendorId
                    : false
                }
                className="mt-1"
              />
              <span>
                <span className="font-medium">{v.business_name}</span>
                <span className="block text-xs text-muted">
                  {v.city}, {v.district}
                </span>
              </span>
            </label>
          ))}
        </div>

        {errors.vendor_ids && (
          <p className="mt-1 text-xs text-terracotta">
            {errors.vendor_ids[0]}
          </p>
        )}
      </div>

      {/* ইভেন্টের ধরন — dropdown + custom option */}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Event type *</label>
          <select
            name="event_type"
            required
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
          >
            <option value="">Select event type</option>
            <option value="Wedding">Wedding</option>
            <option value="Corporate Event">Corporate Event</option>
            <option value="Office Lunch">Office Lunch</option>
            <option value="Birthday / Party">Birthday / Party</option>
            <option value="Conference">Conference</option>
            <option value="Home Event">Home Event</option>
            <option value="Iftar / Ramadan">Iftar / Ramadan</option>
            <option value="Other">Other</option>
          </select>
          {errors.event_type && (
            <p className="mt-1 text-xs text-terracotta">
              {errors.event_type[0]}
            </p>
          )}
        </div>

        <div>
          <label className="text-sm font-medium">
            Custom event type (if “Other”)
          </label>
          <Input
            name="event_type_custom"
            placeholder="e.g. Mehfil, Akika, Product Launch"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Event date *</label>
          <Input name="event_date" type="date" required />
          {errors.event_date && (
            <p className="mt-1 text-xs text-terracotta">
              {errors.event_date[0]}
            </p>
          )}
        </div>

        <div>
          <label className="text-sm font-medium">Event time</label>
          <Input name="event_time" placeholder="e.g. 1:00 PM" />
        </div>

        <div>
          <label className="text-sm font-medium">Number of guests *</label>
          <Input name="guest_count" type="number" min={1} required />
          {errors.guest_count && (
            <p className="mt-1 text-xs text-terracotta">
              {errors.guest_count[0]}
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="text-sm font-medium">Event location *</label>
        <Input
          name="event_location"
          placeholder="House / Office / Venue, Area, Dhaka"
          required
        />
        {errors.event_location && (
          <p className="mt-1 text-xs text-terracotta">
            {errors.event_location[0]}
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Budget min (BDT)</label>
          <Input name="budget_min" type="number" placeholder="e.g. 20000" />
        </div>
        <div>
          <label className="text-sm font-medium">Budget max (BDT)</label>
          <Input name="budget_max" type="number" placeholder="e.g. 80000" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Cuisine preferences</label>
          <Input
            name="cuisine_preferences"
            placeholder="Bengali, Mughlai, BBQ (comma separated)"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Service type</label>
          <select
            name="service_type"
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
          >
            <option value="">Select service type</option>
            <option value="Delivery">Delivery</option>
            <option value="Full Service">Full Service</option>
            <option value="Buffet Setup">Buffet Setup</option>
            <option value="Live Counter">Live Counter</option>
          </select>
        </div>
      </div>

      <div>
        <label className="text-sm font-medium">Dietary requirements</label>
        <Input
          name="dietary_requirements"
          placeholder="Halal, vegetarian options, allergies..."
        />
      </div>

      <div>
        <label className="text-sm font-medium">
          Additional instructions / requested menu items
        </label>
        <textarea
          name="additional_instructions"
          rows={4}
          className="mt-1 w-full rounded-xl border border-charcoal/15 bg-white p-3 text-sm"
          placeholder="Example: Kacchi Biryani 100 servings, Jorda 100 servings, Polao 50 servings, Special Dessert 100 servings..."
        />
      </div>

      <SubmitButton />
    </form>
  );
}