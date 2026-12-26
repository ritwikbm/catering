import Link from "next/link";
import { redirect } from "next/navigation";
import { MapPin, Users, Clock, ArrowRight, Filter, Sparkles, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function VendorDashboardPage({
  searchParams,
}: {
  searchParams?: any;
}) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const tab = String(sp?.tab || "new");

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vmRaw } = await supabase
    .from("vendor_members")
    .select(
      "vendor_id, vendors(id, business_name, status, city, district, business_type, service_categories)"
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  const vm = vmRaw as any;

  if (!vm?.vendor_id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Vendor Dashboard</h1>
        <p className="mt-2 text-sm text-muted">
          Complete your vendor onboarding to start receiving opportunities.
        </p>
        <Link
          href="/vendor/onboarding"
          className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white"
        >
          Complete Onboarding
        </Link>
      </div>
    );
  }

  const vendorId = String(vm.vendor_id);
  const vendor: any = vm.vendors || {};
  const isVerified = String(vendor.status || "") === "verified";

  const [{ data: quotesRaw }, { data: invitedRaw }, { data: publicRaw }] =
    await Promise.all([
      supabase
        .from("quotations")
        .select("quotation_request_id, status, total_amount, created_at, notes")
        .eq("vendor_id", vendorId),
      supabase
        .from("quotation_recipients")
        .select("quotation_request_id, quotation_requests(*)")
        .eq("vendor_id", vendorId),
      supabase
        .from("quotation_requests")
        .select("*")
        .eq("is_public", true)
        .eq("status", "open")
        .order("event_date", { ascending: true })
        .limit(50),
    ]);

  const quoteMap = new Map<string, any>();
  ((quotesRaw ?? []) as any[]).forEach((q) => {
    if (q?.quotation_request_id) quoteMap.set(String(q.quotation_request_id), q);
  });

  const allRequests = new Map<string, any>();
  ((invitedRaw ?? []) as any[]).forEach((r) => {
    const req = r?.quotation_requests;
    if (req?.id) allRequests.set(String(req.id), { ...req, isInvited: true });
  });
  ((publicRaw ?? []) as any[]).forEach((req) => {
    if (req?.id && !allRequests.has(String(req.id))) {
      allRequests.set(String(req.id), { ...req, isInvited: false });
    }
  });

  const vendorCats = (
    Array.isArray(vendor.service_categories) ? vendor.service_categories : []
  )
    .join(" ")
    .toLowerCase();
  const vendorType = String(vendor.business_type || "").toLowerCase();
  const vendorCity = String(vendor.city || "").toLowerCase();
  const vendorDistrict = String(vendor.district || "").toLowerCase();

  const score = (r: any): number => {
    let s = 0;
    if (r?.isInvited) s += 1000;
    const reqType = String(r?.event_type || "").toLowerCase();
    const reqTitle = String(r?.title || "").toLowerCase();
    if (vendorCats && (vendorCats.includes(reqType) || reqTitle.includes(vendorType))) {
      s += 100;
    }
    const reqLoc = String(r?.event_location || "").toLowerCase();
    if (vendorCity && reqLoc.includes(vendorCity)) s += 50;
    if (vendorDistrict && reqLoc.includes(vendorDistrict)) s += 30;
    return s;
  };

  const allList: any[] = Array.from(allRequests.values());
  const newList = allList
    .filter((r) => !quoteMap.has(String(r.id)))
    .sort((a, b) => score(b) - score(a));

  const appliedList = allList
    .filter((r) => quoteMap.has(String(r.id)))
    .map((r) => ({ ...r, quote: quoteMap.get(String(r.id)) }))
    .sort(
      (a, b) =>
        new Date(b.quote?.created_at || 0).getTime() -
        new Date(a.quote?.created_at || 0).getTime()
    );

  const activeList: any[] = tab === "applied" ? appliedList : newList;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-forest-deep md:text-2xl">
            Opportunities
          </h1>
          <p className="text-xs text-muted">{vendor.business_name || ""}</p>
        </div>
        <Link
          href="/vendor/rfqs"
          className="inline-flex items-center gap-1 rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <Filter className="h-3.5 w-3.5" /> Discover
        </Link>
      </div>

      {!isVerified && (
        <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          Verification <strong>{String(vendor.status || "").replace(/_/g, " ")}</strong>.
          You can browse opportunities but cannot submit quotations yet.{" "}
          <Link href="/vendor/onboarding" className="font-medium underline">
            View status
          </Link>
        </div>
      )}

      <div className="mt-4 flex gap-2 border-b border-charcoal/10">
        <Link
          href="/vendor/dashboard?tab=new"
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
            tab === "new" ? "border-forest text-forest" : "border-transparent text-muted"
          }`}
        >
          New
          <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">
            {newList.length}
          </span>
        </Link>
        <Link
          href="/vendor/dashboard?tab=applied"
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
            tab === "applied" ? "border-forest text-forest" : "border-transparent text-muted"
          }`}
        >
          Applied
          <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">
            {appliedList.length}
          </span>
        </Link>
      </div>

      {activeList.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-6 text-center text-sm text-muted shadow-card">
          {tab === "new"
            ? "No new opportunities right now. Check back soon."
            : "You haven't applied to any opportunities yet."}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {activeList.map((r: any) => {
            const quote = r.quote;
            return (
              <Link
                key={String(r.id)}
                href={`/vendor/rfqs/${r.id}`}
                className="block rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-semibold text-forest-deep">
                        {r.title || `${r.event_type || "Catering"} request`}
                      </h3>
                      {r.isInvited && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                          <Sparkles className="h-3 w-3" /> Direct
                        </span>
                      )}
                    </div>
                    {r.event_type && (
                      <p className="mt-0.5 text-xs text-muted">{r.event_type}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                      {r.event_date && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {r.event_date}
                        </span>
                      )}
                      {r.guest_count && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {r.guest_count} guests
                        </span>
                      )}
                      {r.event_location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {r.event_location}
                        </span>
                      )}
                    </div>
                    {r.additional_instructions && (
                      <p className="mt-2 text-xs text-charcoal line-clamp-2">
                        {r.additional_instructions}
                      </p>
                    )}
                    {(r.budget_min || r.budget_max) && (
                      <p className="mt-1 text-xs text-muted">
                        Budget: {r.budget_min ? formatBDT(Number(r.budget_min)) : "—"} –{" "}
                        {r.budget_max ? formatBDT(Number(r.budget_max)) : "—"}
                      </p>
                    )}
                    {quote && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`rounded-full px-2 py-0.5 font-medium ${
                            String(quote.status || "").toLowerCase() === "accepted"
                              ? "bg-emerald-100 text-emerald-800"
                              : String(quote.status || "").toLowerCase() === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-cream text-forest"
                          }`}
                        >
                          Quote: {String(quote.status || "sent").replace(/_/g, " ")}
                        </span>
                        {quote.total_amount && (
                          <span className="font-semibold text-forest">
                            {formatBDT(Number(quote.total_amount))}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {!quote && isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-forest px-3 py-1.5 text-[11px] font-medium text-white">
                        <Send className="h-3 w-3" /> Quote
                      </span>
                    ) : !quote && !isVerified ? (
                      <span className="rounded-xl border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-800">
                        Verify to bid
                      </span>
                    ) : (
                      <ArrowRight className="h-4 w-4 text-muted" />
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}