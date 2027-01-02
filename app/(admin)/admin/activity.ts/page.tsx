import { BackLink } from "@/components/app/back-link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: logs } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Admin Activity & Audit Log</h1>
      <p className="mt-1 text-sm text-muted">
        Business-critical platform activities (not login/logout tracking).
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Record</th>
              <th className="px-4 py-3">Description</th>
            </tr>
          </thead>
          <tbody>
            {(logs ?? []).map((l: any) => (
              <tr key={l.id} className="border-b border-charcoal/5 last:border-0">
                <td className="px-4 py-2.5 whitespace-nowrap">{new Date(l.created_at).toLocaleString("en-BD")}</td>
                <td className="px-4 py-2.5 font-medium text-forest-deep">{l.activity_type}</td>
                <td className="px-4 py-2.5">{l.record_type} {String(l.record_id ?? "").slice(0, 8)}</td>
                <td className="px-4 py-2.5">{l.description}</td>
              </tr>
            ))}
            {(logs ?? []).length === 0 && (
              <tr><td colSpan={4} className="px-4 py-4 text-muted">No activity logs yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}