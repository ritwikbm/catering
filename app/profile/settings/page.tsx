import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { ShieldCheck, UserRound, Store, LockKeyhole, LogOut, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: roles }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("vendor_members").select("vendor_id").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
  ]);

  const roleList = (roles ?? []).map((row: any) => String(row.role || ""));
  const isVendor = Boolean(membership?.vendor_id) || roleList.includes("vendor");
  const isAdmin = roleList.includes("admin");

  return (
    <main className="mx-auto w-full max-w-3xl px-3 py-5 pb-10 sm:px-5 sm:py-9">
      <div className="mb-6">
        <Link href="/profile" className="text-xs font-medium text-[#A45D41] hover:text-[#263A30]">← Profile</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#263A30]">Profile settings</h1>
        <p className="mt-1 text-sm text-[#77746E]">Manage your CaterHub account and sign-in settings.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#EEE7DE] bg-white">
        <div className="flex items-center gap-3 border-b border-[#F0EBE4] p-4 sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F4F0E9] text-[#A45D41]"><UserRound className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#263A30]">{profile?.full_name || "Your account"}</p>
            <p className="truncate text-xs text-[#89847C]">{user.email || "Email unavailable"}</p>
          </div>
        </div>

        <Link href="/profile" className="flex min-h-14 items-center gap-3 border-b border-[#F0EBE4] px-4 py-3 transition-colors hover:bg-[#FCFAF7] sm:px-5">
          <UserRound className="h-4 w-4 text-[#89847C]" />
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Edit personal profile</span><span className="mt-0.5 block text-xs text-[#89847C]">Name, phone, photo and public details</span></span>
          <ArrowRight className="h-4 w-4 text-[#A69D91]" />
        </Link>

        {isVendor && (
          <Link href="/vendor/profile-builder" className="flex min-h-14 items-center gap-3 border-b border-[#F0EBE4] px-4 py-3 transition-colors hover:bg-[#FCFAF7] sm:px-5">
            <Store className="h-4 w-4 text-[#89847C]" />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Business profile</span><span className="mt-0.5 block text-xs text-[#89847C]">Business identity, photos and service areas</span></span>
            <ArrowRight className="h-4 w-4 text-[#A69D91]" />
          </Link>
        )}

        {isAdmin && (
          <Link href="/admin" className="flex min-h-14 items-center gap-3 border-b border-[#F0EBE4] px-4 py-3 transition-colors hover:bg-[#FCFAF7] sm:px-5">
            <ShieldCheck className="h-4 w-4 text-[#89847C]" />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Admin workspace</span><span className="mt-0.5 block text-xs text-[#89847C]">Platform administration</span></span>
            <ArrowRight className="h-4 w-4 text-[#A69D91]" />
          </Link>
        )}

        <Link href="/forgot-password" className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-[#FCFAF7] sm:px-5">
          <LockKeyhole className="h-4 w-4 text-[#89847C]" />
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Password & security</span><span className="mt-0.5 block text-xs text-[#89847C]">Reset your account password</span></span>
          <ArrowRight className="h-4 w-4 text-[#A69D91]" />
        </Link>
      </section>

      <section className="mt-5 rounded-2xl border border-[#EEE7DE] bg-white p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-[#263A30]">Sign out</h2>
        <p className="mt-1 text-xs leading-5 text-[#89847C]">Sign out of this device. You can log back in at any time.</p>
        <form action={signOutAction} className="mt-4">
          <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E7C7BB] bg-[#FFF8F5] px-4 py-3 text-sm font-semibold text-[#A44F3D] transition-colors hover:bg-[#FBEDE7] sm:w-auto">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </form>
      </section>

      <p className="mt-4 text-xs leading-5 text-[#89847C]">For permanent account deletion, contact CaterHub support. Account deletion is not available as a self-service action yet.</p>
    </main>
  );
}
