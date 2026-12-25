import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminQuotationsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: requests }, { data: quotations }] = await Promise.all([
    supabase.from("quotation_requests").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("quotations").select("*").order("created_at", { ascending: false }).limit(100),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Quotation Management</h1>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase text-muted">Quotation Requests</h2>
        <div className="mt-2 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
              <tr>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Public?</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Event Date</th>
              </tr>
            </thead>
            <tbody>
              {(requests ?? []).map((r: any) => (
                <tr key={r.id} className="border-b border-charcoal/5 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-forest-deep">{r.title || "Catering Request"}</td>
                  <td className="px-4 py-2.5">{r.ordering_method ?? "—"}</td>
                  <td className="px-4 py-2.5">{r.is_public ? "Yes" : "Targeted"}</td>
                  <td className="px-4 py-2.5 capitalize">{String(r.status ?? "—").replace(/_/g, " ")}</td>
                  <td className="px-4 py-2.5">{r.event_date ?? "—"}</td>
                </tr>
              ))}
              {(requests ?? []).length === 0 && (
                <tr><td colSpan={5} className="px-4 py-4 text-muted">No quotation requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase text-muted">Submitted Quotations</h2>
        <div className="mt-2 space-y-3">
          {(quotations ?? []).map((q: any) => (
            <div key={q.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 text-sm shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-forest-deep">Quotation {String(q.id).slice(0, 8)}...</p>
                  <p className="text-xs text-muted">
                    Request: {String(q.quotation_request_id ?? q.request_id ?? "—").slice(0, 8)}... •
                    Vendor: {String(q.vendor_id ?? "—").slice(0, 8)}... •
                    Amount: {q.total_amount ?? q.grand_total ?? q.amount ?? "—"}
                  </p>
                </div>
                <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-xs capitalize text-forest">
                  {String(q.status ?? "sent").replace(/_/g, " ")}
                </span>
              </div>
            </div>
          ))}
          {(quotations ?? []).length === 0 && <p className="text-sm text-muted">No quotations submitted yet.</p>}
        </div>
      </section>
    </div>
  );
}