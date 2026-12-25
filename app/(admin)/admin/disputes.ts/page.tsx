import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminDisputeAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminDisputesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: disputes } = await supabase
    .from("disputes")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Disputes & Complaints</h1>

      <div className="mt-6 space-y-4">
        {(disputes ?? []).map((d: any) => (
          <div key={d.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest-deep">
                  Dispute {String(d.id).slice(0, 8)} — {d.category ?? "General"}
                </p>
                <p className="text-xs text-muted">
                  Order: {String(d.order_id ?? "—").slice(0, 8)} • Priority: {d.priority ?? "normal"} • Status: {String(d.status ?? "open").replace(/_/g, " ")}
                </p>
                {d.description && <p className="mt-2 text-sm text-charcoal">{d.description}</p>}
                {d.resolution && <p className="mt-1 text-xs text-emerald-700">Resolution: {d.resolution}</p>}
              </div>
            </div>

            <form action={adminDisputeAction} className="mt-4 flex flex-wrap items-center gap-2 border-t border-charcoal/10 pt-3">
              <input type="hidden" name="dispute_id" value={d.id} />
              <select name="status" defaultValue={String(d.status ?? "open")} className="h-9 rounded-xl border border-charcoal/15 bg-white px-2 text-xs">
                <option value="open">Open</option>
                <option value="under_review">Under Review</option>
                <option value="waiting_customer">Waiting Customer</option>
                <option value="waiting_vendor">Waiting Vendor</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
                <option value="closed">Closed</option>
              </select>
              <input
                name="resolution"
                placeholder="Resolution note"
                className="h-9 flex-1 min-w-[180px] rounded-xl border border-charcoal/15 px-2 text-xs"
              />
              <button type="submit" className="h-9 rounded-xl bg-forest px-3 text-xs font-medium text-white">
                Update Dispute
              </button>
            </form>
          </div>
        ))}
        {(disputes ?? []).length === 0 && <p className="text-sm text-muted">No disputes recorded yet.</p>}
      </div>
    </div>
  );
}