import { requestQuoteMode } from "@/lib/request-quote-mode";
import { expiredOffer, marketDate } from "@/lib/quotation-validity";

import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Star,
  MapPin,
  ShieldCheck,
  MessageSquare,
  ExternalLink,
  Image as ImageIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";
import {
  respondToQuotationAction,
  closeRequestAction,
} from "@/lib/actions/quotation-response";

export const dynamic = "force-dynamic";

const ATTACHMENT_BUCKET = "quotation-attachments";
const SIGNED_URL_TTL = 60 * 10;

function getAttachmentPaths(value: unknown): string[] {
  if (typeof value !== "string" || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);

    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0
      );
    }

    if (typeof parsed === "string" && parsed.trim()) {
      return [parsed];
    }
  } catch {
    return [value.trim()];
  }

  return [];
}

async function getRequestPhotos(
  supabase: any,
  attachmentValue: unknown,
  customerId: string,
  requestId: string
): Promise<string[]> {
  const prefix = `${customerId}/${requestId}/`;

  const paths = getAttachmentPaths(attachmentValue).filter(
    (path) => path.startsWith(prefix)
  );

  if (!paths.length) return [];

  const results = await Promise.all(
    paths.map(async (path) => {
      const { data, error } = await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .createSignedUrl(path, SIGNED_URL_TTL);

      if (error || !data?.signedUrl) return null;
      return data.signedUrl as string;
    })
  );

  return results.filter(
    (url): url is string => typeof url === "string"
  );
}

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: any;
  searchParams?: any;
}) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");
  const sp = (await Promise.resolve(searchParams)) || {};

  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: requestRaw } = await supabase
    .from("quotation_requests")
    .select("*")
    .eq("id", id)
    .eq("customer_id", user.id)
    .maybeSingle();

  const request = requestRaw as any;
  if (!request) notFound();

  // The customer ownership check above happens before generating signed URLs.
  const referencePhotos = await getRequestPhotos(
    supabase,
    request.attachment_path,
    user.id,
    request.id
  );

  const [
    { data: qRaw, error: qRawError },
    { data: rRaw, error: rRawError },
    { data: eventRaw, error: eventRawError },
    { data: itemRaw, error: itemRawError },
  ] = await Promise.all([
    supabase
      .from("quotations")
      .select(
        "*, vendors(id, business_name, slug, city, district, status, years_experience, logo_url)"
      )
      .eq("quotation_request_id", id)
      .order("created_at", { ascending: false }),

    supabase
      .from("quotation_recipients")
      .select("vendor_id, status, vendors(business_name)")
      .eq("quotation_request_id", id),

    request.event_id
      ? supabase
          .from("events")
          .select("procurement_structure, procurement_state")
          .eq("id", request.event_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),

    request.event_id
      ? supabase
          .from("event_items")
          .select("*")
          .eq("event_id", request.event_id)
          .eq("quotation_request_id", id)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  const quoteMode = requestQuoteMode(request, eventRaw);
  if (qRawError || rRawError || eventRawError || itemRawError || quoteMode === null ||
      (quoteMode === "item_wise" && !itemRaw?.length)) {
    return <p role="alert" className="p-6">Could not load all event and quotation details. Reload before choosing an offer.</p>;
  }
  const today = marketDate();
  const quotations: any[] = (qRaw ?? []) as any[];
  const recipients: any[] = (rRaw ?? []) as any[];
  const event = eventRaw as any;
  const eventItems: any[] = (itemRaw ?? []) as any[];

  const isItemWise = quoteMode === "item_wise";

  const vendorIds = Array.from(
    new Set(quotations.map((q) => q.vendor_id).filter(Boolean))
  );

  const ratingsByVendor = new Map<
    string,
    { avg: number; count: number }
  >();

  const vendorUserMap = new Map<string, string>();
  const orderByQuotation = new Map<string, string>();

  if (vendorIds.length) {
    const acceptedIds = quotations
      .filter(
        (q) => String(q.status || "").toLowerCase() === "accepted"
      )
      .map((q) => q.id);

    const contactRowsPromise = Promise.all(
      vendorIds.map(async (vendorId: string) => {
        const { data, error } = await supabase.rpc(
          "get_verified_vendor_contact",
          { p_vendor_id: vendorId }
        );

        return {
          vendor_id: vendorId,
          user_id: error ? null : data,
        };
      })
    );

    const promises: any[] = [
      supabase
        .from("reviews")
        .select("vendor_id, rating")
        .in("vendor_id", vendorIds),
      contactRowsPromise,
    ];

    if (acceptedIds.length) {
      promises.push(
        supabase
          .from("orders")
          .select("id, quotation_id")
          .in("quotation_id", acceptedIds)
      );
    }

    const results = await Promise.all(promises);

    const revRaw = results[0]?.data;
    const vmRaw = results[1] as any[];
    const ordRaw = results[2]?.data;

    const grouped = new Map<string, number[]>();

    ((revRaw ?? []) as any[]).forEach((r) => {
      const key = String(r.vendor_id);
      const arr = grouped.get(key) ?? [];
      arr.push(Number(r.rating || 0));
      grouped.set(key, arr);
    });

    grouped.forEach((arr, key) => {
      ratingsByVendor.set(key, {
        avg: arr.reduce((a, b) => a + b, 0) / arr.length,
        count: arr.length,
      });
    });

    ((vmRaw ?? []) as any[]).forEach((m) => {
      if (
        m.vendor_id &&
        m.user_id &&
        !vendorUserMap.has(String(m.vendor_id))
      ) {
        vendorUserMap.set(String(m.vendor_id), String(m.user_id));
      }
    });

    ((ordRaw ?? []) as any[]).forEach((o) => {
      if (o.quotation_id && o.id) {
        orderByQuotation.set(
          String(o.quotation_id),
          String(o.id)
        );
      }
    });
  }

  const total = (q: any) =>
    Number(q?.total_amount ?? q?.grand_total ?? q?.amount ?? 0);

  const sort = String(sp?.sort || "recent");

  const sortQuotes = (list: any[]) =>
    [...list].sort((a, b) => {
      if (sort === "price_asc") return total(a) - total(b);
      if (sort === "price_desc") return total(b) - total(a);

      if (sort === "rating") {
        return (
          (ratingsByVendor.get(String(b.vendor_id))?.avg || 0) -
          (ratingsByVendor.get(String(a.vendor_id))?.avg || 0)
        );
      }

      return (
        new Date(b.created_at || 0).getTime() -
        new Date(a.created_at || 0).getTime()
      );
    });

  const requestLevelQuotes = sortQuotes(
    quotations.filter((q) => !q.event_item_id)
  );

  const getItemQuotes = (itemId: string) =>
    sortQuotes(
      quotations.filter(
        (q) => String(q.event_item_id || "") === String(itemId)
      )
    );

  const currentOffers = quotations.filter(q => q.status === "sent" && !expiredOffer(q.valid_until, today));
  const cheapest = currentOffers.length
    ? Math.min(...currentOffers.map(total))
    : 0;

  const highestRated = currentOffers.length
    ? currentOffers.reduce((best, q) => {
        const br =
          ratingsByVendor.get(String(best.vendor_id))?.avg || 0;
        const qr =
          ratingsByVendor.get(String(q.vendor_id))?.avg || 0;
        return qr > br ? q : best;
      }, currentOffers[0])
    : null;

  function QuoteCard({
    q,
    itemOpen = true,
  }: {
    q: any;
    itemOpen?: boolean;
  }) {
    const st = String(q.status || "sent").toLowerCase();

    const expired = st === "sent" && expiredOffer(q.valid_until, today);
    const canAct =
      !expired &&
      st === "sent" &&
      request.status === "open" &&
      itemOpen;

    const v = q.vendors || {};
    const vName = v.business_name || "Caterer";
    const rating = ratingsByVendor.get(String(q.vendor_id));
    const vUid = vendorUserMap.get(String(q.vendor_id));
    const amount = total(q);

    const comparableQuotes = currentOffers.filter(
      (candidate) =>
        String(candidate.event_item_id || "") ===
        String(q.event_item_id || "")
    );

    const comparableLowest = comparableQuotes.length
      ? Math.min(...comparableQuotes.map(total))
      : 0;

    const comparableHighestRated = comparableQuotes.length
      ? comparableQuotes.reduce((best, candidate) => {
          const bestRating =
            ratingsByVendor.get(String(best.vendor_id))?.avg || 0;
          const candidateRating =
            ratingsByVendor.get(String(candidate.vendor_id))?.avg || 0;
          return candidateRating > bestRating ? candidate : best;
        }, comparableQuotes[0])
      : null;

    const isCheapest =
      st === "sent" && !expired && comparableQuotes.length > 1 && amount === comparableLowest;

    const isVerified = v.status === "verified";

    const isHighestRated = Boolean(
      comparableHighestRated &&
        q.vendor_id === comparableHighestRated.vendor_id &&
        (rating?.count || 0) > 0 &&
        comparableQuotes.length > 1
    );

    const orderId = orderByQuotation.get(String(q.id));

    return (
      <div
        key={q.id}
        className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-card ${
          st === "accepted"
            ? "border-emerald-300"
            : "border-charcoal/10"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {v.logo_url ? (
              <img
                src={v.logo_url}
                alt={vName}
                className="h-12 w-12 rounded-xl border border-charcoal/10 object-cover"
              />
            ) : (
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-forest text-lg font-bold text-white">
                {vName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-semibold text-forest-deep">
                  {vName}
                </p>

                {isVerified && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </span>
                )}

                {isCheapest && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                    Lowest price
                  </span>
                )}

                {isHighestRated && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                    Top rated
                  </span>
                )}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted">
                {v.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {v.city}
                    {v.district ? `, ${v.district}` : ""}
                  </span>
                )}

                {rating && rating.count > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    {rating.avg.toFixed(1)} ({rating.count})
                  </span>
                )}

                {v.years_experience && (
                  <span>{v.years_experience}+ yrs</span>
                )}
              </div>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
              st === "accepted"
                ? "bg-emerald-100 text-emerald-800"
                : st === "rejected"
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-800"
            }`}
          >
            {st.replace(/_/g, " ")}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-baseline gap-2">
          <p className="text-2xl font-bold text-forest">
            {formatBDT(amount)}
          </p>
          <p className="text-xs text-muted">total offer</p>
        </div>

        {(q.notes || q.message) && (
          <p className="mt-2 whitespace-pre-line text-sm text-muted">
            {q.notes || q.message}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {expired && <p className="text-sm text-muted">Offer expired on {q.valid_until}</p>}
          {canAct && (
            <>
              <form action={respondToQuotationAction}>
                <input type="hidden" name="quotation_id" value={q.id} />
                <input type="hidden" name="request_id" value={request.id} />
                <input type="hidden" name="response" value="accept" />
                <button
                  type="submit"
                  className="min-h-11 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Accept & Create Order
                </button>
              </form>

              <form action={respondToQuotationAction}>
                <input type="hidden" name="quotation_id" value={q.id} />
                <input type="hidden" name="request_id" value={request.id} />
                <input type="hidden" name="response" value="reject" />
                <button
                  type="submit"
                  className="min-h-11 rounded-xl border border-charcoal/15 px-4 py-3 text-sm font-medium hover:bg-gray-50"
                >
                  Reject
                </button>
              </form>
            </>
          )}

          {!itemOpen && (
            <p className="text-xs text-muted">
              This item has already been awarded. No further offers can be accepted.
            </p>
          )}

          {vUid && (
            <Link
              prefetch={false} href={`/messages?with=${vUid}&request=${request.id}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-charcoal/15 px-4 py-2 text-xs font-medium hover:bg-gray-50"
            >
              <MessageSquare className="h-3 w-3" /> Message
            </Link>
          )}

          {v.slug && (
            <Link
              href={`/caterers/${v.slug}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-charcoal/15 px-4 py-2 text-xs font-medium hover:bg-gray-50"
            >
              <ExternalLink className="h-3 w-3" /> View Caterer
            </Link>
          )}

          {st === "accepted" && orderId && (
            <Link
              href={`/orders/${orderId}`}
              className="inline-flex min-h-11 items-center rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white"
            >
              Open Order
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-5 sm:px-4 sm:py-8">
      <BackLink href="/dashboard" label="Back to Dashboard" className="text-emerald-700" />

      {sp.responded === "accept" && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Quotation accepted. An order has been created and the caterer has been notified.
        </div>
      )}

      {sp.responded === "reject" && (
        <div className="mt-3 rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-sm text-muted">
          Quotation rejected.
        </div>
      )}

      {sp.closed && (
        <div className="mt-3 rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-sm text-muted">
          Request closed. No more offers will be accepted.
        </div>
      )}

      {sp.error === "quotation_expired" && <p role="alert">This offer has expired. Please choose a current quotation.</p>}
      {sp.error === "request_closed" && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This request is closed. No further quotation responses are allowed.
        </div>
      )}

      {sp.error === "quotation_unavailable" && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This quotation is no longer available for a response.
        </div>
      )}

      {sp.error === "quotation_update_failed" && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not reject this quotation. Please refresh and try again.
        </div>
      )}

      {sp.error === "close_failed" && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not close this request. Please refresh and try again.
        </div>
      )}

      {sp.error === "already_closed" && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This request is already closed.
        </div>
      )}

      {sp.error === "order_failed" && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not create the order. Please contact support.
        </div>
      )}

      {sp.error === "item_already_awarded" && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Another quotation has already been accepted for this item.
        </div>
      )}

      {sp.error === "invalid_amount" && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          The quotation amount is invalid.
        </div>
      )}

      <h1 className="mt-2 break-words text-xl font-semibold tracking-tight text-forest-deep sm:text-2xl">
        {request.title || "Catering Request"}
      </h1>

      <p className="mt-1 text-sm text-muted">
        {request.event_type} • {request.event_date}{" "}
        {request.event_time || ""} • {request.guest_count} guests •{" "}
        {request.event_location}
      </p>

      <p className="mt-1 text-xs text-muted">
        Status: {customerStatusLabel(request.status)}
      </p>

      {referencePhotos.length > 0 && (
        <section className="mt-5 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-forest" />
            <h2 className="font-semibold text-forest-deep">
              Reference photos
            </h2>
            <span className="text-xs text-muted">
              ({referencePhotos.length})
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {referencePhotos.map((url, index) => (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="group overflow-hidden rounded-xl border border-charcoal/10 bg-cream"
              >
                <img
                  src={url}
                  alt={`Request reference photo ${index + 1}`}
                  className="aspect-square w-full object-cover transition-transform group-hover:scale-[1.02]"
                />
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            Tap a photo to view it in full size.
          </p>
        </section>
      )}

      {request.additional_instructions && (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm shadow-card">
          <p className="text-xs font-medium text-muted">
            Your requirements
          </p>
          <p className="mt-1 whitespace-pre-line">
            {request.additional_instructions}
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="text-lg font-semibold text-forest-deep">
          {isItemWise
            ? `Item-wise Offers (${quotations.length})`
            : `Offers (${quotations.length})`}
        </h2>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {quotations.length > 1 && (
            <>
              <Link
                href={`/dashboard/requests/${request.id}?sort=price_asc`}
                className={`inline-flex min-h-11 items-center justify-center rounded-xl px-3 py-2 text-xs font-medium ${
                  sort === "price_asc"
                    ? "bg-forest text-white"
                    : "border border-charcoal/15 bg-white"
                }`}
              >
                Lowest price
              </Link>

              <Link
                href={`/dashboard/requests/${request.id}?sort=rating`}
                className={`inline-flex min-h-11 items-center justify-center rounded-xl px-3 py-2 text-xs font-medium ${
                  sort === "rating"
                    ? "bg-forest text-white"
                    : "border border-charcoal/15 bg-white"
                }`}
              >
                Highest rated
              </Link>

              <Link
                href={`/dashboard/requests/${request.id}?sort=recent`}
                className={`inline-flex min-h-11 items-center justify-center rounded-xl px-3 py-2 text-xs font-medium ${
                  sort === "recent"
                    ? "bg-forest text-white"
                    : "border border-charcoal/15 bg-white"
                }`}
              >
                Newest
              </Link>
            </>
          )}

          {request.status === "open" && (
            <form action={closeRequestAction}>
              <input type="hidden" name="request_id" value={request.id} />
              <button
                type="submit"
                className="min-h-11 rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-sm font-medium hover:bg-gray-50"
              >
                Close request
              </button>
            </form>
          )}
        </div>
      </div>

      {!isItemWise && currentOffers.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
          <span>
            Lowest:{" "}
            <strong className="text-forest">
              {formatBDT(cheapest)}
            </strong>
          </span>

          {highestRated &&
            (ratingsByVendor.get(String(highestRated.vendor_id))
              ?.count || 0) > 0 && (
              <span>
                Highest rated:{" "}
                <strong className="text-forest">
                  {highestRated.vendors?.business_name}
                </strong>{" "}
                (
                {ratingsByVendor
                  .get(String(highestRated.vendor_id))
                  ?.avg.toFixed(1)}
                ★)
              </span>
            )}
        </div>
      )}

      {quotations.length === 0 && (
        <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card sm:p-6">
          Your request is {request.is_public ? "published" : "sent"}.
          Waiting for caterers to send offers.

          {recipients.length > 0 && (
            <>
              {" "}
              Invited:{" "}
              {recipients
                .map((r) => r.vendors?.business_name)
                .filter(Boolean)
                .join(", ")}
            </>
          )}
        </div>
      )}

      {isItemWise ? (
        <div className="mt-4 space-y-6">
          {eventItems.map((item) => {
            const itemQuotes = getItemQuotes(item.id);
            const itemOpen = item.status === "open";

            return (
              <section
                key={item.id}
                className="rounded-2xl border border-charcoal/10 bg-cream/30 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-forest-deep">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      {item.quantity
                        ? `${item.quantity} ${item.unit || ""}`
                        : "Quantity TBD"}
                      {item.notes ? ` • ${item.notes}` : ""}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      itemOpen
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {itemOpen ? "Open for offers" : item.status}
                  </span>
                </div>

                {itemQuotes.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-charcoal/10 bg-white p-4 text-sm text-muted">
                    No offers for this item yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {itemQuotes.map((q) => (
                      <QuoteCard
                        key={q.id}
                        q={q}
                        itemOpen={itemOpen}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 space-y-4">
          {requestLevelQuotes.map((q) => (
            <QuoteCard key={q.id} q={q} />
          ))}
        </div>
      )}
    </div>
  );
}
