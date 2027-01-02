import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage() {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/orders");

  const { data: ordersRaw } = await supabase
    .from("orders")
    .select("id, order_number, status, grand_total, event_date, vendors(business_name)")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });

  const orders: any[] = ordersRaw ?? [];

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-5 sm:px-4 sm:py-8">
      <BackLink href="/dashboard" label="Back to Home" className="text-[#A45D41] hover:text-[#263A30]" />

      <div className="mt-3">
        <h1 className="text-2xl font-semibold tracking-tight text-[#263A30] sm:text-3xl">Your orders</h1>
        <p className="mt-2 text-sm leading-6 text-[#77746E]">
          Track confirmed and ongoing catering orders.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#DED5C9] bg-white px-5 py-10 text-center">
          <ShoppingBag className="mx-auto h-9 w-9 text-[#A69D91]" />
          <h2 className="mt-3 text-base font-semibold text-[#263A30]">No orders yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#77746E]">
            When you accept a caterer’s quotation, your order will appear here.
          </p>
          <Link href="/caterers" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#263A30] px-5 py-3 text-sm font-semibold text-white">
            Find a caterer
          </Link>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[#F0EBE4] overflow-hidden rounded-2xl border border-[#EAE4DB] bg-white">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="flex min-h-[88px] min-w-0 items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-[#FCFAF7] sm:px-5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F0F4EF] text-[#42614A]">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold text-[#263A30]">
                    Order #{order.order_number}
                  </span>
                  <span className="mt-1 block truncate text-sm text-[#77746E]">
                    {order.vendors?.business_name || "Caterer"}{order.event_date ? ` · ${order.event_date}` : ""}
                  </span>
                  <span className="mt-1 block text-sm text-[#89847C]">
                    {customerStatusLabel(order.status)}
                  </span>
                </span>
              </div>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold text-[#263A30]">
                  {formatBDT(Number(order.grand_total || 0))}
                </span>
                <ArrowRight className="ml-auto mt-2 h-4 w-4 text-[#A69D91]" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
