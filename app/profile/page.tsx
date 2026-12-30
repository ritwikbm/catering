import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, BriefcaseBusiness, Settings, UserRound, UtensilsCrossed, ShieldCheck, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, avatar_url, city, about").eq("id", user.id).maybeSingle(),
    supabase.from("vendor_members").select("vendor_id").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle(),
  ]);

  let vendor: any = null;
  if (membership?.vendor_id) {
    const { data } = await supabase.rpc("get_my_vendor_profile");
    vendor = Array.isArray(data) ? data[0] : data;
  }

  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "Your account";
  const verified = ["verified", "approved"].includes(String(vendor?.status || "").toLowerCase());

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-3 py-5 pb-12 sm:px-5 sm:py-9">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A69D91]">CaterHub account</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#263A30]">Profile</h1>
        <p className="mt-1 text-sm text-[#77746E]">Your account and business information in one place.</p>
      </header>

      {vendor ? (
        <section className="overflow-hidden rounded-2xl border border-[#EEE7DE] bg-white">
          <div className="relative h-28 bg-gradient-to-r from-[#263A30] to-[#55715F] sm:h-36">
            {vendor.cover_url && <img src={vendor.cover_url} alt="" className="h-full w-full object-cover" />}
          </div>
          <div className="px-4 pb-4 sm:px-5">
            <div className="-mt-8 flex items-end gap-3">
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-[#F4F0E9] text-[#A45D41] shadow-sm">
                {vendor.logo_url ? <img src={vendor.logo_url} alt="" className="h-full w-full object-cover" /> : <BriefcaseBusiness className="h-7 w-7" />}
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold text-[#263A30]">{vendor.business_name || "Your business"}</h2>
                  {verified && <Badge variant="success"><ShieldCheck className="mr-1 h-3 w-3" />Verified</Badge>}
                </div>
                <p className="text-xs text-[#89847C]">{vendor.business_type?.replace(/_/g, " ") || "Catering business"}</p>
              </div>
            </div>
            {vendor.tagline && <p className="mt-3 text-sm font-medium text-[#555B53]">{vendor.tagline}</p>}
            {vendor.description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#77746E]">{vendor.description}</p>}
            {(vendor.city || vendor.district) && <p className="mt-3 inline-flex items-center gap-1 text-xs text-[#89847C]"><MapPin className="h-3.5 w-3.5" />{[vendor.city, vendor.district].filter(Boolean).join(", ")}</p>}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link href="/vendor/profile-builder" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#263A30] px-4 py-3 text-sm font-semibold text-white">Manage Business Profile <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/vendor/preview" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#DED5C9] px-4 py-3 text-sm font-medium text-[#39483D]">Preview Public Profile</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#EEE7DE] bg-white p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#F4F0E9] text-[#A45D41]"><UserRound className="h-6 w-6" /></span>
            <div className="min-w-0"><h2 className="truncate text-base font-semibold text-[#263A30]">{displayName}</h2><p className="truncate text-xs text-[#89847C]">{user.email}</p></div>
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#EEE7DE] bg-white">
        <div className="border-b border-[#F0EBE4] px-4 py-3"><h2 className="text-sm font-semibold text-[#263A30]">Account details</h2></div>
        <Link href="/profile/edit" className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-[#FCFAF7]">
          <UserRound className="h-4 w-4 text-[#89847C]" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Personal information</span><span className="block text-xs text-[#89847C]">Name, phone, photo and contact details</span></span><ArrowRight className="h-4 w-4 text-[#A69D91]" />
        </Link>
        {vendor && <Link href="/vendor/menu" className="flex min-h-14 items-center gap-3 border-t border-[#F0EBE4] px-4 py-3 hover:bg-[#FCFAF7]"><UtensilsCrossed className="h-4 w-4 text-[#89847C]" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Food menu & packages</span><span className="block text-xs text-[#89847C]">Manage the items customers can order</span></span><ArrowRight className="h-4 w-4 text-[#A69D91]" /></Link>}
        <Link href="/profile/settings" className="flex min-h-14 items-center gap-3 border-t border-[#F0EBE4] px-4 py-3 hover:bg-[#FCFAF7]"><Settings className="h-4 w-4 text-[#89847C]" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#263A30]">Settings</span><span className="block text-xs text-[#89847C]">Account preferences and sign out</span></span><ArrowRight className="h-4 w-4 text-[#A69D91]" /></Link>
      </section>
    </main>
  );
}
