import { BackLink } from "@/components/app/back-link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminDisputeAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminDisputesPage() {
  const supabase = await createClient();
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
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Disputes & Complaints</h1>

      <div className="mt-6 space-y-4">
        {(disputes ?? []).map((d: any) => (
          <div key={d.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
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

            <form action={adminDisputeAction} className="mt-4 grid grid-cols-1 gap-2 border-t border-charcoal/10 pt-3 sm:flex sm:flex-wrap sm:items-center">
              <input type="hidden" name="dispute_id" value={d.id} />
              <select name="status" defaultValue={String(d.status ?? "open")} className="h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm sm:h-9 sm:w-auto sm:px-2 sm:text-xs">
                <option value="open">Open</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <input
                name="resolution"
                placeholder="Resolution note"
                className="h-11 min-w-0 w-full rounded-xl border border-charcoal/15 px-3 text-sm sm:h-9 sm:min-w-[180px] sm:flex-1 sm:px-2 sm:text-xs"
              />
              <button type="submit" className="min-h-11 w-full rounded-xl bg-forest px-3 text-sm font-medium text-white sm:h-9 sm:min-h-0 sm:w-auto sm:text-xs">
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