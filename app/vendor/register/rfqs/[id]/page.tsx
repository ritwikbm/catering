import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { submitQuotationAction } from "@/lib/actions/vendor-quotation";

export const dynamic = "force-dynamic";

export default async function VendorRfqDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vm } = await supabase.from("vendor_members").select("vendor_id")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!vm?.vendor_id) redirect("/vendor/onboarding");
  const vendorId = String(vm.vendor_id);

  const { data: reqRaw } = await supabase.from("quotation_requests").select("*").eq("id", id).maybeSingle();
  const req = reqRaw as any;
  if (!req) notFound();

  const { data: invite } = await supabase.from("quotation_recipients").select("id")
    .eq("quotation_request_id", id).eq("vendor_id", vendorId).maybeSingle();
  if (!invite && !req.is_public) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Not available</h1>
        <p className="mt-2 text-sm text-muted">You do not have access to this request.</p>
        <Link href="/vendor/rfqs" className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Back to RFQs</Link>
      </div>
    );
  }

  const { data: quoteRaw } = await supabase.from("quotations").select("*")
    .eq("quotation_request_id", id).eq("vendor_id", vendorId).maybeSingle();
  const quote = quoteRaw as any;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/vendor/rfqs" className="text-xs text-emerald-700 underline">← All RFQs</Link>

      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">
        {req.title || `${req.event_type || "Catering"} request`}
      </h1>
      <p className="mt-1 text-sm text-muted">{req.event_type} • {req.event_date} {req.event_time || ""} • {req.guest_count} guests</p>
      <p className="mt-1 text-xs text-muted">Location: {req.event_location}</p>

      <div className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <div>
          <p className="text-xs font-medium text-muted">Requirements</p>
          <p className="mt-1 whitespace-pre-line text-sm">{req.additional_instructions || "No specific food requirements described."}</p>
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

      <div className="mt-6">
        <h2 className="text-lg font-semibold text-forest-deep">{quote ? "Your Quotation" : "Submit Your Offer"}</h2>
        <form action={submitQuotationAction} className="mt-3 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <input type="hidden" name="request_id" value={req.id} />
          <div>
            <label className="text-xs font-medium">Total amount (BDT) *</label>
            <input name="total_amount" type="number" step="0.01" min="1" defaultValue={quote?.total_amount || ""} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">Notes for customer</label>
            <textarea name="notes" rows={4} defaultValue={quote?.notes || ""} placeholder="Example: Includes delivery, setup 2 hours before event, etc." className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
          </div>
          {quote && <p className="text-xs text-muted">Status: {String(quote.status || "sent").replace(/_/g, " ")}</p>}
          <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">
            {quote ? "Update Quotation" : "Send Quotation"}
          </button>
        </form>
      </div>
    </div>
  );
}