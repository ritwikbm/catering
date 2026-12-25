import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: events }, { data: orders }] = await Promise.all([
    supabase.from("events").select("*").order("event_date", { ascending: true }).limit(100),
    supabase.from("orders").select("id, event_id, vendor_id, status, grand_total"),
  ]);

  const ordersByEvent = new Map<string, any[]>();
  (orders ?? []).forEach((o: any) => {
    if (!o.event_id) return;
    const arr = ordersByEvent.get(o.event_id) ?? [];
    arr.push(o);
    ordersByEvent.set(o.event_id, arr);
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Multi-Vendor Events</h1>

      <div className="mt-6 space-y-4">
        {(events ?? []).map((ev: any) => {
          const suborders = ordersByEvent.get(ev.id) ?? [];
          const total = suborders.reduce((s, o) => s + Number(o.grand_total || 0), 0);
          return (
            <div key={ev.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-forest-deep">{ev.event_name}</h2>
                  <p className="text-xs text-muted">
                    {ev.event_type} • {ev.event_date} • {ev.guest_count} guests • {ev.event_location}
                  </p>
                  <p className="mt-1 text-xs">
                    Vendors involved: <strong>{suborders.length}</strong> • Total procurement: <strong>{formatBDT(total)}</strong>
                  </p>
                </div>
                <Link href={`/events/${ev.id}`} className="text-xs text-emerald-700 underline">Open Event</Link>
              </div>
              {suborders.length > 0 && (
                <ul className="mt-3 divide-y divide-charcoal/10 text-xs">
                  {suborders.map((o: any) => (
                    <li key={o.id} className="flex items-center justify-between py-2">
                      <span>Vendor ID: {String(o.vendor_id).slice(0, 8)}... — {String(o.status).replace(/_/g, " ")}</span>
                      <Link href={`/orders/${o.id}`} className="text-emerald-700 underline">Order</Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        {(events ?? []).length === 0 && <p className="text-sm text-muted">No customer events yet.</p>}
      </div>
    </div>
  );
}