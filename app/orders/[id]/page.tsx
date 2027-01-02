import { orderChat } from "@/lib/chat";
import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PaymentProofForm } from "@/components/order/payment-form";
import { updateOrderStatusAction, confirmManualPaymentAction } from "@/lib/actions/order";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel, paymentStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

type HistoryRow = { id: string; to_status: string; note: string | null; created_at: string };
type ItemRow = { id: string; description: string; quantity: number; line_total: number };
type PaymentRow = { id: string; method: string; status: string; amount: number; provider_ref: string | null };

export default async function OrderDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: orderRaw } = await supabase
    .from("orders")
    .select("*, vendors(business_name, slug), quotations!orders_quotation_id_fkey(quotation_request_id, vendor_id, status)")
    .eq("id", id)
    .maybeSingle();
  const order = orderRaw as any;
  if (!order) notFound();

  const isCustomer = order.customer_id === user.id;
  const [{ data: isVendorData }, { data: isAdminData }, { data: contact }] = await Promise.all([
    supabase.rpc("is_vendor_member", { p_vendor: order.vendor_id }),
    supabase.rpc("is_admin"),
    isCustomer && order.quotation_id
      ? supabase.rpc("get_verified_vendor_contact", { p_vendor_id: order.vendor_id })
      : { data: null },
  ]);
  const isVendor = Boolean(isVendorData);
  const isAdmin = Boolean(isAdminData);
  if (!isCustomer && !isVendor && !isAdmin) redirect("/dashboard");

  const chat = orderChat(order, user.id, isVendor, contact);
  const [{ data: itemsRaw }, { data: historyRaw }, { data: paymentsRaw }] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", order.id).order("sort_order"),
    supabase.from("order_status_history").select("*").eq("order_id", order.id).order("created_at", { ascending: true }),
    supabase.from("payments").select("*").eq("order_id", order.id).order("initiated_at", { ascending: false }),
  ]);

  const orderItems: ItemRow[] = (itemsRaw ?? []) as ItemRow[];
  const timeline: HistoryRow[] = (historyRaw ?? []) as HistoryRow[];
  const paymentList: PaymentRow[] = (paymentsRaw ?? []) as PaymentRow[];

  const vendorNextStatuses: Record<string, string[]> = {
    awaiting_confirmation: ["confirmed"],
    pending_vendor_confirmation: ["confirmed"],
    confirmed: ["preparing"],
    preparing: ["ready_for_dispatch"],
    ready_for_dispatch: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
    delivered: ["completed"],
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-6 sm:px-4 sm:py-10">
      <BackLink href={isCustomer ? "/dashboard" : isVendor ? "/vendor/dashboard" : "/admin"} label={isCustomer ? "Back to dashboard" : isVendor ? "Back to vendor dashboard" : "Back to admin"} className="text-forest" />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="break-words text-xl font-semibold text-forest-deep sm:text-2xl">Order {order.order_number}</h1>
          <p className="mt-1 text-sm text-muted">
            Caterer: {order.vendors?.business_name || "Caterer"} • Event:{" "}
            {order.event_type || "Catering"} ({order.guest_count || "—"} guests)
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

      {(!isCustomer || chat) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {!isCustomer && (
            <Link
              href={`/customers/${order.customer_id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
            >
              View Customer Profile
            </Link>
          )}
          {chat && (
            <Link
              href={chat} prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
            >
              {isCustomer ? "Message Vendor" : "Message Customer"}
            </Link>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="font-semibold text-forest-deep">Event & Delivery</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div><dt className="text-muted">Date:</dt><dd>{order.event_date} {order.event_time || ""}</dd></div>
            <div><dt className="text-muted">Address:</dt><dd>{order.delivery_address}</dd></div>
            <div><dt className="text-muted">Guests:</dt><dd>{order.guest_count}</dd></div>
            {order.special_instructions && (
              <div><dt className="text-muted">Instructions:</dt><dd>{order.special_instructions}</dd></div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="font-semibold text-forest-deep">Price Summary</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatBDT(Number(order.subtotal || 0))}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatBDT(Number(order.delivery_charge || 0))}</dd></div>
            <div className="flex justify-between"><dt>Service charge</dt><dd>{formatBDT(Number(order.service_charge || 0))}</dd></div>
            <div className="flex justify-between"><dt>Tax</dt><dd>{formatBDT(Number(order.tax_total || 0))}</dd></div>
            <div className="flex justify-between"><dt>Discount</dt><dd>-{formatBDT(Number(order.discount_total || 0))}</dd></div>
            <div className="flex justify-between border-t border-charcoal/10 pt-2 font-semibold text-forest">
              <dt>Grand Total</dt><dd>{formatBDT(Number(order.grand_total || 0))}</dd>
            </div>
            {(isVendor || isAdmin) && (
              <>
                <div className="flex justify-between text-xs text-muted"><dt>Platform commission</dt><dd>{formatBDT(Number(order.platform_commission || 0))}</dd></div>
                <div className="flex justify-between text-xs text-muted"><dt>Vendor payable</dt><dd>{formatBDT(Number(order.vendor_payable || 0))}</dd></div>
              </>
            )}
          </dl>
        </div>
      </div>

      {orderItems.length > 0 && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="font-semibold text-forest-deep">Order Items</h2>
          <ul className="mt-3 divide-y divide-charcoal/10 text-sm">
            {orderItems.map((it) => (
              <li key={it.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span>{it.description} × {Number(it.quantity)}</span>
                <span className="font-medium">{formatBDT(Number(it.line_total || 0))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isCustomer && !["cancelled", "refunded"].includes(String(order.status)) && !["paid", "refunded"].includes(String(order.payment_status)) && (
        <div className="mt-6">
          <PaymentProofForm orderId={order.id} amount={Number(order.grand_total || 0)} />
        </div>
      )}

      {isCustomer && (
        <div className="mt-6 flex flex-wrap gap-3">
          {["delivered", "completed"].includes(String(order.status)) && (
            <Link
              href={`/orders/${order.id}/review`}
              className="rounded-xl border border-charcoal/15 bg-white px-4 py-2 text-xs font-medium hover:bg-gray-50"
            >
              Rate this order
            </Link>
          )}
          <Link
            href={`/orders/${order.id}/dispute`}
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            Report a problem
          </Link>
        </div>
      )}

      {(isVendor || isAdmin) && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="font-semibold text-forest-deep">Update Order Status</h2>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
            {(vendorNextStatuses[String(order.status)] || []).map((st) => (
              <form key={st} action={updateOrderStatusAction}>
                <input type="hidden" name="order_id" value={order.id} />
                <input type="hidden" name="status" value={st} />
                <Button size="sm" variant="secondary" type="submit" className="min-h-11 w-full sm:w-auto">
                  Mark as {customerStatusLabel(st)}
                </Button>
              </form>
            ))}
          </div>
        </div>
      )}

      {isAdmin && paymentList.some((p) => p.status === "initiated") && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="font-semibold text-forest-deep">Pending Manual Payments</h2>
          <ul className="mt-3 space-y-3">
            {paymentList.filter((p) => p.status === "initiated").map((p) => (
              <li key={p.id} className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-charcoal/10 p-3 text-sm sm:flex-row sm:items-center">
                <div>
                  <p className="font-medium">
                    {String(p.method || "").toUpperCase()} — Ref: {p.provider_ref || "N/A"}
                  </p>
                  <p className="text-xs text-muted">Amount: {formatBDT(Number(p.amount || 0))}</p>
                </div>
                <form action={confirmManualPaymentAction}>
                  <input type="hidden" name="payment_id" value={p.id} />
                  <Button size="sm" type="submit" className="min-h-11 w-full sm:w-auto">Confirm Payment</Button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
        <h2 className="font-semibold text-forest-deep">Order Timeline</h2>
        <ol className="mt-4 space-y-3 border-l border-charcoal/15 pl-4 text-sm">
          {timeline.map((t) => (
            <li key={t.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-forest" />
              <p className="font-medium">{customerStatusLabel(t.to_status)}</p>
              {t.note && <p className="text-xs text-muted">{t.note}</p>}
              <p className="text-xs text-muted">{new Date(t.created_at).toLocaleString("en-BD")}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}