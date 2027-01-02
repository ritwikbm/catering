import { activeVendor } from "@/lib/active-vendor";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, Store, Eye, UtensilsCrossed, ShieldCheck, MessageSquare, Bell, Activity, ExternalLink, User as UserIcon, Building2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { updateCustomerProfileAction, updateBasicProfileAction } from "@/lib/actions/customer-profile";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profileRaw }, { data: rolesRaw }, { data: vmRaw }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, avatar_url, locale, created_at, updated_at, contact_verified, is_suspended, customer_type, org_name, org_type, contact_person, cover_url, email, city, about").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(id, business_name, city, district, status, logo_url)"), user.id),
  ]);

  const p = (profileRaw as any) || {};
  const roles: string[] = ((rolesRaw ?? []) as any[]).map((r) => String(r.role || ""));
  const vendor = (vmRaw as any)?.vendors;
  const isVendor = Boolean(vendor) || roles.includes("vendor");
  const isOrg = String(p.customer_type || "individual") === "organization";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-forest-deep">My Profile</h1>
      <p className="mt-1 text-xs text-muted">{user.email} • {isVendor ? "Vendor Account" : isOrg ? "Organization Customer" : "Individual Customer"}</p>

      {sp.saved && <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Profile saved.</div>}
      {sp.error && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {String(sp.error) === "invalid_image" ? "Invalid image. Use JPG/PNG/WebP under 5 MB." : decodeURIComponent(String(sp.error))}
        </div>
      )}

      {isVendor ? (
        <>
          <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="flex items-start gap-4">
              {vendor?.logo_url ? (
                <img src={vendor.logo_url} alt="Logo" className="h-16 w-16 rounded-xl border border-charcoal/10 object-cover" />
              ) : (
                <div className="grid h-16 w-16 place-items-center rounded-xl bg-forest text-xl font-bold text-white">
                  {String(vendor?.business_name || "V").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest-deep">{vendor?.business_name || "My Business"}</p>
                <p className="text-xs text-muted">{vendor?.city || ""}{vendor?.district ? `, ${vendor.district}` : ""}</p>
                <p className="mt-1 text-xs">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${
                    String(vendor?.status || "").toLowerCase() === "verified" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                  }`}>{String(vendor?.status || "draft").replace(/_/g, " ")}</span>
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <Link href="/vendor/profile-builder" className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-3 py-2 font-medium hover:bg-gray-50"><Store className="h-4 w-4" /> Edit Business Profile</Link>
              <Link href="/vendor/preview" className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-3 py-2 font-medium hover:bg-gray-50"><Eye className="h-4 w-4" /> Preview Public Profile</Link>
              <Link href="/vendor/menu" className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-3 py-2 font-medium hover:bg-gray-50"><UtensilsCrossed className="h-4 w-4" /> Menu & Packages</Link>
              <Link href="/vendor/onboarding" className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-3 py-2 font-medium hover:bg-gray-50"><ShieldCheck className="h-4 w-4" /> Verification & Docs</Link>
            </div>
          </div>

          <form action={updateBasicProfileAction} className="mt-6 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <h2 className="font-semibold text-forest-deep">Personal Account Info</h2>
            <div>
              <label className="text-sm font-medium">Full name / Owner name</label>
              <input name="full_name" defaultValue={p.full_name || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium">Phone</label>
              <input name="phone" defaultValue={p.phone || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">Save Personal Info</button>
          </form>
        </>
      ) : (
        <>
          {/* Public profile header */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              {p.avatar_url ? (
                <img src={p.avatar_url} alt="Avatar" className="h-14 w-14 rounded-xl border border-charcoal/10 object-cover" />
              ) : (
                <div className="grid h-14 w-14 place-items-center rounded-xl bg-forest text-lg font-bold text-white">
                  {isOrg ? <Building2 className="h-6 w-6" /> : <UserIcon className="h-6 w-6" />}
                </div>
              )}
              <div>
                <p className="font-semibold text-forest-deep">{isOrg ? (p.org_name || p.contact_person || "Organization") : (p.full_name || "Customer")}</p>
                <p className="text-xs text-muted">{isOrg ? "Organization" : "Individual"} customer</p>
              </div>
            </div>
            <Link href={`/customers/${user.id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-medium text-white">
              <ExternalLink className="h-3.5 w-3.5" /> View Public Profile
            </Link>
          </div>

          <form action={updateCustomerProfileAction} encType="multipart/form-data" className="mt-6 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <input type="hidden" name="customer_type" value={isOrg ? "organization" : "individual"} />
            <h2 className="font-semibold text-forest-deep">Profile Details</h2>

            {isOrg ? (
              <>
                <div>
                  <label className="text-sm font-medium">Organization name</label>
                  <input name="org_name" defaultValue={p.org_name || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium">Organization type</label>
                  <select name="org_type" defaultValue={p.org_type || "corporate"} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                    <option value="corporate">Corporate Company</option>
                    <option value="university">University / Institution</option>
                    <option value="ngo">NGO / Non-profit</option>
                    <option value="government">Government / Public Institution</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Contact person</label>
                  <input name="contact_person" defaultValue={p.contact_person || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                </div>
              </>
            ) : (
              <div>
                <label className="text-sm font-medium">Full name</label>
                <input name="full_name" defaultValue={p.full_name || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Phone</label>
                <input name="phone" defaultValue={p.phone || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium">City</label>
                <input name="city" defaultValue={p.city || ""} placeholder="e.g. Dhaka" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">About (short bio)</label>
              <textarea name="about" rows={3} defaultValue={p.about || ""} placeholder="Tell vendors a bit about yourself or your organization..." className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
            </div>

            <div className="grid gap-4 border-t border-charcoal/10 pt-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium">{isOrg ? "Logo" : "Profile photo"}</label>
                {p.avatar_url && (
                  <div className="mt-2 space-y-2">
                    <img src={p.avatar_url} alt="avatar" className="h-16 w-16 rounded-xl border border-charcoal/10 object-cover" />
                    <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" name="remove_avatar" /> Remove current</label>
                  </div>
                )}
                <input name="avatar" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" />
              </div>
              <div>
                <label className="text-sm font-medium">Cover photo</label>
                {p.cover_url && (
                  <div className="mt-2 space-y-2">
                    <img src={p.cover_url} alt="cover" className="h-16 w-32 rounded-xl border border-charcoal/10 object-cover" />
                    <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" name="remove_cover" /> Remove current</label>
                  </div>
                )}
                <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" />
              </div>
            </div>

            <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">Save Profile</button>
          </form>
        </>
      )}

      {!isVendor && (
        <div className="mt-6 space-y-2">
          <Link href="/dashboard/activity" className="flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50"><Activity className="h-4 w-4" /> My Activity</Link>
          <Link href="/messages" className="flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50"><MessageSquare className="h-4 w-4" /> Messages</Link>
          <Link href="/notifications" className="flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50"><Bell className="h-4 w-4" /> Notifications</Link>
        </div>
      )}

      <form action={signOutAction} className="mt-6">
        <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-100">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </form>
    </div>
  );
}