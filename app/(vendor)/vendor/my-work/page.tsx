
import { activeVendor } from "@/lib/active-vendor";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Package,
  FileText,
  CheckCircle2,
  Clock,
  ArrowRight,
  Globe,
  ShoppingBag,
  ClipboardList,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import {
  customerStatusLabel,
} from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function VendorMyWorkPage() {
  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: vm, error: vmError } = await activeVendor(supabase.from("vendor_members").select("vendor_id"), user.id);

  if (vmError) {
    console.error("Vendor membership lookup failed:", vmError.message);
  }

  if (!vm?.vendor_id) redirect("/vendor/onboarding");

  const vendorId = String(vm.vendor_id);

  const [
    { data: ordersRaw, error: ordersError },
    { data: quotesRaw, error: quotesError },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, order_number, status, grand_total, event_date, event_type, event_id, package_id, ordering_method, created_at, catering_packages(name, package_code)"
      )
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false })
      .limit(100),

    supabase
      .from("quotations")
      .select(
        "id, status, total_amount, quotation_request_id, event_item_id, created_at, quotation_requests(title, event_date)"
      )
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (ordersError || quotesError) {
    console.error("Vendor My Work query failed:", {
      ordersError: ordersError?.message,
      quotesError: quotesError?.message,
    });
  }

  const orders: any[] = (ordersRaw ?? []) as any[];
  const quotes: any[] = (quotesRaw ?? []) as any[];

  const terminalOrderStatuses = [
    "completed",
    "delivered",
    "cancelled",
  ];

  const active = orders.filter(
    (order) =>
      !terminalOrderStatuses.includes(
        String(order.status || "").toLowerCase()
      )
  );

  const completed = orders.filter((order) =>
    ["completed", "delivered"].includes(
      String(order.status || "").toLowerCase()
    )
  );

  // The quotation_status enum contains draft, sent, accepted,
  // rejected, expired and withdrawn. "viewed" and "revised"
  // are not valid quotation statuses.
  const pendingQuotes = quotes.filter((quote) =>
    ["sent", "draft"].includes(
      String(quote.status || "").toLowerCase()
    )
  );

  const acceptedQuotes = quotes.filter(
    (quote) =>
      String(quote.status || "").toLowerCase() === "accepted"
  );

  const rejectedQuotes = quotes.filter(
    (quote) =>
      String(quote.status || "").toLowerCase() === "rejected"
  );

  const renderBadge = (order: any) => {
    if (order.event_id) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-1 text-[10px] font-medium text-forest">
          <Globe className="h-3 w-3" />
          Event
        </span>
      );
    }

    if (order.package_id) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-medium text-amber-800">
          <ShoppingBag className="h-3 w-3" />
          Standalone Package
        </span>
      );
    }

    return (
      <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-medium text-charcoal">
        Standalone
      </span>
    );
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-10 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-terracotta">
            Vendor workspace
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-forest-deep">
            My Work
          </h1>

          <p className="mt-1 max-w-xl text-xs leading-5 text-muted sm:text-sm">
            Track your active orders, completed work and quotations submitted
            to customers.
          </p>
        </div>

        <Link
          href="/vendor/dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-3.5 py-2 text-xs font-medium text-forest transition-colors hover:bg-cream"
        >
          Opportunity feed
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          icon={Package}
          label="Active Orders"
          value={active.length}
        />

        <Stat
          icon={CheckCircle2}
          label="Completed"
          value={completed.length}
        />

        <Stat
          icon={FileText}
          label="Pending Quotes"
          value={pendingQuotes.length}
        />

        <Stat
          icon={Clock}
          label="Accepted Quotes"
          value={acceptedQuotes.length}
        />
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-forest-deep">
              Active Orders
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Orders that still need attention or fulfilment.
            </p>
          </div>

          <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-semibold text-forest">
            {active.length}
          </span>
        </div>

        {active.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No active orders yet"
            description="When a customer accepts your quotation and an order is created, it will appear here."
            href="/vendor/dashboard"
            action="Find opportunities"
          />
        ) : (
          <div className="mt-3 space-y-3">
            {active.map((order) => (
              <Link
                key={order.id}
                prefetch={false} href={`/orders/${order.id}`}
                className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card transition-colors hover:border-forest/30 hover:bg-cream/30 active:bg-cream sm:p-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-forest-deep">
                      #{order.order_number}
                    </p>
                    {renderBadge(order)}
                  </div>

                  <p className="mt-1 break-words text-xs text-muted">
                    {order.package_id &&
                    order.catering_packages?.name
                      ? `${order.catering_packages.name} • `
                      : ""}
                    {order.event_date || "Date not specified"}
                    {" • "}
                    {formatBDT(Number(order.grand_total || 0))}
                  </p>

                  <span className="mt-2 inline-flex rounded-full bg-forest-soft px-2.5 py-1 text-[10px] font-medium text-forest">
                    {customerStatusLabel(order.status)}
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-9">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-forest-deep">
              Pending Quotations
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Offers awaiting customer response.
            </p>
          </div>

          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            {pendingQuotes.length}
          </span>
        </div>

        {pendingQuotes.length === 0 ? (
          <EmptyState
            icon={Send}
            title="No pending quotations"
            description="Quotations you send to customers will appear here until they respond."
            href="/vendor/dashboard"
            action="Find opportunities"
          />
        ) : (
          <div className="mt-3 space-y-3">
            {pendingQuotes.map((quote) => (
              <Link
                key={quote.id}
                prefetch={false} href={`/vendor/rfqs/${quote.quotation_request_id}`}
                className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card transition-colors hover:border-forest/30 hover:bg-cream/30 active:bg-cream sm:p-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-medium text-forest-deep">
                      {quote.quotation_requests?.title ||
                        "Catering Request"}
                    </p>

                    {quote.event_item_id && (
                      <span className="rounded-full bg-forest-soft px-2 py-0.5 text-[9px] font-medium text-forest">
                        Item-wise
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-muted">
                    {quote.quotation_requests?.event_date ||
                      "Date not specified"}
                    {" • "}
                    {formatBDT(Number(quote.total_amount || 0))}
                  </p>

                  <span className="mt-2 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-medium capitalize text-amber-800">
                    {String(quote.status || "").replace(/_/g, " ")}
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-9">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-forest-deep">
              Accepted Quotations
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Quotations accepted by customers.
            </p>
          </div>

          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            {acceptedQuotes.length}
          </span>
        </div>

        {acceptedQuotes.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No accepted quotations yet"
            description="When customers accept your offers, their status will appear here."
            href="/vendor/dashboard"
            action="View opportunities"
          />
        ) : (
          <div className="mt-3 space-y-3">
            {acceptedQuotes.map((quote) => (
              <Link
                key={quote.id}
                prefetch={false} href={`/vendor/rfqs/${quote.quotation_request_id}`}
                className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-card transition-colors hover:bg-emerald-50/40 sm:p-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-forest-deep">
                    {quote.quotation_requests?.title ||
                      "Catering Request"}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {quote.quotation_requests?.event_date ||
                      "Date not specified"}
                    {" • "}
                    {formatBDT(Number(quote.total_amount || 0))}
                  </p>

                  <span className="mt-2 inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-medium text-emerald-800">
                    Accepted
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {rejectedQuotes.length > 0 && (
        <section className="mt-9">
          <h2 className="text-lg font-semibold text-forest-deep">
            Other quotation outcomes
          </h2>

          <p className="mt-1 text-xs text-muted">
            {rejectedQuotes.length} quotation
            {rejectedQuotes.length === 1 ? "" : "s"} rejected by customers.
          </p>
        </section>
      )}

      <div className="mt-9 flex items-center justify-center gap-2 text-center text-[10px] text-muted">
        <ClipboardList className="h-3.5 w-3.5" />
        Showing your latest 100 orders and 100 quotations.
      </div>
    </main>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: number;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-charcoal/10 bg-white p-3.5 shadow-card sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium leading-4 text-muted">
          {label}
        </span>
        <Icon className="h-4 w-4 shrink-0 text-forest" />
      </div>

      <p className="mt-2 text-2xl font-bold tabular-nums text-forest-deep">
        {value}
      </p>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  href,
  action,
}: {
  icon: any;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="mt-3 rounded-2xl border border-dashed border-charcoal/20 bg-white px-5 py-7 text-center">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-cream text-forest">
        <Icon className="h-5 w-5" />
      </div>

      <h3 className="mt-3 text-sm font-semibold text-forest-deep">
        {title}
      </h3>

      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted">
        {description}
      </p>

      <Link
        href={href}
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-forest-deep"
      >
        {action}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
