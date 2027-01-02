import { BackLink } from "@/components/app/back-link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createEventAction } from "@/lib/actions/events";

export const dynamic = "force-dynamic";

export default async function NewEventPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/events/new");

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/dashboard/events" label="Back to My Events" className="text-emerald-700" />
      <h1 className="mt-1 text-xl font-semibold tracking-tight text-forest-deep sm:text-2xl">Create Event</h1>
      <p className="mt-1 text-sm text-muted">Add your event details once. Your event stays private until you decide to request offers from caterers.</p>

      {sp.error && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {String(sp.error) === "missing" ? "Fill in event name, date, location and guest count." : decodeURIComponent(String(sp.error))}
        </div>
      )}

      <form action={createEventAction} className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
        <div>
          <label className="text-sm font-medium">Event name *</label>
          <input name="event_name" required placeholder="e.g. Corporate Annual Dinner 2026" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>

        <input type="hidden" name="visibility" value="private" />

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Event type</label>
            <select name="event_type" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
              <option value="Wedding">Wedding</option>
              <option value="Corporate Event">Corporate Event</option>
              <option value="Office Lunch">Office Lunch</option>
              <option value="Birthday / Party">Birthday / Party</option>
              <option value="Conference">Conference</option>
              <option value="Home Event">Home Event</option>
              <option value="Iftar / Ramadan">Iftar / Ramadan</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Event date *</label>
            <input name="event_date" type="date" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium">Event time</label>
            <input name="event_time" placeholder="e.g. 7:00 PM" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium">Guest count</label>
            <input name="guest_count" type="number" min={1} required defaultValue={100} placeholder="e.g. 200" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Event location *</label>
          <input name="event_location" required placeholder="Venue / Area, City" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium">Delivery / pickup location (optional)</label>
          <input name="delivery_location" placeholder="if different from event location" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Budget min (BDT, optional)</label>
            <input name="budget_min" type="number" placeholder="e.g. 50000" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium">Budget max (BDT, optional)</label>
            <input name="budget_max" type="number" placeholder="e.g. 200000" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Special instructions</label>
          <textarea name="special_instructions" rows={3} placeholder="Any special requirements..." className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
        </div>

        <div className="mobile-sticky-form-action">
          <button type="submit" className="min-h-11 w-full rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white sm:w-auto">Create Event</button>
        </div>
      </form>
    </div>
  );
}