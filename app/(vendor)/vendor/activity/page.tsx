import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowRight, FileText, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

function label(value: unknown) {
  return String(value || "updated")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function VendorActivityPage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership, error: membershipError } = await supabase
    .from("vendor_members")
    .select("vendor_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (membershipError || !membership?.vendor_id) redirect("/vendor/onboarding");

  const vendorId = String(membership.vendor_id);
  const [{ data: orders }, { data: quotations }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, order_number, status, grand_total, created_at, event_date")
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("quotations")
      .select("id, status, total_amount, quotation_request_id, created_at, quotation_requests(title, event_date)")
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const orderItems = (orders || []).map((item: any) => ({
    id: item.id,
    kind: "order",
    title: `Order #${item.order_number || "—"}`,
    detail: item.event_date || "Catering order",
    status: item.status,
    amount: item.grand_total,
    date: item.created_at,
    href: `/orders/${item.id}`,
  }));
  const quoteItems = (quotations || []).map((item: any) => ({
    id: item.id,
    kind: "quotation",
    title: item.quotation_requests?.title || "Quotation submitted",
    detail: item.quotation_requests?.event_date || "Customer request",
    status: item.status,
    amount: item.total_amount,
    date: item.created_at,
    href: item.quotation_request_id
      ? `/vendor/rfqs/${item.quotation_request_id}`
      : "/vendor/my-work",
  }));
  const items = [...orderItems, ...quoteItems].sort(
    (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-10 sm:py-8">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#263A30] text-white">
          <Activity className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">My Activity</h1>
          <p className="mt-1 text-sm text-muted">A chronological record of your orders and quotation updates.</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-8 text-center shadow-card">
          <Activity className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 text-sm font-medium text-forest-deep">No activity yet</p>
          <p className="mt-1 text-xs text-muted">Your submitted quotations and customer orders will appear here.</p>
          <Link href="/vendor/dashboard" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white">
            Browse opportunities <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {items.map((item) => (
            <Link key={`${item.kind}-${item.id}`} href={item.href} className="flex items-center gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card transition-colors hover:border-[#B96748]/40">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F5F1EB] text-forest">
                {item.kind === "order" ? <Package className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-forest-deep">{item.title}</span>
                <span className="mt-1 block text-xs text-muted">{item.detail} · {label(item.status)}</span>
                <span className="mt-1 block text-[11px] text-muted">{item.date ? new Date(item.date).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short" }) : ""}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-xs font-semibold text-forest">{formatBDT(Number(item.amount || 0))}</span>
                <ArrowRight className="ml-auto mt-2 h-4 w-4 text-muted" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
