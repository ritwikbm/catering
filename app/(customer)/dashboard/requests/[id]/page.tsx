import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";
import {
  respondToQuotationAction,
  closeRequestAction,
} from "@/lib/actions/quotation-response";

export const dynamic = "force-dynamic";

export default async function RequestDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: reqRaw } = await supabase
    .from("quotation_requests").select("*")
    .eq("id", id).eq("customer_id", user.id).maybeSingle();
  const request = reqRaw as any;
  if (!request) notFound();

  const [{ data: qRaw }, { data: rRaw }] = await Promise.all([
    supabase.from("quotations")
      .select("*, vendors(id, business_name, city, slug)")
      .eq("quotation_request_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("quotation_recipients")
      .select("vendor_id, status, vendors(business_name)")
      .eq("quotation_request_id", id),
  ]);

  const quotations: any[] = (qRaw ?? []) as any[];
  const recipients: any[] = (rRaw ?? []) as any[];

  const vendorIds = quotations.map((q) => q.vendor_id).filter(Boolean);
  let vendorUserMap = new Map<string, string>();
  if (vendorIds.length) {
    const { data: vm } = await supabase
      .from("vendor_members").select("vendor_id, user_id")
      .in("vendor_id", vendorIds).eq("is_active", true);
    (vm ?? []).forEach((m: any) => {
      if (!vendorUserMap.has(m.vendor_id)) vendorUserMap.set(m.vendor_id, m.user_id);
    });
  }

  const total = (q: any) =>
    Number(q.total_amount ?? q.grand_total ?? q.amount ?? 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/dashboard" className="text-xs text-emerald-700 underline">← Dashboard</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">
        {request.title || "Catering Request"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {request.event_type} • {request.event_date} {request.event_time || ""} •{" "}
        {request.guest_count} guests • {request.event_location}
      </p>
      <p className="mt-1 text-xs text-muted">Status: {customerStatusLabel(request.status)}</p>

      {request.additional_instructions && (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm shadow-card">
          <p className="text-xs font-medium text-muted">Your requirements</p>
          <p className="mt-1 whitespace-pre-line">{request.additional_instructions}</p>
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-forest-deep">
          Offers ({quotations.length})
        </h2>
        {request.status === "open" && (
          <form action={closeRequestAction}>
            <input type="hidden" name="request_id" value={request.id} />
            <button type="submit" className="rounded-lg border border-charcoal/15 px-3 py-1.5 text-xs hover:bg-gray-50">
              Close request
            </button>
          </form>
        )}
      </div>

      {quotations.length === 0 && (
        <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
          Your request is {request.is_public ? "published" : "sent"}. Waiting for caterers to send offers.
          {recipients.length > 0 && (
            <> Invited: {recipients.map((r) => r.vendors?.business_name).filter(Boolean).join(", ")}</>
          )}
        </div>
      )}

      <div className="mt-3 space-y-4">
        {quotations.map((q) => {
          const st = String(q.status || "sent").toLowerCase();
          const canAct = ["sent", "viewed", "revised"].includes(st) && request.status === "open";
          const vName = q.vendors?.business_name || "Caterer";
          const vUid = q.vendor_id ? vendorUserMap.get(q.vendor_id) : "";
          return (
            <div key={q.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest-deep">{vName}</p>
                  {q.vendors?.city && <p className="text-xs text-muted">{q.vendors.city}</p>}
                  <p className="mt-2 text-lg font-semibold text-forest">{formatBDT(total(q))}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                  st === "accepted" ? "bg-emerald-100 text-emerald-800"
                  : st === "rejected" ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-800"
                }`}>{st}</span>
              </div>

              {(q.notes || q.message) && (
                <p className="mt-2 text-sm text-muted">{q.notes || q.message}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {canAct && (
                  <>
                    <form action={respondToQuotationAction}>
                      <input type="hidden" name="quotation_id" value={q.id} />
                      <input type="hidden" name="request_id" value={request.id} />
                      <input type="hidden" name="response" value="accept" />
                      <button type="submit" className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800">
                        Accept this offer
                      </button>
                    </form>
                    <form action={respondToQuotationAction}>
                      <input type="hidden" name="quotation_id" value={q.id} />
                      <input type="hidden" name="request_id" value={request.id} />
                      <input type="hidden" name="response" value="reject" />
                      <button type="submit" className="rounded-xl border border-charcoal/15 px-4 py-2 text-xs font-medium hover:bg-gray-50">
                        Reject
                      </button>
                    </form>
                  </>
                )}
                {vUid && (
                  <Link
                    href={`/messages?with=${vUid}&request=${request.id}`}
                    className="rounded-xl border border-charcoal/15 px-4 py-2 text-xs font-medium hover:bg-gray-50"
                  >
                    Message {vName}
                  </Link>
                )}
                {q.vendors?.slug && (
                  <Link
                    href={`/caterers/${q.vendors.slug}`}
                    className="rounded-xl border border-charcoal/15 px-4 py-2 text-xs font-medium hover:bg-gray-50"
                  >
                    View Caterer
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}