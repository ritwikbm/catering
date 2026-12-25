import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminRegistrationsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: profiles }, { data: vendors }] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("vendors").select("*").order("created_at", { ascending: false }).limit(50),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Registration Monitoring</h1>

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-muted uppercase">New User Accounts</h2>
        <div className="mt-2 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
              <tr>
                <th className="px-4 py-3">Name / Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {(profiles ?? []).map((p: any) => (
                <tr key={p.id} className="border-b border-charcoal/5 last:border-0">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-forest-deep">{p.full_name ?? "—"}</p>
                    <p className="text-muted">{p.email ?? p.id.slice(0, 8)}</p>
                  </td>
                  <td className="px-4 py-2.5">{p.phone ?? "—"}</td>
                  <td className="px-4 py-2.5">{new Date(p.created_at).toLocaleDateString("en-BD")}</td>
                  <td className="px-4 py-2.5">{p.is_suspended ? "Suspended" : "Active"}</td>
                </tr>
              ))}
              {(profiles ?? []).length === 0 && (
                <tr><td colSpan={4} className="px-4 py-4 text-muted">No users yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-muted uppercase">New Vendor Applications</h2>
        <div className="mt-2 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {(vendors ?? []).map((v: any) => (
                <tr key={v.id} className="border-b border-charcoal/5 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-forest-deep">{v.business_name}</td>
                  <td className="px-4 py-2.5">{v.city ?? "—"}</td>
                  <td className="px-4 py-2.5 capitalize">{String(v.status).replace(/_/g, " ")}</td>
                  <td className="px-4 py-2.5">{new Date(v.created_at).toLocaleDateString("en-BD")}</td>
                </tr>
              ))}
              {(vendors ?? []).length === 0 && (
                <tr><td colSpan={4} className="px-4 py-4 text-muted">No vendors yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}