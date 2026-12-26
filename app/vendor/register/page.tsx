import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, Package, Bell, Clock, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function VendorDashboardPage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vm } = await supabase
    .from("vendor_members").select("vendor_id, vendors(business_name, status)")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();

  if (!vm?.vendor_id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Vendor Dashboard</h1>
        <p className="mt-2 text-sm text-muted">Complete your vendor onboarding to start receiving orders.</p>
        <Link href="/vendor/onboarding" className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Complete Onboarding</Link>
      </div>
    );
  }

  const vendorId = String(vm.vendor_id);

  const [{ data: invitedRaw }, { data: publicRaw }, { data: ordersRaw }, { data: quotesRaw }, { count: unreadNotifs }] = await Promise.all([
    supabase.from("quotation_recipients")
      .select("quotation_request_id, status, quotation_requests(id, title, event_type, event_date, guest_count, status)")
      .eq("vendor_id", vendorId).eq("status", "invited").limit(10),
    supabase.from("quotation_requests")
      .select("id, title, event_type, event_date, guest_count, status")
      .eq("is_public", true).eq("status", "open").order("created_at", { ascending: false }).limit(10),
    supabase.from("orders")
      .select("id, order_number, status, grand_total, event_date")
      .eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(5),
    supabase.from("quotations")
      .select("id, status, total_amount")
      .eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(20),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false),
  ]);

  const rfqMap = new Map<string, any>();
  ((invitedRaw ?? []) as any[]).forEach((r) => {
    const qr = r.quotation_requests;
    if (qr?.id) rfqMap.set(qr.id, { ...qr, invited: true });
  });
  ((publicRaw ?? []) as any[]).forEach((qr) => {
    if (!rfqMap.has(qr.id)) rfqMap.set(qr.id, { ...qr, invited: false });
  });
  const rfqs = Array.from(rfqMap.values()).slice(0, 8);

  const orders: any[] = (ordersRaw ?? []) as any[];
  const quotes: any[] = (quotesRaw ?? []) as any[];

  const pendingQuotes = quotes.filter((q) => ["sent", "viewed", "revised"].includes(String(q.status || "").toLowerCase())).length;
  const activeOrders = orders.filter((o) => !["completed", "delivered", "cancelled"].includes(String(o.status || ""))).length;

  const stats = [
    { label: "New Requests", value: rfqs.length, icon: FileText, href: "/vendor/rfqs" },
    { label: "Pending Quotes", value: pendingQuotes, icon: Clock, href: "/vendor/rfqs" },
    { label: "Active Orders", value: activeOrders, icon: Package, href: "/vendor/dashboard" },
    { label: "Unread Alerts", value: unreadNotifs ?? 0, icon: Bell, href: "/notifications" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-forest-deep md:text-3xl">
        Welcome, {vm.vendors?.business_name || "Business"}
      </h1>
      <p className="mt-1 text-sm text-muted">Here is what is happening with your catering business.</p>

      {vm.vendors?.status !== "verified" && (
        <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Your verification is <strong>{String(vm.vendors?.status || "").replace(/_/g, " ")}</strong>.{" "}
          <Link href="/vendor/onboarding" className="underline font-medium">View status</Link>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted">{s.label}</span>
                <Icon className="h-4 w-4 text-forest" />
              </div>
              <p className="mt-2 text-2xl font-bold text-forest-deep">{s.value}</p>
            </Link>
          );
        })}
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-deep">New Requests</h2>
          <Link href="/vendor/rfqs" className="text-xs text-emerald-700 underline">View all RFQs</Link>
        </div>
        {rfqs.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            No new catering requests yet.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {rfqs.map((qr) => (
              <Link key={qr.id} href={`/vendor/rfqs/${qr.id}`} className="block rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-forest-deep">{qr.title || `${qr.event_type || "Catering"} request`}</p>
                    <p className="text-xs text-muted">
                      {qr.event_date || ""}
                      {qr.guest_count ? ` • ${qr.guest_count} guests` : ""}
                      {qr.invited ? " • Direct invitation" : " • Public request"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Recent Orders</h2>
        {orders.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            No orders yet.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {orders.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40">
                <div>
                  <p className="font-medium text-forest-deep">#{o.order_number}</p>
                  <p className="text-xs text-muted">{o.event_date ? `${o.event_date} • ` : ""}{formatBDT(Number(o.grand_total || 0))} • {customerStatusLabel(o.status)}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}