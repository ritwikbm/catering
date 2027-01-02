import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MyEventsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/events");

  const { data: events } = await supabase
    .from("events")
    .select("id, event_name, event_type, event_date, guest_count, event_location, budget_max, created_at")
    .eq("customer_id", user.id)
    .order("event_date", { ascending: true });

  const list = events ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-4 sm:py-10">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-forest-deep sm:text-2xl">My Events</h1>
          <p className="mt-1 text-sm text-muted">
            Manage multi-vendor catering procurement and coordination for each event.
          </p>
        </div>
        <Link
          href="/events/new"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white hover:bg-forest-deep sm:w-auto"
        >
          + Create Event
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-5 text-center shadow-card sm:mt-8 sm:p-8">
          <p className="text-sm text-muted">You have not created any events yet.</p>
          <Link
            href="/events/new"
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white hover:bg-forest-deep sm:w-auto"
          >
            Create Your First Event
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:mt-8 sm:gap-4 md:grid-cols-2">
          {list.map((ev) => (
            <div key={ev.id} className="min-w-0 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="min-w-0 break-words text-base font-semibold text-forest-deep sm:text-lg">{ev.event_name}</h2>
                <span className="text-xs text-muted">{ev.event_date}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {ev.event_type} • {ev.guest_count} guests • {ev.event_location}
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:flex">
                <Link
                  href={`/events/${ev.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-forest px-3 py-2.5 text-center text-xs font-semibold text-white hover:bg-forest-deep"
                >
                  Coordination Dashboard
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}