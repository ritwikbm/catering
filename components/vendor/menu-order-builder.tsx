"use client";

import { useFormState, useFormStatus } from "react-dom";
import {
  createMenuOrderAction,
  type OrderActionResult,
} from "@/lib/actions/order";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/utils";

type MenuItem = {
  id: string;
  name: string;
  description?: string | null;
  price: number | string;
  serving_size?: string | null;
  min_quantity?: number | null;
  categories?: { name?: string } | null;
};

function SubmitOrderButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? "Placing Order..." : "Place Direct Order"}
    </Button>
  );
}

export function MenuOrderBuilder({
  vendorId,
  menuItems,
}: {
  vendorId: string;
  menuItems: MenuItem[];
}) {
  const [state, formAction] = useFormState<OrderActionResult, FormData>(
    createMenuOrderAction,
    null
  );
  const errors = state && "error" in state ? state.error : {};

  return (
    <form
      action={formAction}
      className="mt-6 space-y-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card"
    >
      <input type="hidden" name="vendor_id" value={vendorId} />

      {errors._form && (
        <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">
          {errors._form[0]}
        </p>
      )}

      <div>
        <h3 className="text-lg font-semibold text-forest-deep">
          Order from Menu
        </h3>
        <p className="mt-1 text-xs text-muted">
          Tick the items and enter quantity. Minimum quantity per item applies.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {menuItems.map((item) => {
          const minQty = Number(item.min_quantity || 1);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-charcoal/10 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name={`select_${item.id}`}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium text-forest-deep">
                      {item.name}
                    </span>
                    {item.description && (
                      <span className="block text-xs text-muted">
                        {item.description}
                      </span>
                    )}
                    {item.serving_size && (
                      <span className="block text-[11px] text-muted">
                        Serving: {item.serving_size}
                      </span>
                    )}
                  </span>
                </label>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-forest">
                    {formatBDT(Number(item.price))}
                  </p>
                  <p className="text-[11px] text-muted">min {minQty}</p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <label className="text-xs text-muted">Qty</label>
                <Input
                  name={`qty_${item.id}`}
                  type="number"
                  min={minQty}
                  defaultValue={minQty}
                  className="h-9 w-28"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-charcoal/10 pt-5">
        <h4 className="text-sm font-semibold text-forest-deep">
          Event & Delivery Details
        </h4>

        <div className="mt-3 grid gap-4 md:grid-cols-2">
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
            <label className="text-sm font-medium">Guest count *</label>
            <Input name="guest_count" type="number" min={1} required />
            {errors.guest_count && (
              <p className="mt-1 text-xs text-terracotta">
                {errors.guest_count[0]}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium">Delivery address *</label>
          <Input
            name="delivery_address"
            placeholder="House / Office / Venue, Area, City"
            required
          />
          {errors.delivery_address && (
            <p className="mt-1 text-xs text-terracotta">
              {errors.delivery_address[0]}
            </p>
          )}
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium">Special instructions</label>
          <textarea
            name="special_instructions"
            rows={3}
            className="mt-1 w-full rounded-xl border border-charcoal/15 bg-white p-3 text-sm"
            placeholder="Any special requirements..."
          />
        </div>
      </div>

      <SubmitOrderButton />
    </form>
  );
}