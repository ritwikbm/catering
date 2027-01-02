import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel, paymentStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const statusFilter = String(sp?.status || "").trim();

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  let query = supabase.from("orders")
    .select("*, vendors(business_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (statusFilter) query = query.eq("status", statusFilter);

  const { data: ordersRaw } = await query;
  const orders: any[] = (ordersRaw ?? []) as any[];

  const filters = [
    { key: "", label: "All" },
    { key: "awaiting_confirmation", label: "Awaiting Confirm" },
    { key: "confirmed", label: "Confirmed" },
    { key: "preparing", label: "Preparing" },
    { key: "delivered", label: "Delivered" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">All Orders</h1>

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link key={f.key} href={f.key ? `/admin/orders.ts?status=${f.key}` : "/admin/orders.ts"}
            className={`inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-xs font-medium ${
              statusFilter === f.key ? "bg-forest text-white" : "border border-charcoal/15 bg-white hover:bg-gray-50"
            }`}>
            {f.label}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {orders.map((o) => (
          <Link key={o.id} href={`/orders/${o.id}`}
            className="block rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40 transition">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest-deep">Order #{o.order_number}</p>
                <p className="text-xs text-muted">
                  Vendor: {o.vendors?.business_name || "—"} • Method: {String(o.ordering_method || "—").replace(/_/g, " ")} • Event: {o.event_type || "—"} {o.event_date || ""}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Guests: {o.guest_count || "—"} • Total: {formatBDT(Number(o.grand_total || 0))}
                </p>
                <p className="mt-1 text-xs">
                  <span className="rounded-full bg-forest-soft px-2 py-0.5 font-medium text-forest">
                    {customerStatusLabel(o.status)}
                  </span>
                  <span className="ml-2 text-muted">{paymentStatusLabel(o.payment_status)}</span>
                </p>
              </div>
              <span className="text-xs font-medium text-emerald-700">View Details →</span>
            </div>
          </Link>
        ))}
        {orders.length === 0 && (
          <div className="rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card sm:p-6">
            No orders found for this filter.
          </div>
        )}
      </div>
    </div>
  );
}