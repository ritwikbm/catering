import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/events/${id}`);

  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .single();

  if (!event) notFound();

  const { data: suborders } = await supabase
    .from("orders")
    .select("id, order_number, vendor_id, status, payment_status, grand_total, ordering_method, created_at, vendors(business_name, city, district)")
    .eq("event_id", id)
    .order("created_at", { ascending: true });

  const { data: requests } = await supabase
    .from("quotation_requests")
    .select("id, title, status, is_public, ordering_method, guest_count, created_at")
    .eq("event_id", id)
    .order("created_at", { ascending: false });

  const ordersList = suborders ?? [];
  const reqList = requests ?? [];
  const totalCost = ordersList.reduce((sum, o) => sum + Number(o.grand_total || 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/dashboard/events" className="text-xs text-emerald-700 hover:underline">
            ← Back to My Events
          </Link>
          <h1 className="mt-1 text-3xl font-semibold text-forest-deep">
            {event.event_name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {event.event_date} {event.event_time ? `• ${event.event_time}` : ""} •{" "}
            {event.guest_count} guests • {event.event_location}
          </p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white px-5 py-3 text-right shadow-card">
          <p className="text-xs text-muted">Confirmed Total</p>
          <p className="text-xl font-semibold text-forest">{formatBDT(totalCost)}</p>
        </div>
      </div>

      {/* Vendor Suborders */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Vendor Suborders</h2>
        {ordersList.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No confirmed vendor suborders yet. Quotations will appear below once vendors respond.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {ordersList.map((o) => {
              const v = o.vendors as { business_name?: string; city?: string } | null;
              return (
                <div key={o.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-forest-deep">{v?.business_name ?? "Vendor"}</p>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                      {String(o.status)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Order #{o.order_number} • {v?.city ?? ""}
                  </p>
                  <p className="mt-3 text-lg font-semibold text-forest">
                    {formatBDT(Number(o.grand_total || 0))}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/orders/${o.id}`}
                      className="flex-1 rounded-xl border border-charcoal/15 px-3 py-2 text-center text-xs font-medium hover:bg-gray-50"
                    >
                      View Order
                    </Link>
                    <Link
                      href={`/messages?with=${o.vendor_id}`}
                      className="flex-1 rounded-xl bg-forest px-3 py-2 text-center text-xs font-medium text-white hover:bg-forest-deep"
                    >
                      Chat Vendor
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Requests / Quotations under this event */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Requests for this Event</h2>
        {reqList.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No requests linked to this event yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {reqList.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card"
              >
                <div>
                  <p className="font-medium text-forest-deep">
                    {r.title || "Catering Request"}
                  </p>
                  <p className="text-xs text-muted">
                    Method: {r.ordering_method} • {r.is_public ? "Public" : "Targeted"} • Status: {r.status}
                  </p>
                </div>
                <Link
                  href={`/dashboard/requests/${r.id}`}
                  className="rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white hover:bg-forest-deep"
                >
                  View Quotations
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}