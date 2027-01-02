
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, UtensilsCrossed, Megaphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { QuoteForm } from "@/components/quote/quote-form";

export const dynamic = "force-dynamic";

export default async function QuotePage({
  searchParams,
}: {
  searchParams?: any;
}) {
  const sp = (await Promise.resolve(searchParams)) || {};

  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/quote");

  const [{ data: vendorsRaw }, { data: eventsRaw }] = await Promise.all([
    supabase
      .from("vendors")
      .select("id, business_name, slug, city, district")
      .eq("status", "verified")
      .order("business_name"),

    supabase
      .from("events")
      .select("id, event_name, event_date, event_code")
      .eq("customer_id", user.id)
      .order("event_date", { ascending: true })
      .limit(50),
  ]);

  const vendors: any[] = (vendorsRaw ?? []) as any[];
  const events: any[] = (eventsRaw ?? []) as any[];

  const mode = String(sp?.mode || "").trim();

  const preselectedVendorId = sp?.vendor
    ? String(sp.vendor)
    : undefined;

  const preselectedPackageId = sp?.package
    ? String(sp.package)
    : undefined;

  const preselectedEventId = sp?.event
    ? String(sp.event)
    : undefined;

  // Validate that a preselected Event belongs to this customer.
  const validEventId =
    preselectedEventId &&
    events.some((event) => event.id === preselectedEventId)
      ? preselectedEventId
      : undefined;

  const activeMode =
    mode === "direct" || preselectedVendorId
      ? "direct"
      : mode === "public"
        ? "public"
        : "";

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-6 sm:px-4 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight text-forest-deep sm:text-3xl">
        Get Catering Offers
      </h1>

      <p className="mt-2 text-sm text-muted">
        Choose the easiest way to get the food you need.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          href="/caterers"
          className="min-h-32 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card transition hover:border-forest/40 sm:min-h-28 sm:p-5"
        >
          <Search className="h-5 w-5 text-forest" />

          <p className="mt-3 font-semibold text-forest-deep">
            Browse menus & order
          </p>

          <p className="mt-1 text-xs text-muted">
            Explore menus, choose food and place an order.
          </p>
        </Link>

        <Link
          href="/quote?mode=direct"
          className={`min-h-32 rounded-2xl border p-4 shadow-card transition sm:min-h-28 sm:p-5 ${
            activeMode === "direct"
              ? "border-forest bg-forest-soft"
              : "border-charcoal/10 bg-white hover:border-forest/40"
          }`}
        >
          <UtensilsCrossed className="h-5 w-5 text-forest" />

          <p className="mt-3 font-semibold text-forest-deep">
            Request a custom menu
          </p>

          <p className="mt-1 text-xs text-muted">
            Tell one caterer what you need.
          </p>
        </Link>

        <Link
          href="/quote?mode=public"
          className={`min-h-32 rounded-2xl border p-4 shadow-card transition sm:min-h-28 sm:p-5 ${
            activeMode === "public"
              ? "border-forest bg-forest-soft"
              : "border-charcoal/10 bg-white hover:border-forest/40"
          }`}
        >
          <Megaphone className="h-5 w-5 text-forest" />

          <p className="mt-3 font-semibold text-forest-deep">
            Compare catering offers
          </p>

          <p className="mt-1 text-xs text-muted">
            Tell us what you need and receive offers.
          </p>
        </Link>
      </div>

      {!activeMode ? (
        <div className="mt-8 rounded-2xl border border-charcoal/10 bg-cream/40 p-4 text-center text-sm text-muted sm:p-6">
          Pick one of the three options above to continue.
        </div>
      ) : (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold leading-snug text-forest-deep sm:text-xl">
              {activeMode === "direct"
                ? "Request a Custom Menu from One Caterer"
                : "Get Offers from Multiple Caterers"}
            </h2>

            <Link
              href="/quote"
              className="text-xs text-emerald-700 underline"
            >
              Change option
            </Link>
          </div>

          <QuoteForm
            vendors={vendors}
            events={events}
            preselectedVendorId={preselectedVendorId}
            preselectedPackageId={preselectedPackageId}
            preselectedEventId={validEventId}
            defaultMode={
              activeMode === "direct"
                ? "direct_vendor"
                : "public_open"
            }
          />
        </div>
      )}
    </div>
  );
}
