import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { updateCustomerProfileAction } from "@/lib/actions/customer-profile";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profileRaw } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const p = (profileRaw as any) || {};
  const isOrg = String(p.customer_type || "individual") === "organization";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-forest-deep">My Profile</h1>
      <p className="mt-1 text-xs text-muted">{user.email} • {isOrg ? "Organization" : "Individual"}</p>

      <form action={updateCustomerProfileAction} className="mt-6 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <input type="hidden" name="customer_type" value={isOrg ? "organization" : "individual"} />

        {isOrg ? (
          <>
            <div>
              <label className="text-sm font-medium">Organization name</label>
              <input name="org_name" defaultValue={p.org_name || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium">Organization type</label>
              <select name="org_type" defaultValue={p.org_type || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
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

        <div>
          <label className="text-sm font-medium">Phone</label>
          <input name="phone" defaultValue={p.phone || ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>

        <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">Save Profile</button>
      </form>

      <div className="mt-6 space-y-2">
        <Link href="/dashboard/activity" className="block rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">My Activity</Link>
        <Link href="/notifications" className="block rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">Notifications</Link>
      </div>

      <form action={signOutAction} className="mt-6">
        <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-100">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </form>
    </div>
  );
}