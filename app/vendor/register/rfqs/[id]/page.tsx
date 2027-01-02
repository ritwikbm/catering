import { activeVendor } from "@/lib/active-vendor";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldAlert, User as UserIcon, Building2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { submitQuotationAction } from "@/lib/actions/vendor-quotation";

export const dynamic = "force-dynamic";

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
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vm } = await activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(status)"), user.id);
  if (!vm?.vendor_id) redirect("/vendor/onboarding");

  const vendorId = String(vm.vendor_id);
  const verified = String((vm as any)?.vendors?.status || "") === "verified";

  const { data: reqRaw } = await supabase.from("quotation_requests")
    .select("*").eq("id", id).maybeSingle();
  const req = reqRaw as any;
  if (!req) notFound();

  const { data: invite } = await supabase.from("quotation_recipients")
    .select("id").eq("quotation_request_id", id).eq("vendor_id", vendorId).maybeSingle();
  if (!invite && !req.is_public) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Not available</h1>
        <p className="mt-2 text-sm text-muted">You do not have access to this request.</p>
        <Link href="/vendor/register/rfqs" className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">
          Back to Requests
        </Link>
      </div>
    );
  }

  const { data: quoteRaw } = await supabase.from("quotations").select("*")
    .eq("quotation_request_id", id).eq("vendor_id", vendorId).maybeSingle();
  const quote = quoteRaw as any;

  // Customer public profile (from RPC, only if related)
  const { data: cRows } = await supabase.rpc("get_customer_public_profile", { p_customer_id: req.customer_id });
  const customer: any = Array.isArray(cRows) ? cRows[0] : null;
  const custIsOrg = String(customer?.customer_type || "individual") === "organization";
  const custName = custIsOrg
    ? customer?.org_name || customer?.contact_person || "Organization"
    : customer?.full_name || "Customer";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/vendor/register/rfqs" className="text-xs text-emerald-700 underline">← All Requests</Link>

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

      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">
        {req.title || `${req.event_type || "Catering"} request`}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {req.event_type} • {req.event_date} {req.event_time || ""} • {req.guest_count} guests
      </p>
      <p className="mt-1 text-xs text-muted">Location: {req.event_location}</p>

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
          <Link
            href={`/customers/${req.customer_id}`}
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
          >
            View Customer
          </Link>
        </div>
      )}

      <div className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <div>
          <p className="text-xs font-medium text-muted">Requirements</p>
          <p className="mt-1 whitespace-pre-line text-sm">
            {req.additional_instructions || "No specific food requirements described."}
          </p>
        </div>
        {(req.budget_min || req.budget_max) && (
          <div>
            <p className="text-xs font-medium text-muted">Budget</p>
            <p className="mt-1 text-sm">
              {req.budget_min ? formatBDT(Number(req.budget_min)) : "—"} to{" "}
              {req.budget_max ? formatBDT(Number(req.budget_max)) : "—"}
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

      {!verified ? (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold text-amber-900">Verification Pending</p>
              <p className="mt-1 text-sm text-amber-900">
                Your business is awaiting admin verification. You can view requests but cannot submit quotations until approved.
              </p>
              <Link href="/vendor/onboarding" className="mt-3 inline-block rounded-xl bg-amber-900 px-3 py-2 text-xs font-medium text-white">
                View Verification Status
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-forest-deep">
            {quote ? "Your Quotation" : "Submit Your Offer"}
          </h2>
          <form action={submitQuotationAction} className="mt-3 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <input type="hidden" name="request_id" value={req.id} />
            <div>
              <label className="text-xs font-medium">Total amount (BDT) *</label>
              <input
                name="total_amount"
                type="number"
                step="0.01"
                min="1"
                defaultValue={quote?.total_amount || ""}
                required
                className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Notes for customer</label>
              <textarea
                name="notes"
                rows={4}
                defaultValue={quote?.notes || ""}
                placeholder="Example: Includes delivery, setup 2 hours before event..."
                className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm"
              />
            </div>
            {quote && (
              <p className="text-xs text-muted">
                Current status: {String(quote.status || "sent").replace(/_/g, " ")}
              </p>
            )}
            <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">
              {quote ? "Update Quotation" : "Send Quotation"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}