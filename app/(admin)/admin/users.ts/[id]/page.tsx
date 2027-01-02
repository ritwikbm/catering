import { activeVendor } from "@/lib/active-vendor";
import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";
import { adminUserAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = await createClient();
  const { data: { user: admin } } = await supabase.auth.getUser();
  if (!admin) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: profileRaw }, { data: rolesRaw }, { data: vmRaw }, { data: ordersRaw }] = await Promise.all([
    supabase.rpc("admin_get_profile", { p_user_id: id }),
    supabase.from("user_roles").select("role").eq("user_id", id),
    activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(business_name, status)"), id),
    supabase.from("orders").select("id, order_number, status, grand_total, event_date").eq("customer_id", id).order("created_at", { ascending: false }).limit(20),
  ]);

  const profile = ((profileRaw ?? []) as any[])[0] as any;
  if (!profile) notFound();

  const roles: string[] = ((rolesRaw ?? []) as any[]).map((r) => String(r.role || ""));
  const vendor = (vmRaw as any)?.vendors;
  const orders: any[] = (ordersRaw ?? []) as any[];

  const typeLabel = roles.includes("admin") ? "Admin" : vendor ? "Vendor" : "Customer";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <BackLink href="/admin/users.ts" label="Back to All Users" className="text-emerald-700" />

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">{profile.full_name || "Unnamed User"}</h1>
          <p className="text-xs text-muted">{profile.email || id}</p>
          <p className="mt-1 text-xs">
            <span className="rounded-full bg-forest-soft px-2 py-0.5 font-medium text-forest">{typeLabel}</span>
            {profile.customer_type === "organization" && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                {profile.org_name || "Organization"}
              </span>
            )}
            {profile.is_suspended && (
              <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700">Suspended</span>
            )}
          </p>
        </div>

        <form action={adminUserAction} className="flex flex-col items-end gap-2">
          <input type="hidden" name="user_id" value={id} />
          <input name="note" placeholder="Admin note / reason" className="h-11 w-full rounded-xl border border-charcoal/15 px-3 text-xs sm:w-56" />
          <button type="submit" name="action" value={profile.is_suspended ? "reactivate" : "suspend"}
            className={`min-h-11 w-full rounded-xl px-3 py-2 text-xs font-medium text-white sm:w-auto ${profile.is_suspended ? "bg-emerald-700" : "bg-red-600"}`}>
            {profile.is_suspended ? "Reactivate Account" : "Suspend Account"}
          </button>
        </form>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 text-sm shadow-card">
          <p className="text-xs font-medium text-muted">Contact</p>
          <p className="mt-1">Email: {profile.email || "—"}</p>
          <p>Phone: {profile.phone || "—"}</p>
          {profile.contact_person && <p>Contact: {profile.contact_person}</p>}
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 text-sm shadow-card">
          <p className="text-xs font-medium text-muted">Roles</p>
          <p className="mt-1">{roles.length ? roles.join(", ") : "customer"}</p>
          {vendor && (
            <>
              <p className="mt-2 text-xs font-medium text-muted">Vendor Business</p>
              <p>{vendor.business_name} <span className="text-xs text-muted">({String(vendor.status || "").replace(/_/g, " ")})</span></p>
            </>
          )}
        </div>
      </div>

      {profile.internal_admin_notes && (
        <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="text-xs font-medium">Internal Admin Note</p>
          <p className="mt-1">{profile.internal_admin_notes}</p>
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-forest-deep">Recent Orders</h2>
        {orders.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card sm:p-6">No orders yet.</div>
        ) : (
          <div className="mt-3 space-y-3">
            {orders.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card text-sm hover:border-forest/40">
                <div>
                  <p className="font-medium text-forest-deep">#{o.order_number}</p>
                  <p className="text-xs text-muted">{o.event_date || ""} • {formatBDT(Number(o.grand_total || 0))} • {customerStatusLabel(o.status)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}