import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Store, Eye, UtensilsCrossed, ShieldCheck, MessageSquare, Bell,
  LogOut, User as UserIcon, ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";

export const dynamic = "force-dynamic";

export default async function VendorSettingsPage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vmRaw } = await supabase
    .from("vendor_members")
    .select("vendor_id, vendors(business_name, status, slug)")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();
  const vm = vmRaw as any;
  const vendor = vm?.vendors;

  const { count: unread } = await supabase
    .from("notifications").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).eq("is_read", false);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-forest-deep">Settings</h1>
      <p className="mt-1 text-xs text-muted">
        {vendor?.business_name || "My Business"} • Signed in as {user.email}
      </p>

      <div className="mt-6 space-y-2">
        <Link href="/vendor/profile-builder" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2"><Store className="h-4 w-4 text-forest" /> Business Profile</span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
        <Link href="/vendor/preview" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2"><Eye className="h-4 w-4 text-forest" /> Preview Public Profile</span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
        <Link href="/vendor/menu" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2"><UtensilsCrossed className="h-4 w-4 text-forest" /> Food Menu & Packages</span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
        <Link href="/vendor/onboarding" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-forest" /> Verification & Documents</span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
        <Link href="/messages" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2"><MessageSquare className="h-4 w-4 text-forest" /> Messages</span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
        <Link href="/notifications" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2">
            <Bell className="h-4 w-4 text-forest" /> Notifications
            {typeof unread === "number" && unread > 0 && (
              <span className="rounded-full bg-terracotta px-1.5 text-[10px] text-white">{unread}</span>
            )}
          </span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
        <Link href="/profile" className="flex items-center justify-between rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm hover:bg-gray-50">
          <span className="inline-flex items-center gap-2"><UserIcon className="h-4 w-4 text-forest" /> Personal Account</span>
          <ArrowRight className="h-4 w-4 text-muted" />
        </Link>
      </div>

      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-cream/40 p-4 text-xs text-muted">
        <p><strong>Password / Security:</strong> Use "Forgot password" on the login page to reset your password.</p>
        <p className="mt-1">Account deletion or business closure: contact support.</p>
      </div>

      <form action={signOutAction} className="mt-6">
        <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-100">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </form>
    </div>
  );
}