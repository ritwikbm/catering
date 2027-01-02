import { requestQuoteMode } from "@/lib/request-quote-mode";

import { activeVendor } from "@/lib/active-vendor";
import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ShieldAlert,
  User as UserIcon,
  Building2,
  Globe,
  ShoppingBag,
  CalendarDays,
  MapPin,
  Users,
  Image as ImageIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { submitQuotationAction } from "@/lib/actions/vendor-quotation";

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

export default async function VendorRfqDetailPage({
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

  const { data: vm } = await activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(status, business_type)"), user.id);

  if (!vm?.vendor_id) redirect("/vendor/onboarding");

  const vendorId = String(vm.vendor_id);
  const vendor = (vm as any).vendors;

  const verified = String(vendor?.status || "") === "verified";
  const businessType = String(vendor?.business_type || "");

  const { data: reqRaw, error: requestError } = await supabase
    .from("quotation_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const req = reqRaw as any;

  if (requestError) return <p role="alert" className="p-6">Could not load this request. Please retry.</p>;
  if (!req) notFound();

  const { data: invite } = await supabase
    .from("quotation_recipients")
    .select("id")
    .eq("quotation_request_id", id)
    .eq("vendor_id", vendorId)
    .maybeSingle();

  // Access must be established before recording a view or creating signed URLs.
  if (!invite && !req.is_public) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">
          Not available
        </h1>
        <p className="mt-2 text-sm text-muted">
          You do not have access to this request.
        </p>
        <BackLink href="/vendor/dashboard?tab=new" label="Back to Requests" className="mt-4 bg-forest text-white" />
      </div>
    );
  }

  const [
    { data: quotesRaw, error: quotesRawError },
    { data: eventRaw, error: eventRawError },
    { data: itemsRaw, error: itemsRawError },
    { data: pkgRaw },
    { data: cRows },
  ] = await Promise.all([
    supabase
      .from("quotations")
      .select("*")
      .eq("quotation_request_id", id)
      .eq("vendor_id", vendorId),

    req.event_id
      ? supabase
          .from("events")
          .select("*")
          .eq("id", req.event_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),

    supabase
      .from("event_items")
      .select("*")
      .eq("quotation_request_id", id)
      .order("created_at", { ascending: true }),

    req.package_id
      ? supabase
          .from("catering_packages")
          .select("id, name, package_code")
          .eq("id", req.package_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),

    supabase.rpc("get_customer_public_profile", {
      p_customer_id: req.customer_id,
    }),
  ]);

  const quoteMode = requestQuoteMode(req, eventRaw);
  if (quotesRawError || eventRawError || itemsRawError || quoteMode === null ||
      (quoteMode === "item_wise" && !itemsRaw?.length)) {
    return <p role="alert" className="p-6">Could not load all event and quotation details. Reload before quoting.</p>;
  }
  // Only record a successful detail view, never hide the request when viewed.
  // Fetch reference photos alongside the non-authorizing tracking operation.
  const [referencePhotos, { error: viewError }] = await Promise.all([
    getRequestPhotos(supabase, req.attachment_path, String(req.customer_id), String(req.id)),
    req.status === "open"
      ? supabase.rpc("mark_vendor_request_view", { p_request_id: id })
      : Promise.resolve({ error: null }),
  ]);
  if (viewError) console.error("Could not record vendor request view:", viewError.message);

  const quotes: any[] = (quotesRaw ?? []) as any[];
  const event = eventRaw as any;
  const items: any[] = (itemsRaw ?? []) as any[];
  const pkg = pkgRaw as any;
  const customer: any = Array.isArray(cRows) ? cRows[0] : null;

  const isItemWise = quoteMode === "item_wise";

  const requestLevelQuote =
    quotes.find((q) => !q.event_item_id) || null;

  const custIsOrg =
    String(customer?.customer_type || "individual") === "organization";

  const custName = custIsOrg
    ? customer?.org_name || customer?.contact_person || "Organization"
    : customer?.full_name || "Customer";

  const isEventBased = Boolean(event);
  const isPackageBased = Boolean(pkg) && !isEventBased;

  const eligibleItems = items.filter((item) => {
    if (item.status !== "open") return false;

    const eligibleTypes = Array.isArray(item.eligible_vendor_types)
      ? item.eligible_vendor_types
      : [];

    return (
      eligibleTypes.length === 0 ||
      eligibleTypes.includes(businessType)
    );
  });

  function getItemQuote(itemId: string) {
    return (
      quotes.find(
        (q) => String(q.event_item_id || "") === String(itemId)
      ) || null
    );
  }

  function isLocked(quote: any) {
    return ["accepted", "rejected"].includes(
      String(quote?.status || "").toLowerCase()
    );
  }

  function QuotationForm({
    quote,
    eventItemId,
  }: {
    quote: any;
    eventItemId?: string;
  }) {
    const locked = isLocked(quote);

    return (
      <form
        action={submitQuotationAction}
        className="mt-3 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5"
      >
        <input type="hidden" name="request_id" value={req.id} />

        {eventItemId && (
          <input
            type="hidden"
            name="event_item_id"
            value={eventItemId}
          />
        )}

        <div>
          <label className="text-xs font-medium">
            Total amount (BDT) *
          </label>
          <input
            name="total_amount"
            type="number"
            step="0.01"
            max="99999999.99"
            min="1"
            defaultValue={quote?.total_amount || ""}
            required
            disabled={locked}
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm disabled:bg-gray-100"
          />
        </div>

        <div>
          <label className="text-xs font-medium">
            Notes for customer
          </label>
          <textarea
            name="notes"
            rows={4}
            defaultValue={quote?.notes || ""}
            disabled={locked}
            placeholder="Example: Includes delivery, setup 2 hours before event..."
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm disabled:bg-gray-100"
          />
        </div>

        {quote && (
          <p className="text-xs text-muted">
            Current status:{" "}
            {String(quote.status || "sent").replace(/_/g, " ")}
          </p>
        )}

        {locked ? (
          <p className="text-sm font-medium text-muted">
            This quotation is locked and cannot be changed.
          </p>
        ) : (
          <button
            type="submit"
            className="min-h-11 w-full rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white sm:w-auto"
          >
            {quote ? "Update Quotation" : "Send Quotation"}
          </button>
        )}
      </form>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
      <BackLink href="/vendor/dashboard?tab=new" label="Back to All Requests" className="text-emerald-700" />

      {sp.saved && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Quotation saved.
        </div>
      )}

      {sp.error === "not_verified" && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Your account must be verified before submitting quotations.
        </div>
      )}

      {sp.error === "not_eligible" && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Your business is not eligible to quote for this item.
        </div>
      )}

      {sp.error === "item_unavailable" && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This item is no longer available for quotations.
        </div>
      )}

      {sp.error === "quotation_locked" && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This quotation has already been accepted or rejected and cannot be changed.
        </div>
      )}

      <div className="mt-2 flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">
            {req.title || `${req.event_type || "Catering"} request`}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {req.event_type} • {req.event_date} {req.event_time || ""} •{" "}
            {req.guest_count} guests
          </p>
          <p className="mt-1 text-xs text-muted">
            Location: {req.event_location}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isEventBased && (
            <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-1 text-xs font-medium text-forest">
              <Globe className="h-3 w-3" /> Event-based
            </span>
          )}

          {isPackageBased && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
              <ShoppingBag className="h-3 w-3" /> Standalone Package
            </span>
          )}

          {!isEventBased && !isPackageBased && (
            <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-charcoal">
              Standalone Request
            </span>
          )}
        </div>
      </div>

      {referencePhotos.length > 0 && (
        <section className="mt-5 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-forest" />
            <h2 className="font-semibold text-forest-deep">
              Customer reference photos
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
                  alt={`Customer reference photo ${index + 1}`}
                  className="aspect-square w-full object-cover transition-transform group-hover:scale-[1.02]"
                />
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            These photos are provided by the customer as references.
          </p>
        </section>
      )}

      {event && (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Event
              </p>
              <p className="mt-0.5 font-semibold text-forest-deep">
                {event.event_name}
              </p>

              <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  {event.event_date} {event.event_time || ""}
                </span>

                {event.guest_count && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {event.guest_count} guests
                  </span>
                )}

                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {event.event_location}
                </span>
              </div>

              {event.special_instructions && (
                <p className="mt-2 text-xs text-muted">
                  <strong>Event instructions:</strong>{" "}
                  {event.special_instructions}
                </p>
              )}
            </div>

            {event.event_code && (
              <div className="rounded-xl border border-charcoal/15 bg-cream/40 px-3 py-2 text-right">
                <p className="text-[10px] uppercase tracking-wide text-muted">
                  Event Code
                </p>
                <p className="font-mono font-bold text-forest-deep">
                  {event.event_code}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {pkg && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-900">
            Package
          </p>
          <p className="mt-0.5 font-semibold text-amber-900">
            {pkg.name}
          </p>
          {pkg.package_code && (
            <p className="mt-1 font-mono text-xs text-amber-800">
              Code: {pkg.package_code}
            </p>
          )}
        </div>
      )}

      {customer && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <div className="flex items-center gap-3">
            {customer.avatar_url ? (
              <img
                src={customer.avatar_url}
                alt={custName}
                className="h-10 w-10 rounded-xl border border-charcoal/10 object-cover"
              />
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-forest text-sm font-bold text-white">
                {custIsOrg ? (
                  <Building2 className="h-5 w-5" />
                ) : (
                  <UserIcon className="h-5 w-5" />
                )}
              </div>
            )}

            <div>
              <p className="font-medium text-forest-deep">{custName}</p>
              <p className="text-xs text-muted">
                {custIsOrg ? "Organization" : "Individual"} customer
              </p>
            </div>
          </div>

          <Link
            href={`/customers/${req.customer_id}`}
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
          >
            View Customer
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-5 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          <p className="text-xs font-semibold uppercase text-muted">
            Items Requested ({items.length})
          </p>

          <ul className="mt-2 divide-y divide-charcoal/10 text-sm">
            {items.map((it) => (
              <li
                key={it.id}
                className="flex flex-wrap items-start justify-between gap-2 py-2.5"
              >
                <div>
                  <p className="font-medium text-forest-deep">{it.name}</p>
                  <p className="text-xs text-muted">
                    {it.quantity
                      ? `${it.quantity} ${it.unit || ""}`
                      : "quantity TBD"}
                    {it.notes ? ` • ${it.notes}` : ""}
                  </p>
                </div>

                {isItemWise && (
                  <span className="text-xs text-muted">
                    {it.status === "open" ? "Open" : it.status}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(req.additional_instructions ||
        req.budget_min ||
        req.budget_max ||
        req.dietary_requirements) && (
        <div className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          {req.additional_instructions && (
            <div>
              <p className="text-xs font-medium text-muted">
                Additional Requirements
              </p>
              <p className="mt-1 whitespace-pre-line text-sm">
                {req.additional_instructions}
              </p>
            </div>
          )}

          {(req.budget_min || req.budget_max) && (
            <div>
              <p className="text-xs font-medium text-muted">Budget</p>
              <p className="mt-1 text-sm">
                {req.budget_min
                  ? formatBDT(Number(req.budget_min))
                  : "—"}{" "}
                to{" "}
                {req.budget_max
                  ? formatBDT(Number(req.budget_max))
                  : "—"}
              </p>
            </div>
          )}

          {req.dietary_requirements && (
            <div>
              <p className="text-xs font-medium text-muted">
                Dietary / Special
              </p>
              <p className="mt-1 text-sm">{req.dietary_requirements}</p>
            </div>
          )}
        </div>
      )}

      {!verified ? (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold text-amber-900">
                Verification Pending
              </p>
              <p className="mt-1 text-sm text-amber-900">
                Your business is awaiting admin verification. You can view
                requests but cannot submit quotations until approved.
              </p>
              <Link
                href="/vendor/onboarding"
                className="mt-3 inline-block rounded-xl bg-amber-900 px-3 py-2 text-xs font-medium text-white"
              >
                View Verification Status
              </Link>
            </div>
          </div>
        </div>
      ) : isItemWise ? (
        <div className="mt-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-forest-deep">
              Item-wise Quotations
            </h2>
            <p className="mt-1 text-sm text-muted">
              Submit a separate offer for each eligible item. You can quote
              for multiple items independently.
            </p>
          </div>

          {eligibleItems.length === 0 ? (
            <div className="rounded-2xl border border-charcoal/10 bg-white p-5 text-sm text-muted">
              There are currently no open items available for your business
              type.
            </div>
          ) : (
            eligibleItems.map((item) => {
              const quote = getItemQuote(item.id);

              return (
                <section
                  key={item.id}
                  className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Item quotation
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-forest-deep">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {item.quantity
                          ? `${item.quantity} ${item.unit || ""}`
                          : "Quantity TBD"}
                      </p>
                      {item.notes && (
                        <p className="mt-1 text-xs text-muted">
                          {item.notes}
                        </p>
                      )}
                    </div>

                    {quote && (
                      <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest">
                        Quotation submitted
                      </span>
                    )}
                  </div>

                  <QuotationForm
                    quote={quote}
                    eventItemId={item.id}
                  />
                </section>
              );
            })
          )}
        </div>
      ) : (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-forest-deep">
            {requestLevelQuote ? "Your Quotation" : "Submit Your Offer"}
          </h2>

          <QuotationForm quote={requestLevelQuote} />
        </div>
      )}
    </div>
  );
}
