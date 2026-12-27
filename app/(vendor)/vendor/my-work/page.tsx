import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, FileText, CheckCircle2, Clock, ArrowRight, Globe, ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function VendorMyWorkPage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: vm } = await supabase.from("vendor_members").select("vendor_id")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!vm?.vendor_id) redirect("/vendor/onboarding");
  const vendorId = String(vm.vendor_id);

  const [{ data: ordersRaw }, { data: quotesRaw }] = await Promise.all([
    supabase.from("orders")
      .select("id, order_number, status, grand_total, event_date, event_type, event_id, package_id, ordering_method, catering_packages(name, package_code)")
      .eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(50),
    supabase.from("quotations")
      .select("id, status, total_amount, quotation_request_id, quotation_requests(title, event_date)")
      .eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(30),
  ]);

  const orders: any[] = (ordersRaw ?? []) as any[];
  const quotes: any[] = (quotesRaw ?? []) as any[];

  const active = orders.filter((o) => !["completed", "delivered", "cancelled"].includes(String(o.status || "")));
  const done = orders.filter((o) => ["completed", "delivered"].includes(String(o.status || "")));
  const pendingQuotes = quotes.filter((q) => ["sent", "viewed", "revised"].includes(String(q.status || "").toLowerCase()));
  const acceptedQuotes = quotes.filter((q) => String(q.status || "").toLowerCase() === "accepted");

  const renderBadge = (o: any) => {
    if (o.event_id) {
      return <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2 py-0.5 text-[10px] font-medium text-forest"><Globe className="h-3 w-3" />Event</span>;
    }
    if (o.package_id) {
      return <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800"><ShoppingBag className="h-3 w-3" />Standalone Package</span>;
    }
    return <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-medium text-charcoal">Standalone</span>;
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-xl font-semibold text-forest-deep md:text-2xl">My Work</h1>
      <p className="mt-1 text-xs text-muted">Active orders, accepted quotations and pending bids — Event & Standalone clearly separated.</p>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={Package} label="Active Orders" value={active.length} />
        <Stat icon={CheckCircle2} label="Completed" value={done.length} />
        <Stat icon={FileText} label="Pending Quotes" value={pendingQuotes.length} />
        <Stat icon={Clock} label="Accepted Quotes" value={acceptedQuotes.length} />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Active Orders</h2>
        {active.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">No active orders yet.</div>
        ) : (
          <div className="mt-3 space-y-3">
            {active.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-medium text-forest-deep">#{o.order_number}</p>
                    {renderBadge(o)}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {o.package_id && (o as any).catering_packages?.name ? `${(o as any).catering_packages.name} • ` : ""}
                    {o.event_date || ""} • {formatBDT(Number(o.grand_total || 0))} • {customerStatusLabel(o.status)}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Pending Quotations</h2>
        {pendingQuotes.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">No pending quotations.</div>
        ) : (
          <div className="mt-3 space-y-3">
            {pendingQuotes.map((q) => (
              <Link key={q.id} href={`/vendor/rfqs/${q.quotation_request_id}`} className="flex items-center justify-between rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40">
                <div>
                  <p className="font-medium text-forest-deep">{(q as any).quotation_requests?.title || "Catering Request"}</p>
                  <p className="text-xs text-muted">
                    {(q as any).quotation_requests?.event_date || ""} • {formatBDT(Number(q.total_amount || 0))} • {String(q.status || "").replace(/_/g, " ")}
                  </p>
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

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <Icon className="h-4 w-4 text-forest" />
      </div>
      <p className="mt-2 text-2xl font-bold text-forest-deep">{value}</p>
    </div>
  );
}