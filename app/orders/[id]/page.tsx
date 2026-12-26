import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { User, Store, MapPin, CalendarDays, Users, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel, paymentStatusLabel } from "@/lib/status-labels";
import { adminOrderAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = createClient();
  const { data: { user: admin } } = await supabase.auth.getUser();
  if (!admin) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: orderRaw } = await supabase
    .from("orders")
    .select("*, vendors(id, business_name, slug, city, status), profiles:customer_id(full_name, email, phone, customer_type, org_name)")
    .eq("id", id).maybeSingle();
  const order = orderRaw as any;
  if (!order) notFound();

  const [{ data: itemsRaw }, { data: historyRaw }, { data: paymentsRaw }] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", id).order("sort_order"),
    supabase.from("order_status_history").select("*").eq("order_id", id).order("created_at", { ascending: true }),
    supabase.from("payments").select("*").eq("order_id", id).order("initiated_at", { ascending: false }),
  ]);

  const items: any[] = (itemsRaw ?? []) as any[];
  const timeline: any[] = (historyRaw ?? []) as any[];
  const payments: any[] = (paymentsRaw ?? []) as any[];

  const customer = order.profiles || {};
  const vendor = order.vendors || {};
  const customerName = customer.customer_type === "organization"
    ? customer.org_name || customer.full_name || "Organization"
    : customer.full_name || "Customer";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/admin/orders" className="text-xs text-emerald-700 underline">← All Orders</Link>

      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">Order #{order.order_number}</h1>
          <p className="mt-1 text-xs text-muted">
            Method: {String(order.ordering_method || "—").replace(/_/g, " ")} • Created {order.created_at ? new Date(order.created_at).toLocaleString("en-BD") : "—"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest">
            {customerStatusLabel(order.status)}
          </span>
          <span className="rounded-full bg-terracotta-soft px-3 py-1 text-xs font-medium text-terracotta">
            {paymentStatusLabel(order.payment_status)}
          </span>
        </div>
      </div>

      {/* Parties */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted"><User className="h-3.5 w-3.5" /> Customer</p>
          <p className="mt-1.5 font-semibold text-forest-deep">{customerName}</p>
          <p className="text-xs text-muted">{customer.email || "—"}</p>
          <p className="text-xs text-muted">{customer.phone || "—"}</p>
          <Link href={`/admin/users/${order.customer_id}`} className="mt-2 inline-block text-xs text-emerald-700 underline">
            View Customer Profile
          </Link>
        </div>

        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted"><Store className="h-3.5 w-3.5" /> Vendor</p>
          <p className="mt-1.5 font-semibold text-forest-deep">{vendor.business_name || "Vendor"}</p>
          <p className="text-xs text-muted">{vendor.city || "—"} • Status: {String(vendor.status || "—").replace(/_/g, " ")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {vendor.slug && (
              <Link href={`/caterers/${vendor.slug}`} target="_blank" className="text-xs text-emerald-700 underline">Public Profile</Link>
            )}
            <Link href="/admin/verifications" className="text-xs text-emerald-700 underline">Verification Center</Link>
          </div>
        </div>
      </div>

      {/* Event */}
      <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <p className="text-xs font-semibold uppercase text-muted">Event Details</p>
        <div className="mt-2 flex flex-wrap gap-4 text-sm">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4 text-muted" />{order.event_date || "—"} {order.event_time || ""}</span>
          <span className="inline-flex items-center gap-1"><Users className="h-4 w-4 text-muted" />{order.guest_count || "—"} guests</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-muted" />{order.delivery_address || "—"}</span>
        </div>
        {order.event_id && (
          <Link href={`/admin/events/${order.event_id}`} className="mt-2 inline-block text-xs text-emerald-700 underline">
            View Parent Event →
          </Link>
        )}
        {order.special_instructions && (
          <p className="mt-3 text-sm"><strong>Instructions:</strong> {order.special_instructions}</p>
        )}
      </div>

      {/* Items + Totals */}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-muted">Items ({items.length})</p>
          <ul className="mt-2 divide-y divide-charcoal/10 text-sm">
            {items.map((it) => (
              <li key={it.id} className="flex justify-between py-2">
                <span>{it.description} × {Number(it.quantity || 0)}</span>
                <span className="font-medium">{formatBDT(Number(it.line_total || 0))}</span>
              </li>
            ))}
            {items.length === 0 && <li className="py-3 text-xs text-muted">No items recorded.</li>}
          </ul>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-muted">Financials</p>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatBDT(Number(order.subtotal || 0))}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatBDT(Number(order.delivery_charge || 0))}</dd></div>
            <div className="flex justify-between"><dt>Service charge</dt><dd>{formatBDT(Number(order.service_charge || 0))}</dd></div>
            <div className="flex justify-between"><dt>Discount</dt><dd>-{formatBDT(Number(order.discount_total || 0))}</dd></div>
            <div className="flex justify-between border-t border-charcoal/10 pt-1.5 font-semibold text-forest">
              <dt>Grand Total</dt><dd>{formatBDT(Number(order.grand_total || 0))}</dd>
            </div>
            <div className="flex justify-between text-xs text-muted"><dt>Platform commission</dt><dd>{formatBDT(Number(order.platform_commission || 0))}</dd></div>
            <div className="flex justify-between text-xs text-muted"><dt>Vendor payable</dt><dd>{formatBDT(Number(order.vendor_payable || 0))}</dd></div>
          </dl>
        </div>
      </div>

      {/* Admin override */}
      <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-5">
        <p className="text-xs font-semibold uppercase text-amber-900">Admin Status Override</p>
        <p className="mt-1 text-xs text-amber-900">
          Use only when justified. The override is logged in Activity History with your admin ID.
        </p>
        <form action={adminOrderAction} className="mt-3 flex flex-wrap items-center gap-2">
          <input type="hidden" name="order_id" value={order.id} />
          <select name="status" defaultValue={String(order.status || "confirmed")}
            className="h-9 rounded-xl border border-amber-300 bg-white px-2 text-xs">
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready_for_dispatch">Ready</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input name="reason" placeholder="Reason for override (required)"
            className="h-9 min-w-[200px] flex-1 rounded-xl border border-amber-300 bg-white px-2 text-xs" required />
          <button type="submit" className="h-9 rounded-xl bg-amber-900 px-3 text-xs font-medium text-white">
            Override Status
          </button>
        </form>
      </div>

      {/* Payments */}
      {payments.length > 0 && (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-muted">Payments ({payments.length})</p>
          <ul className="mt-2 space-y-2 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-charcoal/10 p-3">
                <div>
                  <p className="font-medium">{String(p.method || "").toUpperCase()} — Ref: {p.provider_ref || "—"}</p>
                  <p className="text-xs text-muted">{formatBDT(Number(p.amount || 0))} • {String(p.status || "").replace(/_/g, " ")}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Timeline */}
      <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <p className="text-xs font-semibold uppercase text-muted">Order Timeline</p>
        <ol className="mt-3 space-y-3 border-l border-charcoal/15 pl-4 text-sm">
          {timeline.map((t) => (
            <li key={t.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-forest" />
              <p className="font-medium">{customerStatusLabel(t.to_status)}</p>
              {t.note && <p className="text-xs text-muted">{t.note}</p>}
              <p className="text-xs text-muted">{t.created_at ? new Date(t.created_at).toLocaleString("en-BD") : ""}</p>
            </li>
          ))}
          {timeline.length === 0 && <li className="text-xs text-muted">No status history recorded.</li>}
        </ol>
      </div>
    </div>
  );
}