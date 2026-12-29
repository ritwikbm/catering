
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  MapPin,
  Users,
  Clock,
  ArrowRight,
  Filter,
  Sparkles,
  Send,
  CalendarDays,
  ClipboardList,
  BadgeCheck,
  Search,
  BriefcaseBusiness,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function VendorDashboardPage({
  searchParams,
}: {
  searchParams?: any;
}) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const tab = String(sp?.tab || "new") === "applied" ? "applied" : "new";

  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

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
      <main className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center px-4 py-10">
        <div className="w-full rounded-[22px] border border-[#EEE7DE] bg-white p-6 text-center shadow-[0_12px_35px_rgba(38,58,48,0.05)] sm:rounded-[26px] sm:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F0F5F0] text-[#365B45]">
            <BriefcaseBusiness className="h-6 w-6" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-[#263A30] sm:text-2xl">
            Set up your business
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-[#89847C]">
            Complete your vendor onboarding to create your business profile and
            start receiving catering opportunities.
          </p>

          <Link
            href="/vendor/onboarding"
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#263A30] px-5 py-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#1B3026] active:scale-[0.98]"
          >
            Complete onboarding
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    );
  }

  const vendorId = String(vm.vendor_id);
  const vendor: any = vm.vendors || {};
  const isVerified = String(vendor.status || "") === "verified";

  const [
    { data: quotesRaw, error: quotesError },
    { data: invitedRaw, error: invitedError },
    { data: publicRaw, error: publicError },
    { data: viewedRaw, error: viewedError },
  ] = await Promise.all([
    supabase
      .from("quotations")
      .select(
        "id, quotation_request_id, event_item_id, status, total_amount, created_at, notes"
      )
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false }),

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
      .limit(100),

    supabase
      .from("vendor_request_views")
      .select("quotation_request_id")
      .eq("vendor_id", vendorId),
  ]);

  if (quotesError || invitedError || publicError || viewedError) {
    console.error("Vendor opportunity feed query failed:", {
      quotesError: quotesError?.message,
      invitedError: invitedError?.message,
      publicError: publicError?.message,
      viewedError: viewedError?.message,
    });
  }

  // Keep every quotation belonging to a request.
  // Item-wise events can have multiple quotations from one vendor.
  const quoteMap = new Map<string, any[]>();

  ((quotesRaw ?? []) as any[]).forEach((quote) => {
    if (!quote?.quotation_request_id) return;

    const requestId = String(quote.quotation_request_id);
    const existing = quoteMap.get(requestId) || [];

    existing.push(quote);
    quoteMap.set(requestId, existing);
  });

  const allRequests = new Map<string, any>();

  ((invitedRaw ?? []) as any[]).forEach((recipient) => {
    const request = recipient?.quotation_requests;

    if (request?.id) {
      allRequests.set(String(request.id), {
        ...request,
        isInvited: true,
      });
    }
  });

  ((publicRaw ?? []) as any[]).forEach((request) => {
    if (request?.id && !allRequests.has(String(request.id))) {
      allRequests.set(String(request.id), {
        ...request,
        isInvited: false,
      });
    }
  });

  const requestRows: any[] = Array.from(allRequests.values());
  const viewedRequestIds = new Set(
    ((viewedRaw ?? []) as any[])
      .map((row) => String(row.quotation_request_id))
      .filter(Boolean)
  );

  const requestIds = requestRows.map((request) =>
    String(request.id)
  );

  const eventIds = Array.from(
    new Set(
      requestRows
        .map((request) => request.event_id)
        .filter(Boolean)
        .map((eventId) => String(eventId))
    )
  );

  // Load procurement structures and item eligibility.
  const [eventResult, itemResult] = await Promise.all([
    eventIds.length
      ? supabase
          .from("events")
          .select("id, procurement_structure")
          .in("id", eventIds)
      : Promise.resolve({ data: [], error: null }),

    requestIds.length
      ? supabase
          .from("event_items")
          .select(
            "id, quotation_request_id, status, eligible_vendor_types"
          )
          .in("quotation_request_id", requestIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (eventResult.error || itemResult.error) {
    console.error("Vendor opportunity eligibility lookup failed:", {
      eventsError: eventResult.error?.message,
      itemsError: itemResult.error?.message,
    });
  }

  const procurementByEvent = new Map<string, string>();

  ((eventResult.data ?? []) as any[]).forEach((event) => {
    if (event?.id) {
      procurementByEvent.set(
        String(event.id),
        String(event.procurement_structure || "")
      );
    }
  });

  const itemsByRequest = new Map<string, any[]>();

  ((itemResult.data ?? []) as any[]).forEach((item) => {
    if (!item?.quotation_request_id) return;

    const requestId = String(item.quotation_request_id);
    const current = itemsByRequest.get(requestId) || [];

    current.push(item);
    itemsByRequest.set(requestId, current);
  });

  const vendorType = String(vendor.business_type || "").trim();

  const vendorCats = (
    Array.isArray(vendor.service_categories)
      ? vendor.service_categories
      : []
  )
    .map((category: unknown) =>
      String(category).trim().toLowerCase()
    )
    .filter(Boolean);

  const vendorCity = String(vendor.city || "").toLowerCase();
  const vendorDistrict = String(vendor.district || "").toLowerCase();

  const score = (request: any): number => {
    let value = 0;

    if (request?.isInvited) value += 1000;

    const requestType = String(
      request?.event_type || ""
    ).toLowerCase();

    const requestTitle = String(
      request?.title || ""
    ).toLowerCase();

    if (
      requestType &&
      vendorCats.some(
        (category) =>
          category.includes(requestType) ||
          requestType.includes(category)
      )
    ) {
      value += 100;
    } else if (
      requestTitle &&
      vendorCats.some((category) =>
        requestTitle.includes(category)
      )
    ) {
      value += 60;
    }

    const requestLocation = String(
      request?.event_location || ""
    ).toLowerCase();

    if (vendorCity && requestLocation.includes(vendorCity)) {
      value += 50;
    }

    if (vendorDistrict && requestLocation.includes(vendorDistrict)) {
      value += 30;
    }

    return value;
  };

  const enrichedRequests = requestRows.map((request) => {
    const requestId = String(request.id);

    const quotes = quoteMap.get(requestId) || [];
    const requestItems = itemsByRequest.get(requestId) || [];

    const hasEvent = Boolean(request.event_id);

    const eventKey = hasEvent
      ? String(request.event_id)
      : "";

    const eventStructureKnown =
      !hasEvent || procurementByEvent.has(eventKey);

    const procurementStructure = hasEvent
      ? procurementByEvent.get(eventKey) || ""
      : "";

    const isItemWise =
      procurementStructure === "item_wise";

    // Only open items eligible for this vendor are opportunities.
    const eligibleOpenItems = isItemWise
      ? requestItems.filter((item) => {
          if (
            String(item.status || "").toLowerCase() !== "open"
          ) {
            return false;
          }

          const eligibleTypes = Array.isArray(
            item.eligible_vendor_types
          )
            ? item.eligible_vendor_types.map((type: unknown) =>
                String(type)
              )
            : [];

          return (
            eligibleTypes.length === 0 ||
            eligibleTypes.includes(vendorType)
          );
        })
      : [];

    const quotedItemIds = new Set(
      quotes
        .filter((quote) => quote.event_item_id)
        .map((quote) => String(quote.event_item_id))
    );

    const remainingEligibleItems = eligibleOpenItems.filter(
      (item) => !quotedItemIds.has(String(item.id))
    );

    const hasRequestLevelQuote = quotes.some(
      (quote) => !quote.event_item_id
    );

    const hasApplied = quotes.length > 0;

    const hasNewOpportunity = !eventStructureKnown
      ? false
      : isItemWise
        ? remainingEligibleItems.length > 0
        : !hasRequestLevelQuote &&
          String(request.status || "").toLowerCase() === "open";

    return {
      ...request,
      quotes,
      latestQuote: quotes[0] || null,
      isItemWise,
      hasApplied,
      hasViewed: viewedRequestIds.has(requestId),
      hasNewOpportunity,
      availableItemCount: remainingEligibleItems.length,
    };
  });

  // A partially quoted item-wise request belongs in BOTH tabs.
  const newList = enrichedRequests
    .filter(
      (request) =>
        String(request.status || "").toLowerCase() === "open" &&
        request.hasNewOpportunity &&
        (!request.hasViewed ||
          (request.isItemWise &&
            request.hasApplied &&
            request.availableItemCount > 0))
    )
    .sort((a, b) => score(b) - score(a));

  const appliedList = enrichedRequests
    .filter((request) => request.hasApplied)
    .sort(
      (a, b) =>
        new Date(b.latestQuote?.created_at || 0).getTime() -
        new Date(a.latestQuote?.created_at || 0).getTime()
    );

  const activeList =
    tab === "applied" ? appliedList : newList;

  // Resolve one customer-supplied reference image per visible opportunity.
  // Only sign paths scoped to this request's customer/request folder.
  const requestsWithCoverPhotos = await Promise.all(
    activeList.map(async (request: any) => {
      let attachmentPaths: string[] = [];
      const raw = request.attachment_path;

      if (typeof raw === "string" && raw.trim()) {
        try {
          const parsed = JSON.parse(raw);
          attachmentPaths = Array.isArray(parsed)
            ? parsed.filter((value): value is string => typeof value === "string")
            : typeof parsed === "string"
              ? [parsed]
              : [];
        } catch {
          attachmentPaths = [raw.trim()];
        }
      }

      const prefix = `${request.customer_id}/${request.id}/`;
      const coverPath = attachmentPaths.find(
        (value) => value.startsWith(prefix)
      );

      if (!coverPath) return { ...request, coverPhotoUrl: null };

      const { data, error } = await supabase.storage
        .from("quotation-attachments")
        .createSignedUrl(coverPath, 60 * 10);

      return {
        ...request,
        coverPhotoUrl: !error && data?.signedUrl ? data.signedUrl : null,
      };
    })
  );

  const businessName =
    vendor.business_name || "Your business";

  const location = [vendor.city, vendor.district]
    .filter(Boolean)
    .filter(
      (value: string, index: number, array: string[]) =>
        array.findIndex(
          (item) => item.toLowerCase() === value.toLowerCase()
        ) === index
    )
    .join(", ");

  return (
    <main className="mx-auto w-full max-w-[1180px] space-y-6 pb-5 sm:space-y-8">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-[22px] bg-[#263A30] px-5 py-7 text-white shadow-[0_12px_35px_rgba(38,58,48,0.12)] sm:rounded-[26px] sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-48 w-48 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -bottom-24 right-32 h-48 w-48 rounded-full bg-[#B96748]/20 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end sm:gap-6">
          <div className="min-w-0">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8C5A8]">
              <BriefcaseBusiness className="h-3.5 w-3.5" />
              Business workspace
            </div>

            <h1 className="break-words text-[26px] font-semibold leading-tight tracking-[-0.045em] sm:text-[36px]">
              {businessName}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-white/65 sm:text-xs">
              {location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {location}
                </span>
              )}

              <span className="inline-flex items-center gap-1.5">
                {isVerified ? (
                  <>
                    <BadgeCheck className="h-3.5 w-3.5 text-[#A8D5B3]" />
                    Verified business
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5 text-[#E8C5A8]" />
                    Verification pending
                  </>
                )}
              </span>
            </div>

            <p className="mt-4 max-w-lg text-[13px] leading-6 text-white/65 sm:text-sm">
              Discover catering requests, connect with customers and send
              quotations for opportunities that match your business.
            </p>
          </div>

          <Link
            href="/vendor/dashboard?tab=new"
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E8C5A8] px-5 py-3 text-[13px] font-semibold text-[#263A30] transition-colors hover:bg-[#F0D4BD] active:scale-[0.98] sm:w-auto"
          >
            <Search className="h-4 w-4" />
            Discover requests
          </Link>
        </div>
      </section>

      {/* Verification notice */}
      {!isVerified && (
        <section className="flex flex-col gap-3 rounded-[18px] border border-[#E9D5B5] bg-[#FFF9EF] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F7EBD5] text-[#9B6B2F]">
              <Clock className="h-[17px] w-[17px]" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#765326]">
                Business verification required
              </p>

              <p className="mt-1 text-xs leading-5 text-[#96784F]">
                Your current status is{" "}
                <strong>
                  {String(vendor.status || "pending").replace(/_/g, " ")}
                </strong>
                . You can explore opportunities, but you cannot submit
                quotations until your business is verified.
              </p>
            </div>
          </div>

          <Link
            href="/vendor/onboarding"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#E5CDA9] px-3 text-xs font-semibold text-[#765326] transition-colors hover:bg-[#F7EBD5]"
          >
            View verification
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* Opportunity feed */}
      <section>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B96748]">
            OPPORTUNITY FEED
          </p>

          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#263A30] sm:text-[23px]">
            Find your next opportunity
          </h2>

          <p className="mt-1 text-[13px] leading-5 text-[#89847C]">
            Requests from customers looking for catering businesses.
          </p>
        </div>

        <Link
          href="/vendor/dashboard?tab=new"
          className="mb-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#EEE7DE] bg-white px-3.5 py-2 text-xs font-medium text-[#68665F] transition-colors hover:border-[#D8C6B4] hover:bg-[#FAF7F2] active:bg-[#F6F1EA] sm:hidden"
        >
          <Filter className="h-3.5 w-3.5" />
          Browse all requests
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>

        <div className="flex items-center justify-between gap-3 border-b border-[#EEE7DE]">
          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            <Link
              href="/vendor/dashboard?tab=new"
              className={`relative inline-flex min-h-12 shrink-0 items-center gap-2 px-3 text-[12px] font-semibold transition-colors sm:px-4 sm:text-[13px] ${
                tab === "new"
                  ? "text-[#263A30]"
                  : "text-[#969087] hover:text-[#514F49]"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              New

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  tab === "new"
                    ? "bg-[#EAF0EA] text-[#365B45]"
                    : "bg-[#F3F0EB] text-[#89847C]"
                }`}
              >
                {newList.length}
              </span>

              {tab === "new" && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-[#365B45]" />
              )}
            </Link>

            <Link
              href="/vendor/dashboard?tab=applied"
              className={`relative inline-flex min-h-12 shrink-0 items-center gap-2 px-3 text-[12px] font-semibold transition-colors sm:px-4 sm:text-[13px] ${
                tab === "applied"
                  ? "text-[#263A30]"
                  : "text-[#969087] hover:text-[#514F49]"
              }`}
            >
              <Send className="h-4 w-4" />
              Applied

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  tab === "applied"
                    ? "bg-[#EAF0EA] text-[#365B45]"
                    : "bg-[#F3F0EB] text-[#89847C]"
                }`}
              >
                {appliedList.length}
              </span>

              {tab === "applied" && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-[#365B45]" />
              )}
            </Link>
          </nav>

          <Link
            href="/vendor/dashboard?tab=new"
            className="hidden min-h-9 shrink-0 items-center gap-2 rounded-xl border border-[#EEE7DE] bg-white px-3 text-xs font-medium text-[#68665F] transition-colors hover:border-[#D8C6B4] hover:bg-[#FAF7F2] sm:inline-flex"
          >
            <Filter className="h-3.5 w-3.5" />
            Browse all
          </Link>
        </div>
      </section>

      {/* Request cards */}
      {activeList.length === 0 ? (
        <section className="rounded-[20px] border border-dashed border-[#DED5C9] bg-white px-5 py-10 text-center sm:rounded-[22px] sm:px-6 sm:py-12">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F6F1EA] text-[#B96748]">
            {tab === "new" ? (
              <Search className="h-5 w-5" />
            ) : (
              <ClipboardList className="h-5 w-5" />
            )}
          </div>

          <h3 className="mt-4 text-[15px] font-semibold text-[#263A30] sm:text-base">
            {tab === "new"
              ? "No new opportunities right now"
              : "You haven't applied to any requests yet"}
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-[#89847C]">
            {tab === "new"
              ? "New customer requests will appear here when they become available to your business."
              : "When you submit quotations for customer requests, you can track them here."}
          </p>

          <Link
            href="/vendor/dashboard?tab=new"
            className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#263A30] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3026] active:scale-[0.98]"
          >
            Explore requests
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : (
        <div className="grid gap-3.5 xl:grid-cols-2 sm:gap-4">
          {requestsWithCoverPhotos.map((request: any) => {
            const quotes: any[] = request.quotes || [];
            const quote = request.latestQuote;
            const quoteCount = quotes.length;

            return (
              <Link
                key={String(request.id)}
                href={`/vendor/rfqs/${request.id}`}
                className="group flex min-w-0 flex-col rounded-[19px] border border-[#EEE7DE] bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D8C6B4] hover:shadow-[0_12px_30px_rgba(38,58,48,0.07)] active:bg-[#FCFAF7] sm:rounded-[21px] sm:p-6"
              >
                {request.coverPhotoUrl && (
                  <div className="-mx-4 -mt-4 mb-4 overflow-hidden rounded-t-[18px] sm:-mx-6 sm:-mt-6 sm:rounded-t-[21px]">
                    <img
                      src={request.coverPhotoUrl}
                      alt="Customer reference for this catering request"
                      className="aspect-[16/7] w-full object-cover"
                    />
                  </div>
                )}

                {/* Card heading */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {request.isInvited ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E5] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#9B6634]">
                          <Sparkles className="h-3 w-3" />
                          Direct invitation
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#F0F5F0] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#52735A]">
                          Public request
                        </span>
                      )}
                    </div>

                    <h3 className="break-words text-[15px] font-semibold leading-snug tracking-tight text-[#263A30] transition-colors group-hover:text-[#A45D41] sm:text-[16px]">
                      {request.title ||
                        `${request.event_type || "Catering"} request`}
                    </h3>

                    {request.event_type && (
                      <p className="mt-1 text-[11px] text-[#89847C]">
                        {request.event_type}
                      </p>
                    )}
                  </div>

                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F6F1EA] text-[#B96748] transition-colors group-hover:bg-[#F1E5D9]">
                    <ClipboardList className="h-[18px] w-[18px]" />
                  </span>
                </div>

                {/* Request details */}
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FCFAF7] p-3 sm:mt-5 sm:p-3.5">
                  {request.event_date && (
                    <div className="flex min-w-0 items-start gap-2">
                      <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B96748]" />
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#A69D91]">
                          Event date
                        </p>
                        <p className="mt-1 truncate text-[11px] font-medium text-[#514F49]">
                          {request.event_date}
                        </p>
                      </div>
                    </div>
                  )}

                  {request.guest_count && (
                    <div className="flex min-w-0 items-start gap-2">
                      <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B96748]" />
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#A69D91]">
                          Guests
                        </p>
                        <p className="mt-1 truncate text-[11px] font-medium text-[#514F49]">
                          {request.guest_count} people
                        </p>
                      </div>
                    </div>
                  )}

                  {request.event_location && (
                    <div className="col-span-2 flex min-w-0 items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B96748]" />
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#A69D91]">
                          Location
                        </p>
                        <p className="mt-1 break-words text-[11px] font-medium text-[#514F49]">
                          {request.event_location}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional information */}
                {request.additional_instructions && (
                  <p className="mt-4 line-clamp-2 text-xs leading-[1.7] text-[#77746E]">
                    {request.additional_instructions}
                  </p>
                )}

                {/* Budget */}
                {(request.budget_min || request.budget_max) && (
                  <div className="mt-4">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#A69D91]">
                      Customer budget
                    </p>
                    <p className="mt-1 text-[13px] font-semibold text-[#263A30]">
                      {request.budget_min
                        ? formatBDT(Number(request.budget_min))
                        : "Not specified"}
                      {" – "}
                      {request.budget_max
                        ? formatBDT(Number(request.budget_max))
                        : "Not specified"}
                    </p>
                  </div>
                )}

                {/* Applied quotation information */}
                {quote && (
                  <div className="mt-4 rounded-xl border border-[#EEE7DE] px-3.5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#A69D91]">
                          Your quotation
                        </p>

                        <p className="mt-1 text-xs font-semibold text-[#263A30]">
                          {quote.total_amount != null
                            ? formatBDT(Number(quote.total_amount))
                            : "Amount not available"}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          String(quote.status || "").toLowerCase() ===
                          "accepted"
                            ? "bg-[#E8F3EA] text-[#376747]"
                            : String(quote.status || "").toLowerCase() ===
                                "rejected"
                              ? "bg-[#FBEAEA] text-[#A44444]"
                              : "bg-[#F6F1EA] text-[#8B684C]"
                        }`}
                      >
                        {String(quote.status || "sent").replace(/_/g, " ")}
                      </span>
                    </div>

                    {quoteCount > 1 && (
                      <p className="mt-2 border-t border-[#F0EBE4] pt-2 text-[10px] text-[#89847C]">
                        {quoteCount} quotations submitted for this request
                      </p>
                    )}
                  </div>
                )}

                {/* Card footer */}
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#F0EBE4] pt-4 mt-4">
                  <span className="min-w-0 text-[10px] leading-4 text-[#A69D91]">
                    {tab === "new" &&
                    request.isItemWise &&
                    request.quotes.length > 0
                      ? `${request.availableItemCount} eligible item${
                          request.availableItemCount === 1 ? "" : "s"
                        } still available to quote`
                      : request.isInvited
                        ? "Sent directly to your business"
                        : "Available to eligible businesses"}
                  </span>

                  {tab === "new" ? (
                    isVerified ? (
                      <span className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl bg-[#263A30] px-3.5 py-2 text-[10px] font-semibold text-white transition-colors group-hover:bg-[#1B3026] sm:text-[11px]">
                        <Send className="h-3.5 w-3.5" />
                        {request.isItemWise && request.quotes.length > 0
                          ? "Quote remaining items"
                          : "View & quote"}
                      </span>
                    ) : (
                      <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#E9D5B5] bg-[#FFF9EF] px-3 py-2 text-[10px] font-semibold text-[#8B684C]">
                        Verify to quote
                      </span>
                    )
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[#A45D41] sm:text-[11px]">
                      View quotation
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-center gap-2 pb-2 pt-1 text-center text-[10px] leading-5 text-[#A69D91] sm:text-[11px]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Your opportunity feed is updated as customer requests become available.
      </div>
    </main>
  );
}
