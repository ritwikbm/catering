import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function AdminEventDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: eventRaw } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  const ev = eventRaw as any;
  if (!ev) notFound();

  const [{ data: ordersRaw }, { data: requestsRaw }] = await Promise.all([
    supabase.from("orders").select("*, vendors(business_name, slug)").eq("event_id", id).order("created_at", { ascending: true }),
    supabase.from("quotation_requests").select("*").eq("event_id", id).order("created_at", { ascending: false }),
  ]);

  const orders: any[] = (ordersRaw ?? []) as any[];
  const requests: any[] = (requestsRaw ?? []) as any[];

  const total = orders.reduce((s, o) => s + Number(o?.grand_total || 0), 0);
  const confirmed = orders.filter((o) => ["confirmed", "preparing", "ready_for_dispatch", "out_for_delivery", "delivered", "completed"].includes(String(o.status || ""))).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <BackLink href="/admin/events.ts" label="Back to All Events" className="text-emerald-700" />

      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">{ev.event_name}</h1>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{ev.event_date} {ev.event_time || ""}</span>
        <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{ev.guest_count} guests</span>
        <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{ev.event_location}</span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <p className="text-xs text-muted">Vendors involved</p>
          <p className="mt-1 text-2xl font-bold text-forest-deep">{orders.length}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <p className="text-xs text-muted">Confirmed</p>
          <p className="mt-1 text-2xl font-bold text-forest-deep">{confirmed}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <p className="text-xs text-muted">Total cost</p>
          <p className="mt-1 text-2xl font-bold text-forest-deep">{formatBDT(total)}</p>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Vendor Suborders ({orders.length})</h2>
        {orders.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card sm:p-6">
            No vendor orders under this event yet.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-3.5 text-sm shadow-card sm:p-4">
                <div>
                  <p className="font-medium text-forest-deep">{o.vendors?.business_name || "Vendor"}</p>
                  <p className="text-xs text-muted">#{o.order_number} • {formatBDT(Number(o.grand_total || 0))} • {customerStatusLabel(o.status)}</p>
                </div>
                <Link href={`/orders/${o.id}`} className="text-xs font-medium text-emerald-700 underline">Open Order</Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Related Requests ({requests.length})</h2>
        {requests.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            No quotation requests linked to this event.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card text-sm">
                <div>
                  <p className="font-medium text-forest-deep">{r.title || "Catering Request"}</p>
                  <p className="text-xs text-muted">{r.event_date || ""} • {customerStatusLabel(r.status)} • {r.is_public ? "Public" : "Targeted"}</p>
                </div>
                <Link href={`/admin/quotations.ts/${r.id}`} className="text-xs font-medium text-emerald-700 underline">Open Request</Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}