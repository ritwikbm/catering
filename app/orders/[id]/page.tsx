import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PaymentProofForm } from "@/components/order/payment-form";
import { updateOrderStatusAction, confirmManualPaymentAction } from "@/lib/actions/order";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

type HistoryRow = { id: string; to_status: string; note: string | null; created_at: string };
type ItemRow = { id: string; description: string; quantity: number; line_total: number };
type PaymentRow = { id: string; method: string; status: string; amount: number; provider_ref: string | null };

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: order } = await supabase.from("orders").select("*, vendors(business_name, slug)").eq("id", params.id).maybeSingle();
  if (!order) notFound();

  const isCustomer = order.customer_id === user.id;
  const { data: isVendor } = await supabase.rpc("is_vendor_member", { p_vendor: order.vendor_id });
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isCustomer && !isVendor && !isAdmin) redirect("/dashboard");

  const [{ data: items }, { data: history }, { data: payments }] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", order.id).order("sort_order"),
    supabase.from("order_status_history").select("*").eq("order_id", order.id).order("created_at", { ascending: true }),
    supabase.from("payments").select("*").eq("order_id", order.id).order("initiated_at", { ascending: false }),
  ]);

  const orderItems = (items ?? []) as ItemRow[];
  const timeline = (history ?? []) as HistoryRow[];
  const paymentList = (payments ?? []) as PaymentRow[];

  const vendorNextStatuses: Record<string, string[]> = {
    confirmed: ["preparing"],
    preparing: ["ready_for_dispatch"],
    ready_for_dispatch: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
    delivered: ["completed"],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href={isCustomer ? "/dashboard" : isVendor ? "/vendor/dashboard" : "/admin"} className="text-sm text-forest hover:underline">â† Back</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">Order {order.order_number}</h1>
          <p className="mt-1 text-sm text-muted">Vendor: {order.vendors?.business_name ?? "Caterer"} â€¢ Event: {order.event_type ?? "Catering"} ({order.guest_count} guests)</p>
        </div>
        <div className="flex gap-2">
          <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium capitalize text-forest">{String(order.status).replace(/_/g, " ")}</span>
          <span className="rounded-full bg-terracotta-soft px-3 py-1 text-xs font-medium capitalize text-terracotta">Payment: {String(order.payment_status).replace(/_/g, " ")}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h2 className="font-semibold text-forest-deep">Event & Delivery</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div><dt className="text-muted">Date:</dt> <dd>{order.event_date} {order.event_time ?? ""}</dd></div>
            <div><dt className="text-muted">Address:</dt> <dd>{order.delivery_address}</dd></div>
            <div><dt className="text-muted">Guests:</dt> <dd>{order.guest_count}</dd></div>
            {order.special_instructions && <div><dt className="text-muted">Instructions:</dt> <dd>{order.special_instructions}</dd></div>}
          </dl>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h2 className="font-semibold text-forest-deep">Financial Summary</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatBDT(Number(order.subtotal))}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatBDT(Number(order.delivery_charge))}</dd></div>
            <div className="flex justify-between"><dt>Service charge</dt><dd>{formatBDT(Number(order.service_charge))}</dd></div>
            <div className="flex justify-between"><dt>Discount</dt><dd>-{formatBDT(Number(order.discount_total))}</dd></div>
            <div className="flex justify-between border-t border-charcoal/10 pt-2 font-semibold text-forest"><dt>Grand Total</dt><dd>{formatBDT(Number(order.grand_total))}</dd></div>
            {(isVendor || isAdmin) && (
              <>
                <div className="flex justify-between text-xs text-muted"><dt>Platform commission</dt><dd>{formatBDT(Number(order.platform_commission))}</dd></div>
                <div className="flex justify-between text-xs text-muted"><dt>Vendor payable</dt><dd>{formatBDT(Number(order.vendor_payable))}</dd></div>
              </>
            )}
          </dl>
        </div>
      </div>

      {orderItems.length > 0 && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h2 className="font-semibold text-forest-deep">Order Items</h2>
          <ul className="mt-3 divide-y divide-charcoal/10 text-sm">
            {orderItems.map((it) => (
              <li key={it.id} className="flex justify-between py-2"><span>{it.description} Ã— {Number(it.quantity)}</span><span className="font-medium">{formatBDT(Number(it.line_total))}</span></li>
            ))}
          </ul>
        </div>
      )}

      {isCustomer && !["paid","refunded"].includes(String(order.payment_status)) && (
        <div className="mt-6"><PaymentProofForm orderId={order.id} amount={Number(order.grand_total)} /></div>
      )}

      {(isVendor || isAdmin) && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h2 className="font-semibold text-forest-deep">Update Fulfilment Status</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(vendorNextStatuses[String(order.status)] ?? ["confirmed","preparing","out_for_delivery","delivered","completed"]).map((st) => (
              <form key={st} action={updateOrderStatusAction}>
                <input type="hidden" name="order_id" value={order.id} />
                <input type="hidden" name="status" value={st} />
                <Button size="sm" variant="secondary" type="submit">Mark as {st.replace(/_/g, " ")}</Button>
              </form>
            ))}
          </div>
        </div>
      )}

      {isAdmin && paymentList.some((p) => p.status === "initiated") && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h2 className="font-semibold text-forest-deep">Pending Manual Payments</h2>
          <ul className="mt-3 space-y-3">
            {paymentList.filter((p) => p.status === "initiated").map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-charcoal/10 p-3 text-sm">
                <div>
                  <p className="font-medium">{p.method.toUpperCase()} â€” Ref: {p.provider_ref ?? "N/A"}</p>
                  <p className="text-xs text-muted">Amount: {formatBDT(Number(p.amount))}</p>
                </div>
                <form action={confirmManualPaymentAction}>
                  <input type="hidden" name="payment_id" value={p.id} />
                  <Button size="sm" type="submit">Confirm Payment</Button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
        <h2 className="font-semibold text-forest-deep">Order Timeline</h2>
        <ol className="mt-4 space-y-3 border-l border-charcoal/15 pl-4 text-sm">
          {timeline.map((t) => (
            <li key={t.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-forest" />
              <p className="font-medium capitalize">{t.to_status.replace(/_/g, " ")}</p>
              {t.note && <p className="text-xs text-muted">{t.note}</p>}
              <p className="text-xs text-muted">{new Date(t.created_at).toLocaleString("en-BD")}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
