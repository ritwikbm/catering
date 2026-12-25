import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MyEventsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/events");

  const { data: events } = await supabase
    .from("events")
    .select("id, event_name, event_type, event_date, guest_count, event_location, budget_max, created_at")
    .eq("customer_id", user.id)
    .order("event_date", { ascending: true });

  const list = events ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">My Events</h1>
          <p className="mt-1 text-sm text-muted">
            Manage multi-vendor catering procurement and coordination for each event.
          </p>
        </div>
        <Link
          href="/events/new"
          className="rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-forest-deep"
        >
          + Create Event
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-charcoal/10 bg-white p-8 text-center shadow-card">
          <p className="text-sm text-muted">You have not created any events yet.</p>
          <Link
            href="/events/new"
            className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-forest-deep"
          >
            Create Your First Event
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {list.map((ev) => (
            <div key={ev.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-forest-deep">{ev.event_name}</h2>
                <span className="text-xs text-muted">{ev.event_date}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {ev.event_type} • {ev.guest_count} guests • {ev.event_location}
              </p>
              <div className="mt-4 flex gap-2">
                <Link
                  href={`/events/${ev.id}`}
                  className="flex-1 rounded-xl bg-forest px-3 py-2 text-center text-xs font-medium text-white hover:bg-forest-deep"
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