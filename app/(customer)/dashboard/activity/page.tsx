import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function ActivityPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const tab = String(sp?.tab || "all");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: reqRaw }, { data: ordersRaw }, { data: eventsRaw }] = await Promise.all([
    supabase.from("quotation_requests").select("id, title, event_type, event_date, guest_count, status").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("orders").select("id, order_number, status, grand_total, event_date, vendors(business_name)").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("events").select("id, event_name, event_date, guest_count, event_location").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50),
  ]);

  const requests: any[] = (reqRaw ?? []) as any[];
  const orders: any[] = (ordersRaw ?? []) as any[];
  const events: any[] = (eventsRaw ?? []) as any[];

  const tabs = [
    { key: "all", label: "All", count: requests.length + orders.length + events.length },
    { key: "requests", label: "Requests", count: requests.length },
    { key: "orders", label: "Orders", count: orders.length },
    { key: "events", label: "Events", count: events.length },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-4 sm:py-6">
      <h1 className="text-xl font-semibold text-forest-deep md:text-2xl">My Activity</h1>
      <p className="mt-1 text-xs text-muted">All your catering requests, orders and events.</p>

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-charcoal/10 pb-px">
        {tabs.map((t) => (
          <Link key={t.key} href={`/dashboard/activity?tab=${t.key}`}
            className={`-mb-px min-h-11 shrink-0 border-b-2 px-3 py-2 text-xs font-medium sm:text-sm ${tab === t.key ? "border-forest text-forest" : "border-transparent text-muted hover:text-forest"}`}>
            {t.label} <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">{t.count}</span>
          </Link>
        ))}
      </div>

      {(tab === "all" || tab === "requests") && requests.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase text-muted">Catering Requests</h2>
          <div className="mt-2 space-y-2">
            {requests.map((r) => (
              <Link key={r.id} prefetch={false} href={`/dashboard/requests/${r.id}`} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-charcoal/10 bg-white p-3.5 text-sm shadow-card hover:border-forest/40 sm:p-4">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-forest-deep">{r.title || `${r.event_type || "Catering"} request`}</p>
                  <p className="text-xs text-muted">{r.event_date || ""} • {r.guest_count || "—"} guests • {customerStatusLabel(r.status)}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {(tab === "all" || tab === "orders") && orders.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase text-muted">Orders</h2>
          <div className="mt-2 space-y-2">
            {orders.map((o) => (
              <Link key={o.id} prefetch={false} href={`/orders/${o.id}`} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-charcoal/10 bg-white p-3.5 text-sm shadow-card hover:border-forest/40 sm:p-4">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-forest-deep">#{o.order_number} — {o.vendors?.business_name || "Caterer"}</p>
                  <p className="text-xs text-muted">{o.event_date || ""} • {formatBDT(Number(o.grand_total || 0))} • {customerStatusLabel(o.status)}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {(tab === "all" || tab === "events") && events.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase text-muted">My Events</h2>
          <div className="mt-2 space-y-2">
            {events.map((ev) => (
              <Link key={ev.id} prefetch={false} href={`/events/${ev.id}`} className="flex items-center justify-between rounded-xl border border-charcoal/10 bg-white p-4 text-sm shadow-card hover:border-forest/40">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-forest-deep">{ev.event_name}</p>
                  <p className="text-xs text-muted">{ev.event_date} • {ev.guest_count} guests • {ev.event_location}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {tab === "all" && requests.length + orders.length + events.length === 0 && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-5 text-center text-sm text-muted shadow-card sm:p-8">
          <MessageSquare className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2">Nothing here yet. Start by browsing caterers or requesting a quote.</p>
        </div>
      )}
    </div>
  );
}