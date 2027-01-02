import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminRegistrationsPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const filter = String(sp?.filter || "all");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: profilesRaw }, { data: vendorsRaw, error: vendorError }, { data: vendorMembersRaw }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, customer_type, phone, created_at, org_name").order("created_at", { ascending: false }).limit(100),
    supabase.from("vendors").select("id, business_name, business_type, city, status, created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("vendor_members").select("user_id").eq("is_active", true),
  ]);

  const profiles: any[] = (profilesRaw ?? []) as any[];
  const vendors: any[] = (vendorsRaw ?? []) as any[];
  const vendorUserIds = new Set(((vendorMembersRaw ?? []) as any[]).map((v) => String(v.user_id || "")));

  const customers = profiles.filter((p) => !vendorUserIds.has(String(p.id)));
  const pendingVendors = vendors.filter((v) => ["submitted", "pending", "pending_verification", "under_review", "action_required"].includes(String(v.status || "").toLowerCase()));
  const incompleteVendors = vendors.filter((v) => String(v.status || "").toLowerCase() === "draft");

  const tabs = [
    { key: "all", label: "All", count: vendorError ? "—" : customers.length + vendors.length },
    { key: "customers", label: "New Customers", count: customers.length },
    { key: "vendors", label: "New Vendors", count: vendorError ? "—" : vendors.length },
    { key: "pending", label: "Pending Verification", count: vendorError ? "—" : pendingVendors.length },
    { key: "incomplete", label: "Incomplete", count: vendorError ? "—" : incompleteVendors.length },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Registration Monitoring</h1>
      <p className="mt-1 text-sm text-muted">Track new customers, vendor applications, and pending verifications.</p>

      <div className="mt-5 flex gap-1 overflow-x-auto border-b border-charcoal/10 pb-px">
        {tabs.map((t) => (
          <Link key={t.key} href={`/admin/registrations.ts?filter=${t.key}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              filter === t.key ? "border-forest text-forest" : "border-transparent text-muted hover:text-forest"
            }`}>
            {t.label} <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">{t.count}</span>
          </Link>
        ))}
      </div>

      {(filter === "all" || filter === "customers") && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase text-muted">New Customer Accounts</h2>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
                <tr>
                  <th className="px-4 py-3">Name / Email</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {customers.slice(0, 40).map((p) => (
                  <tr key={p.id} className="border-b border-charcoal/5 last:border-0">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-forest-deep">{p.full_name || p.org_name || "—"}</p>
                      <p className="text-muted">{p.email || "—"}</p>
                    </td>
                    <td className="px-4 py-2.5 capitalize">{p.customer_type || "individual"}</td>
                    <td className="px-4 py-2.5">{p.phone || "—"}</td>
                    <td className="px-4 py-2.5">{p.created_at ? new Date(p.created_at).toLocaleDateString("en-BD") : "—"}</td>
                    <td className="px-4 py-2.5 text-right">
                      <Link href={`/admin/users.ts/${p.id}`} className="text-emerald-700 underline">View</Link>
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-4 text-muted">No customer accounts yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(filter === "all" || filter === "vendors") && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase text-muted">New Vendor Applications</h2>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-charcoal/10 bg-cream/40 text-muted">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {vendors.map((v) => (
                  <tr key={v.id} className="border-b border-charcoal/5 last:border-0">
                    <td className="px-4 py-2.5 font-medium text-forest-deep">{v.business_name}</td>
                    <td className="px-4 py-2.5">{v.business_type?.replace(/_/g, " ") || "—"} · {v.city || "—"}</td>
                    <td className="px-4 py-2.5 capitalize">{String(v.status || "draft").replace(/_/g, " ")}</td>
                    <td className="px-4 py-2.5">{v.created_at ? new Date(v.created_at).toLocaleDateString("en-BD") : "—"}</td>
                    <td className="px-4 py-2.5 text-right">
                      <Link href={
                        String(v.status || "").toLowerCase() === "draft"
                          ? "/admin/verifications?filter=draft"
                          : String(v.status || "").toLowerCase() === "verified"
                            ? "/admin/verifications?filter=verified"
                            : String(v.status || "").toLowerCase() === "rejected"
                              ? "/admin/verifications?filter=rejected"
                              : String(v.status || "").toLowerCase() === "suspended"
                                ? "/admin/verifications?filter=suspended"
                                : "/admin/verifications?filter=pending"
                      } className="text-emerald-700 underline">Review</Link>
                    </td>
                  </tr>
                ))}
                {vendors.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-4 text-muted">{vendorError ? "Could not load vendor applications. Please retry." : "No vendor applications yet."}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {filter === "pending" && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase text-muted">Pending Vendor Verifications ({pendingVendors.length})</h2>
          <div className="mt-3 space-y-3">
            {pendingVendors.map((v) => (
              <div key={v.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-forest-deep">{v.business_name}</p>
                    <p className="text-xs text-muted">{v.city || "—"} • {String(v.status || "").replace(/_/g, " ")}</p>
                  </div>
                  <Link href="/admin/verifications" className="rounded-xl bg-forest px-3 py-1.5 text-xs font-medium text-white">
                    Open Verification Center
                  </Link>
                </div>
              </div>
            ))}
            {pendingVendors.length === 0 && <p className="text-sm text-muted">{vendorError ? "Could not load vendor applications. Please retry." : "No pending verifications."}</p>}
          </div>
        </section>
      )}

      {filter === "incomplete" && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase text-muted">Incomplete Vendor Applications</h2>
          <div className="mt-3 space-y-3">
            {incompleteVendors.map((v) => (
              <div key={v.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
                <p className="font-semibold text-forest-deep">{v.business_name}</p>
                <p className="text-xs text-muted">Draft • {v.created_at ? new Date(v.created_at).toLocaleDateString("en-BD") : "—"}</p>
              </div>
            ))}
            {incompleteVendors.length === 0 && <p className="text-sm text-muted">{vendorError ? "Could not load vendor applications. Please retry." : "No incomplete applications."}</p>}
          </div>
        </section>
      )}
    </div>
  );
}