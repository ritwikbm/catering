import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminUserAction } from "@/lib/actions/admin-control";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const q = String(sp?.q || "").trim();

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  let query = supabase.from("profiles").select("*")
    .order("created_at", { ascending: false }).limit(100);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);

  const [{ data: profilesRaw }, { data: rolesRaw }, { data: vendorMembersRaw }] =
    await Promise.all([
      query,
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("vendor_members").select("user_id, vendor_id"),
    ]);

  const profiles: any[] = (profilesRaw ?? []) as any[];
  const roles: any[] = (rolesRaw ?? []) as any[];
  const vendorMembers: any[] = (vendorMembersRaw ?? []) as any[];

  const roleMap = new Map<string, string[]>();
  roles.forEach((r) => {
    const arr = roleMap.get(r.user_id) ?? [];
    arr.push(String(r.role || ""));
    roleMap.set(r.user_id, arr);
  });
  const vendorSet = new Set(vendorMembers.map((v) => String(v.user_id || "")));

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4 sm:py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">User Management</h1>

      <form className="mt-4 grid grid-cols-1 gap-2 sm:flex">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by name or email..."
          className="h-11 min-w-0 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm sm:h-10 sm:flex-1"
        />
        <button type="submit" className="min-h-11 w-full rounded-xl bg-forest px-4 text-sm font-medium text-white sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-6 space-y-4">
        {profiles.map((p) => {
          const uRoles = roleMap.get(p.id) ?? [];
          const isVendor = vendorSet.has(p.id);
          const typeLabel = uRoles.includes("admin") ? "Admin" : isVendor ? "Vendor" : "Customer";

          return (
            <div key={p.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest-deep">{p.full_name || "Unnamed User"}</p>
                  <p className="text-xs text-muted">{p.email || p.id}</p>
                  <p className="mt-1 text-xs">
                    <span className="rounded-full bg-forest-soft px-2 py-0.5 font-medium text-forest">
                      {typeLabel}
                    </span>
                    {p.customer_type === "organization" && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                        {p.org_name || "Organization"}
                      </span>
                    )}
                    {p.is_suspended && (
                      <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700">
                        Suspended
                      </span>
                    )}
                  </p>
                  {p.internal_admin_notes && (
                    <p className="mt-2 text-xs text-muted">Admin note: {p.internal_admin_notes}</p>
                  )}
                </div>

                <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center sm:w-auto">
                  <Link
                    href={`/admin/users.ts?q=${encodeURIComponent(p.email || p.full_name || "")}`}
                    className="rounded-xl border border-charcoal/15 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
                  >
                    View Details
                  </Link>

                  {!uRoles.includes("admin") && (
                    <form action={adminUserAction} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="user_id" value={p.id} />
                      <input
                        name="note"
                        placeholder="Admin note / reason"
                        className="h-11 w-full min-w-0 rounded-xl border border-charcoal/15 px-3 text-sm sm:h-9 sm:w-44 sm:px-2 sm:text-xs"
                      />
                      <button
                        type="submit"
                        name="action"
                        value={p.is_suspended ? "reactivate" : "suspend"}
                        className={`min-h-11 w-full rounded-xl px-3 text-sm font-medium text-white sm:h-9 sm:min-h-0 sm:w-auto sm:text-xs ${
                          p.is_suspended ? "bg-emerald-700" : "bg-red-600"
                        }`}
                      >
                        {p.is_suspended ? "Reactivate" : "Suspend"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {profiles.length === 0 && <p className="text-sm text-muted">No users found.</p>}
      </div>
    </div>
  );
}