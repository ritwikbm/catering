import { activeVendor } from "@/lib/active-vendor";
import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { signOutAction, signOutAndRedirectAction } from "@/lib/actions/auth";
import { ShieldCheck, Store, LogOut, ArrowRight, UserRound, PlusCircle, LogIn } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("x-caterhub-user-id");
  const userEmail = requestHeaders.get("x-caterhub-user-email") || "";
  const encodedUserName = requestHeaders.get("x-caterhub-user-name") || "";
  let userName = "Your account";
  try {
    if (encodedUserName) userName = decodeURIComponent(encodedUserName);
  } catch {
    // Keep the neutral fallback for malformed headers.
  }

  if (!userId) redirect("/login");

  const supabase: any = await createClient();
  const [{ data: roles }, { data: membership }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userId),
    activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(business_name, business_type, city, district, status)"), userId),
  ]);

  const roleList = (roles ?? []).map((row: any) => String(row.role || ""));
  const isVendor = Boolean(membership?.vendor_id) || roleList.includes("vendor");
  const isAdmin = roleList.includes("admin");
  const vendor = (membership as any)?.vendors;

  return (
    <main className="mx-auto w-full max-w-3xl px-3 py-5 pb-10 sm:px-5 sm:py-9">
      <div className="mb-6">
        <BackLink href="/profile" label="Back to Profile" className="text-[#A45D41] hover:text-[#263A30]" />
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#263A30]">Settings</h1>
        <p className="mt-1 text-sm text-[#77746E]">Business information and account access.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#EEE7DE] bg-white">
        <div className="flex items-center gap-3 border-b border-[#F0EBE4] p-4 sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F4F0E9] text-[#A45D41]"><UserRound className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#263A30]">{userName}</p>
            <p className="truncate text-xs text-[#89847C]">{userEmail || "Email unavailable"}</p>
          </div>
        </div>

        {isVendor && (
          <div className="border-b border-[#F0EBE4] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#A45D41]" />
                <div>
                  <h2 className="text-sm font-semibold text-[#263A30]">Business Information</h2>
                  <p className="mt-0.5 text-xs text-[#89847C]">Your business details shown to customers.</p>
                </div>
              </div>
              <Link href="/vendor/profile-builder" className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-[#F8F5F0] px-3 text-xs font-semibold text-[#A45D41]">
                Edit <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {vendor ? (
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-[#89847C]">Business name</dt><dd className="mt-1 font-medium text-[#263A30]">{vendor.business_name || "Not added"}</dd></div>
                <div><dt className="text-xs text-[#89847C]">Business type</dt><dd className="mt-1 font-medium capitalize text-[#263A30]">{String(vendor.business_type || "Not added").replace(/_/g, " ")}</dd></div>
                <div><dt className="text-xs text-[#89847C]">Location</dt><dd className="mt-1 font-medium text-[#263A30]">{[vendor.city, vendor.district].filter(Boolean).join(", ") || "Not added"}</dd></div>
                <div><dt className="text-xs text-[#89847C]">Verification</dt><dd className="mt-1 font-medium capitalize text-[#263A30]">{vendor.status || "Pending"}</dd></div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-[#77746E]">Business information is not available yet.</p>
            )}
          </div>
        )}

        {!isVendor && (
          <Link href="/profile/edit" className="flex min-h-14 items-center gap-3 border-b border-[#F0EBE4] px-4 py-3 transition-colors hover:bg-[#FCFAF7] sm:px-5">
            <UserRound className="h-4 w-4 text-[#89847C]" />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Personal profile</span><span className="mt-0.5 block text-xs text-[#89847C]">Edit your name, photo and public details</span></span>
            <ArrowRight className="h-4 w-4 text-[#A69D91]" />
          </Link>
        )}

        {isAdmin && (
          <Link href="/admin" className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-[#FCFAF7] sm:px-5">
            <ShieldCheck className="h-4 w-4 text-[#89847C]" />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Admin workspace</span><span className="mt-0.5 block text-xs text-[#89847C]">Platform administration</span></span>
            <ArrowRight className="h-4 w-4 text-[#A69D91]" />
          </Link>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-[#EEE7DE] bg-white p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-[#263A30]">Account access</h2>
        <p className="mt-1 text-xs leading-5 text-[#89847C]">To use another account, sign out first. Your current account will not be changed or deleted.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <form action={signOutAndRedirectAction}>
            <input type="hidden" name="destination" value="/login" />
            <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#DED8CE] bg-white px-4 py-3 text-sm font-semibold text-[#344638] hover:bg-[#FCFAF7]">
              <LogIn className="h-4 w-4" /> Sign in to another account
            </button>
          </form>
          <form action={signOutAndRedirectAction}>
            <input type="hidden" name="destination" value="/register" />
            <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#DED8CE] bg-white px-4 py-3 text-sm font-semibold text-[#344638] hover:bg-[#FCFAF7]">
              <PlusCircle className="h-4 w-4" /> Create a new account
            </button>
          </form>
        </div>
        <form action={signOutAction} className="mt-3">
          <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E7C7BB] bg-[#FFF8F5] px-4 py-3 text-sm font-semibold text-[#A44F3D] transition-colors hover:bg-[#FBEDE7] sm:w-auto">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </form>
      </section>

      <p className="mt-4 text-xs leading-5 text-[#89847C]">For permanent account deletion, contact CaterHub support. Account deletion is not available as a self-service action yet.</p>
    </main>
  );
}
