import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldAlert, User as UserIcon, Building2, Globe, Lock, ShoppingBag, CalendarDays, MapPin, Users, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { submitQuotationAction } from "@/lib/actions/vendor-quotation";

export const dynamic = "force-dynamic";

export default async function VendorRfqDetailPage({ params, searchParams }: { params: any; searchParams?: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");
  const sp = (await Promise.resolve(searchParams)) || {};

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vm } = await supabase.from("vendor_members")
    .select("vendor_id, vendors(status)")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!vm?.vendor_id) redirect("/vendor/onboarding");

  const vendorId = String(vm.vendor_id);
  const verified = String((vm as any)?.vendors?.status || "") === "verified";

  const { data: reqRaw } = await supabase.from("quotation_requests").select("*").eq("id", id).maybeSingle();
  const req = reqRaw as any;
  if (!req) notFound();

  const { data: invite } = await supabase.from("quotation_recipients")
    .select("id").eq("quotation_request_id", id).eq("vendor_id", vendorId).maybeSingle();
  if (!invite && !req.is_public) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Not available</h1>
        <p className="mt-2 text-sm text-muted">You do not have access to this request.</p>
        <Link href="/vendor/rfqs" className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Back to Requests</Link>
      </div>
    );
  }

  const [{ data: quoteRaw }, { data: eventRaw }, { data: itemsRaw }, { data: pkgRaw }, { data: cRows }] = await Promise.all([
    supabase.from("quotations").select("*").eq("quotation_request_id", id).eq("vendor_id", vendorId).maybeSingle(),
    req.event_id ? supabase.from("events").select("*").eq("id", req.event_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("event_items").select("*").eq("quotation_request_id", id).order("created_at", { ascending: true }),
    req.package_id ? supabase.from("catering_packages").select("id, name, package_code").eq("id", req.package_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.rpc("get_customer_public_profile", { p_customer_id: req.customer_id }),
  ]);

  const quote = quoteRaw as any;
  const event = eventRaw as any;
  const items: any[] = (itemsRaw ?? []) as any[];
  const pkg = pkgRaw as any;
  const customer: any = Array.isArray(cRows) ? cRows[0] : null;

  const custIsOrg = String(customer?.customer_type || "individual") === "organization";
  const custName = custIsOrg
    ? customer?.org_name || customer?.contact_person || "Organization"
    : customer?.full_name || "Customer";

  const isEventBased = Boolean(event);
  const isPackageBased = Boolean(pkg) && !isEventBased;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/vendor/rfqs" className="text-xs text-emerald-700 underline">← All Requests</Link>

      {sp.saved && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Quotation saved.</div>
      )}
      {sp.error === "not_verified" && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">Your account must be verified before submitting quotations.</div>
      )}

      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">
            {req.title || `${req.event_type || "Catering"} request`}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {req.event_type} • {req.event_date} {req.event_time || ""} • {req.guest_count} guests
          </p>
          <p className="mt-1 text-xs text-muted">Location: {req.event_location}</p>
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
            <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-charcoal">Standalone Request</span>
          )}
        </div>
      </div>

      {/* Event Card */}
      {event && (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Event</p>
              <p className="mt-0.5 font-semibold text-forest-deep">{event.event_name}</p>
              <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{event.event_date} {event.event_time || ""}</span>
                {event.guest_count && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{event.guest_count} guests</span>}
                <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{event.event_location}</span>
              </div>
              {event.special_instructions && (
                <p className="mt-2 text-xs text-muted"><strong>Event instructions:</strong> {event.special_instructions}</p>
              )}
            </div>
            {event.event_code && (
              <div className="rounded-xl border border-charcoal/15 bg-cream/40 px-3 py-2 text-right">
                <p className="text-[10px] uppercase tracking-wide text-muted">Event Code</p>
                <p className="font-mono font-bold text-forest-deep">{event.event_code}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Package Card */}
      {pkg && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-900">Package</p>
          <p className="mt-0.5 font-semibold text-amber-900">{pkg.name}</p>
          {pkg.package_code && (
            <p className="mt-1 font-mono text-xs text-amber-800">Code: {pkg.package_code}</p>
          )}
        </div>
      )}

      {/* Customer card */}
      {customer && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <div className="flex items-center gap-3">
            {customer.avatar_url ? (
              <img src={customer.avatar_url} alt={custName} className="h-10 w-10 rounded-xl border border-charcoal/10 object-cover" />
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-forest text-sm font-bold text-white">
                {custIsOrg ? <Building2 className="h-5 w-5" /> : <UserIcon className="h-5 w-5" />}
              </div>
            )}
            <div>
              <p className="font-medium text-forest-deep">{custName}</p>
              <p className="text-xs text-muted">{custIsOrg ? "Organization" : "Individual"} customer</p>
            </div>
          </div>
          <Link href={`/customers/${req.customer_id}`} className="rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50">View Customer</Link>
        </div>
      )}

      {/* Requested items list */}
      {items.length > 0 && (
        <div className="mt-5 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-muted">Items Requested ({items.length})</p>
          <ul className="mt-2 divide-y divide-charcoal/10 text-sm">
            {items.map((it) => (
              <li key={it.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                <div>
                  <p className="font-medium text-forest-deep">{it.name}</p>
                  <p className="text-xs text-muted">
                    {it.quantity ? `${it.quantity} ${it.unit || ""}` : "quantity TBD"}
                    {it.notes ? ` • ${it.notes}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Requirements / notes */}
      {req.additional_instructions && (
        <div className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div>
            <p className="text-xs font-medium text-muted">Additional Requirements</p>
            <p className="mt-1 whitespace-pre-line text-sm">{req.additional_instructions}</p>
          </div>
          {(req.budget_min || req.budget_max) && (
            <div>
              <p className="text-xs font-medium text-muted">Budget</p>
              <p className="mt-1 text-sm">
                {req.budget_min ? formatBDT(Number(req.budget_min)) : "—"} to {req.budget_max ? formatBDT(Number(req.budget_max)) : "—"}
              </p>
            </div>
          )}
          {req.dietary_requirements && (
            <div>
              <p className="text-xs font-medium text-muted">Dietary / Special</p>
              <p className="mt-1 text-sm">{req.dietary_requirements}</p>
            </div>
          )}
        </div>
      )}

      {/* Quotation form or verification gate */}
      {!verified ? (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold text-amber-900">Verification Pending</p>
              <p className="mt-1 text-sm text-amber-900">Your business is awaiting admin verification. You can view requests but cannot submit quotations until approved.</p>
              <Link href="/vendor/onboarding" className="mt-3 inline-block rounded-xl bg-amber-900 px-3 py-2 text-xs font-medium text-white">View Verification Status</Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-forest-deep">{quote ? "Your Quotation" : "Submit Your Offer"}</h2>
          <form action={submitQuotationAction} className="mt-3 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <input type="hidden" name="request_id" value={req.id} />
            <div>
              <label className="text-xs font-medium">Total amount (BDT) *</label>
              <input name="total_amount" type="number" step="0.01" min="1" defaultValue={quote?.total_amount || ""} required
                className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Notes for customer</label>
              <textarea name="notes" rows={4} defaultValue={quote?.notes || ""}
                placeholder="Example: Includes delivery, setup 2 hours before event..."
                className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
            </div>
            {quote && <p className="text-xs text-muted">Current status: {String(quote.status || "sent").replace(/_/g, " ")}</p>}
            <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">
              {quote ? "Update Quotation" : "Send Quotation"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}