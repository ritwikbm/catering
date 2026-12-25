import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { adminOrderAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams?: { status?: string; q?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const statusFilter = (searchParams?.status ?? "").trim();

  let query = supabase
    .from("orders")
    .select("*, vendors(business_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (statusFilter) query = query.eq("status", statusFilter);

  const { data: orders } = await query;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">All Orders</h1>

      <form className="mt-4 flex flex-wrap gap-2">
        <select name="status" defaultValue={statusFilter} className="h-10 rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
          <option value="">All statuses</option>
          <option value="awaiting_confirmation">Awaiting Confirmation</option>
          <option value="confirmed">Confirmed</option>
          <option value="preparing">Preparing</option>
          <option value="ready_for_dispatch">Ready</option>
          <option value="out_for_delivery">Out for Delivery</option>
          <option value="delivered">Delivered</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <button type="submit" className="rounded-xl bg-forest px-4 text-sm font-medium text-white">Filter</button>
      </form>

      <div className="mt-6 space-y-4">
        {(orders ?? []).map((o: any) => (
          <div key={o.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest-deep">Order #{o.order_number}</p>
                <p className="text-xs text-muted">
                  Vendor: {o.vendors?.business_name ?? "—"} • Method: {o.ordering_method ?? "—"} • Event: {o.event_type ?? "—"} {o.event_date ?? ""}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Customer ID: {o.customer_id?.slice(0, 8)}... • Guests: {o.guest_count ?? "—"} • Total: {formatBDT(Number(o.grand_total || 0))}
                </p>
                <p className="mt-1 text-xs">
                  <span className="rounded-full bg-forest-soft px-2 py-0.5 font-medium capitalize text-forest">
                    {String(o.status).replace(/_/g, " ")}
                  </span>
                  <span className="ml-2 text-muted">Payment: {String(o.payment_status ?? "—").replace(/_/g, " ")}</span>
                </p>
              </div>
              <Link href={`/orders/${o.id}`} className="text-xs font-medium text-emerald-700 underline">
                Open Order
              </Link>
            </div>

            <form action={adminOrderAction} className="mt-4 flex flex-wrap items-center gap-2 border-t border-charcoal/10 pt-3">
              <input type="hidden" name="order_id" value={o.id} />
              <select name="status" defaultValue={String(o.status)} className="h-9 rounded-xl border border-charcoal/15 bg-white px-2 text-xs">
                <option value="confirmed">Confirmed</option>
                <option value="preparing">Preparing</option>
                <option value="ready_for_dispatch">Ready</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <input
                name="reason"
                placeholder="Admin reason for override"
                className="h-9 flex-1 min-w-[180px] rounded-xl border border-charcoal/15 px-2 text-xs"
              />
              <button type="submit" className="h-9 rounded-xl border border-charcoal/20 bg-white px-3 text-xs font-medium hover:bg-gray-50">
                Override Status
              </button>
            </form>
          </div>
        ))}
        {(orders ?? []).length === 0 && <p className="text-sm text-muted">No orders found.</p>}
      </div>
    </div>
  );
}