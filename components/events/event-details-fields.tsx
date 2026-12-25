"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PREDEFINED_EVENT_TYPES } from "@/lib/event-utils";

export type EventDefaults = {
  event_name?: string;
  event_type?: string;
  custom_event_type?: string;
  event_date?: string;
  event_time?: string;
  guest_count?: string | number;
  event_location?: string;
  delivery_location?: string;
  serving_time?: string;
  budget_min?: string | number;
  budget_max?: string | number;
  special_instructions?: string;
};

export function EventDetailsFields({
  defaults = {},
  hideGuestCount = false,
}: {
  defaults?: EventDefaults;
  hideGuestCount?: boolean;
}) {
  const initialType = defaults.event_type && PREDEFINED_EVENT_TYPES.includes(defaults.event_type)
    ? defaults.event_type
    : defaults.event_type
    ? "Other"
    : "Wedding";

  const [eventType, setEventType] = useState<string>(initialType);
  const [customType, setCustomType] = useState<string>(
    initialType === "Other" ? defaults.custom_event_type ?? "" : ""
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Event Name *</label>
          <Input
            name="event_name"
            required
            defaultValue={defaults.event_name ?? ""}
            placeholder="e.g. Rahman Wedding Reception"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Event Date *</label>
          <Input
            name="event_date"
            type="date"
            required
            defaultValue={defaults.event_date ?? ""}
          />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium">Event Type *</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PREDEFINED_EVENT_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setEventType(t)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                eventType === t
                  ? "border-forest bg-forest text-white"
                  : "border-charcoal/15 bg-white text-charcoal hover:border-forest/40"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input type="hidden" name="event_type" value={eventType} />
        <input type="hidden" name="custom_event_type" value={eventType === "Other" ? customType : ""} />
        {eventType === "Other" && (
          <div className="mt-3">
            <Input
              value={customType}
              onChange={(e) => setCustomType(e.target.value)}
              placeholder="Describe your custom event type (e.g. Aqiqah, Mehendi Night)"
              required
            />
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="text-sm font-medium">Event Time</label>
          <Input name="event_time" defaultValue={defaults.event_time ?? ""} placeholder="e.g. 7:00 PM" />
        </div>
        {!hideGuestCount && (
          <div>
            <label className="text-sm font-medium">Guest Count *</label>
            <Input
              name="guest_count"
              type="number"
              min={1}
              required
              defaultValue={defaults.guest_count ?? 100}
            />
          </div>
        )}
        <div>
          <label className="text-sm font-medium">Food Serving Time</label>
          <Input name="serving_time" defaultValue={defaults.serving_time ?? ""} placeholder="e.g. 8:30 PM" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Event Location *</label>
          <Input
            name="event_location"
            required
            defaultValue={defaults.event_location ?? ""}
            placeholder="Venue / House / Area, Dhaka"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Delivery Location</label>
          <Input
            name="delivery_location"
            defaultValue={defaults.delivery_location ?? ""}
            placeholder="If different from event location"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Budget Min (BDT)</label>
          <Input name="budget_min" type="number" min={0} defaultValue={defaults.budget_min ?? ""} placeholder="Optional" />
        </div>
        <div>
          <label className="text-sm font-medium">Budget Max (BDT)</label>
          <Input name="budget_max" type="number" min={0} defaultValue={defaults.budget_max ?? ""} placeholder="Optional" />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium">Special Instructions</label>
        <Textarea
          name="special_instructions"
          defaultValue={defaults.special_instructions ?? ""}
          placeholder="Dietary requirements, setup instructions, or anything else..."
        />
      </div>
    </div>
  );
}
