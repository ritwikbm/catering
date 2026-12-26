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
  const supabase: any = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/quote");

  const { data: vendorsRaw } = await supabase
    .from("vendors")
    .select("id, business_name, city, district")
    .eq("status", "verified")
    .order("business_name");

  const vendors: any[] = (vendorsRaw ?? []) as any[];

  const mode = String(sp?.mode || "").trim();
  const preselectedVendorId = sp?.vendor ? String(sp.vendor) : undefined;
  const preselectedPackageId = sp?.package ? String(sp.package) : undefined;

  const activeMode =
    mode === "direct" || preselectedVendorId
      ? "direct"
      : mode === "public"
      ? "public"
      : "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-forest-deep">
        Get Catering Offers
      </h1>
      <p className="mt-2 text-sm text-muted">
        Choose the easiest way to get the food you need for your event.
      </p>

      {/* 3 clear customer-first options */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          href="/caterers"
          className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40 transition"
        >
          <Search className="h-5 w-5 text-forest" />
          <p className="mt-3 font-semibold text-forest-deep">
            Browse menus & order
          </p>
          <p className="mt-1 text-xs text-muted">
            Explore catering menus, choose your favourite food, and place an order.
          </p>
        </Link>

        <Link
          href="/quote?mode=direct"
          className={`rounded-2xl border p-5 shadow-card transition ${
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
            Tell one caterer what you need. They will prepare a quotation for you.
          </p>
        </Link>

        <Link
          href="/quote?mode=public"
          className={`rounded-2xl border p-5 shadow-card transition ${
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
            Tell us about your event and receive offers from catering businesses.
          </p>
        </Link>
      </div>

      {!activeMode ? (
        <div className="mt-8 rounded-2xl border border-charcoal/10 bg-cream/40 p-6 text-center text-sm text-muted">
          Pick one of the three options above to continue. You can change your
          mind at any time.
        </div>
      ) : (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-forest-deep">
              {activeMode === "direct"
                ? "Request a Custom Menu from One Caterer"
                : "Publish Your Event & Receive Offers"}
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
            preselectedVendorId={preselectedVendorId}
            preselectedPackageId={preselectedPackageId}
            defaultMode={
              activeMode === "direct" ? "direct_vendor" : "public_open"
            }
          />
        </div>
      )}
    </div>
  );
}