import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function AdminQuotationsPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const tab = String(sp?.tab || "requests");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: requestsRaw }, { data: quotationsRaw }] = await Promise.all([
    supabase.from("quotation_requests").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("quotations").select("*, vendors(business_name)").order("created_at", { ascending: false }).limit(100),
  ]);

  const requests: any[] = (requestsRaw ?? []) as any[];
  const quotations: any[] = (quotationsRaw ?? []) as any[];

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Quotation Management</h1>

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-charcoal/10 pb-px">
        <Link href="/admin/quotations.ts?tab=requests"
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === "requests" ? "border-forest text-forest" : "border-transparent text-muted"}`}>
          Requests <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">{requests.length}</span>
        </Link>
        <Link href="/admin/quotations.ts?tab=quotes"
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === "quotes" ? "border-forest text-forest" : "border-transparent text-muted"}`}>
          Quotations <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">{quotations.length}</span>
        </Link>
      </div>

      {tab === "requests" && (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
              <tr>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Event date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-charcoal/5 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-forest-deep">{r.title || "Catering Request"}</td>
                  <td className="px-4 py-2.5">{String(r.ordering_method || "—").replace(/_/g, " ")}</td>
                  <td className="px-4 py-2.5">{r.is_public ? "Public" : "Targeted"}</td>
                  <td className="px-4 py-2.5">{customerStatusLabel(r.status)}</td>
                  <td className="px-4 py-2.5">{r.event_date || "—"}</td>
                  <td className="px-4 py-2.5 text-right">
                    <Link href={`/admin/quotations.ts/${r.id}`} className="text-emerald-700 underline">Details</Link>
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-4 text-muted">No quotation requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "quotes" && (
        <div className="mt-5 space-y-3">
          {quotations.map((q) => (
            <Link key={q.id} href={`/admin/quotations.ts/${q.quotation_request_id}`}
              className="block rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-forest-deep">{q.vendors?.business_name || "Vendor"}</p>
                  <p className="text-xs text-muted">
                    Request: {String(q.quotation_request_id || "").slice(0, 8)}… •{" "}
                    {formatBDT(Number(q.total_amount ?? q.grand_total ?? q.amount ?? 0))}
                  </p>
                </div>
                <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-xs font-medium capitalize text-forest">
                  {String(q.status || "sent").replace(/_/g, " ")}
                </span>
              </div>
            </Link>
          ))}
          {quotations.length === 0 && (
            <p className="text-sm text-muted">No quotations submitted yet.</p>
          )}
        </div>
      )}
    </div>
  );
}