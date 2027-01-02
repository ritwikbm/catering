import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: eventsRaw }, { data: ordersRaw }] = await Promise.all([
    supabase.from("events").select("*").order("event_date", { ascending: true }).limit(100),
    supabase.from("orders").select("id, event_id, vendor_id, status, grand_total"),
  ]);

  const events: any[] = (eventsRaw ?? []) as any[];
  const orders: any[] = (ordersRaw ?? []) as any[];

  const ordersByEvent = new Map<string, any[]>();
  orders.forEach((o) => {
    if (!o?.event_id) return;
    const arr = ordersByEvent.get(String(o.event_id)) ?? [];
    arr.push(o);
    ordersByEvent.set(String(o.event_id), arr);
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Multi-Vendor Events</h1>

      <div className="mt-6 space-y-4">
        {events.map((ev) => {
          const suborders = ordersByEvent.get(String(ev.id)) ?? [];
          const total = suborders.reduce((s, o) => s + Number(o?.grand_total || 0), 0);
          return (
            <div key={ev.id} className="min-w-0 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h2 className="font-semibold text-forest-deep">{ev.event_name}</h2>
                  <p className="text-xs text-muted">
                    {ev.event_type} • {ev.event_date} • {ev.guest_count} guests • {ev.event_location}
                  </p>
                  <p className="mt-1 text-xs">
                    Vendors involved: <strong>{suborders.length}</strong> • Total:{" "}
                    <strong>{formatBDT(total)}</strong>
                  </p>
                </div>
                <Link href={`/admin/events.ts/${ev.id}`} className="text-xs font-medium text-emerald-700 underline">
                  Open Event
                </Link>
              </div>
            </div>
          );
        })}
        {events.length === 0 && <p className="text-sm text-muted">No customer events yet.</p>}
      </div>
    </div>
  );
}