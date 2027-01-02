import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminVendorAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminVendorsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: vendors } = await supabase.rpc("admin_list_vendors", {
    p_limit: 500,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Vendor Management</h1>
      <p className="mt-1 text-sm text-muted">Approve, suspend or reactivate vendors and inspect their business details.</p>

      <div className="mt-6 space-y-4">
        {(vendors ?? []).map((v: any) => (
          <div key={v.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-forest-deep">{v.business_name}</h2>
                  <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-xs font-medium capitalize text-forest">
                    {String(v.status).replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {v.business_type ?? "—"} • {v.city ?? ""}{v.district ? `, ${v.district}` : ""} • {v.phone ?? "no phone"}
                </p>
                {v.admin_notes && (
                  <p className="mt-2 text-xs text-muted">Admin note: {v.admin_notes}</p>
                )}
                {v.slug && (
                  <Link href={`/caterers/${v.slug}`} target="_blank" className="mt-2 inline-block text-xs text-emerald-700 underline">
                    View public profile
                  </Link>
                )}
              </div>

              <form action={adminVendorAction} className="space-y-2">
                <input type="hidden" name="vendor_id" value={v.id} />
                <input
                  name="note"
                  placeholder="Admin note / reason"
                  className="block h-9 w-64 rounded-xl border border-charcoal/15 px-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" name="action" value="approve" className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white">Approve</button>
                  <button type="submit" name="action" value="reject" className="rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-medium text-white">Reject</button>
                  <button type="submit" name="action" value="suspend" className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-medium text-white">Suspend</button>
                  <button type="submit" name="action" value="reactivate" className="rounded-xl border border-charcoal/20 bg-white px-3 py-1.5 text-xs font-medium">Reactivate</button>
                </div>
              </form>
            </div>
          </div>
        ))}
        {(vendors ?? []).length === 0 && <p className="text-sm text-muted">No vendors registered yet.</p>}
      </div>
    </div>
  );
}