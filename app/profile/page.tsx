import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, ArrowRight, BriefcaseBusiness, CalendarDays, Camera,
  CheckCircle2, ChevronRight, MapPin, Pencil, Settings, ShieldCheck,
  Star, UtensilsCrossed, UserRound
} from "lucide-react";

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
  let serviceAreas: any[] = [];
  if (membership?.vendor_id) {
    const [{ data: vendorRows }, { data: areas }] = await Promise.all([
      supabase.rpc("get_my_vendor_profile"),
      supabase.from("vendor_service_areas").select("area, city").eq("vendor_id", membership.vendor_id).eq("is_active", true),
    ]);
    vendor = Array.isArray(vendorRows) ? vendorRows[0] : vendorRows;
    serviceAreas = areas ?? [];
  }

  const name = profile?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "Your account";
  const verified = ["verified", "approved"].includes(String(vendor?.status || "").toLowerCase());
  const gallery: string[] = Array.isArray(vendor?.gallery_urls) ? vendor.gallery_urls.filter(Boolean).slice(0, 8) : [];
  const specialties: string[] = Array.isArray(vendor?.service_categories) ? vendor.service_categories.filter(Boolean) : [];
  const areaLabels = serviceAreas.map((x) => x.area || x.city).filter(Boolean);
  const location = [vendor?.city, vendor?.district].filter(Boolean).join(", ");

  return (
    <main className="mx-auto w-full max-w-3xl px-0 pb-10 sm:px-5 sm:py-7">
      <div className="flex items-center justify-between px-4 py-3 sm:px-0">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A45D41]">CaterHub account</p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-[#263A30]">My Profile</h1>
        </div>
        <Link href="/profile/settings" aria-label="Profile settings" className="grid h-10 w-10 place-items-center rounded-full border border-[#EAE3D9] bg-white text-[#59645A] shadow-sm transition hover:bg-[#F8F5F0]">
          <Settings className="h-5 w-5" />
        </Link>
      </div>

      {vendor ? (
        <>
          <section className="overflow-hidden border-y border-[#EEE7DE] bg-white sm:rounded-3xl sm:border">
            <div className="relative h-36 bg-[#D9D0C2] sm:h-48">
              {vendor.cover_url ? (
                <img src={vendor.cover_url} alt="Business cover" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#344B3D] via-[#65745D] to-[#C18A61]">
                  <BriefcaseBusiness className="h-12 w-12 text-white/65" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
              <Link href="/vendor/preview" className="absolute right-3 top-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-black/35 px-3 text-xs font-medium text-white backdrop-blur-sm">
                View public profile <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="px-4 pb-5 sm:px-6">
              <div className="-mt-10 flex items-end gap-3 sm:-mt-12">
                <div className="grid h-[76px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-2xl border-[4px] border-white bg-[#F3EEE6] text-[#A45D41] shadow-md sm:h-[92px] sm:w-[92px]">
                  {vendor.logo_url ? <img src={vendor.logo_url} alt="Business logo" className="h-full w-full object-cover" /> : <BriefcaseBusiness className="h-8 w-8" />}
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="max-w-full truncate text-lg font-bold text-[#263A30] sm:text-xl">{vendor.business_name || "Your business"}</h2>
                    {verified && <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2876D2] text-white" title="Verified business"><CheckCircle2 className="h-3.5 w-3.5" /></span>}
                  </div>
                  <p className="mt-0.5 text-xs text-[#817D75]">{vendor.business_type?.replace(/_/g, " ") || "Catering & Event Services"}</p>
                </div>
              </div>

              {vendor.tagline && <p className="mt-4 text-sm font-semibold leading-5 text-[#39483D]">{vendor.tagline}</p>}
              {vendor.description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#6F716B]">{vendor.description}</p>}

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#77766F]">
                {location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#B76543]" />{location}</span>}
                {areaLabels.length > 0 && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#B76543]" />Serves {areaLabels.slice(0, 3).join(", ")}{areaLabels.length > 3 ? " +" : ""}</span>}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2">
                <Link href="/vendor/profile-builder" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#B85F3D] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A95133]">
                  <Pencil className="h-4 w-4" /> Edit profile
                </Link>
                <Link href="/vendor/menu" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DED8CE] bg-white px-3 py-2.5 text-sm font-semibold text-[#344638] transition hover:bg-[#F8F6F2]">
                  <UtensilsCrossed className="h-4 w-4" /> View menu
                </Link>
              </div>
            </div>
          </section>

          {verified && (
            <section className="mx-4 mt-4 flex items-center gap-3 rounded-2xl border border-[#E7E3D6] bg-[#F8F5EA] p-3.5 sm:mx-0">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E7F1E5] text-[#36804B]"><ShieldCheck className="h-6 w-6" /></span>
              <div className="min-w-0"><p className="text-sm font-semibold text-[#344638]">Verified business</p><p className="mt-0.5 text-xs leading-5 text-[#77766F]">Your business details have been verified by CaterHub.</p></div>
              <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-[#36804B]" />
            </section>
          )}

          {(specialties.length > 0) && (
            <section className="mt-5 px-4 sm:px-0">
              <h3 className="text-base font-bold text-[#263A30]">Specialties</h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {specialties.slice(0, 8).map((item, i) => <span key={item + i} className="rounded-full border border-[#E8DED2] bg-[#FBF8F3] px-3 py-1.5 text-xs font-medium text-[#68594D]">{item}</span>)}
              </div>
            </section>
          )}

          {vendor.description && (
            <section className="mt-5 px-4 sm:px-0">
              <div className="flex items-center justify-between"><h3 className="text-base font-bold text-[#263A30]">About the business</h3><Link href="/vendor/profile-builder" className="text-xs font-semibold text-[#B85F3D]">Edit</Link></div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#686B64]">{vendor.description}</p>
            </section>
          )}

          <section className="mt-6 px-4 sm:px-0">
            <div className="flex items-center justify-between">
              <div><h3 className="text-base font-bold text-[#263A30]">Food & event gallery</h3><p className="mt-0.5 text-xs text-[#89847C]">A glimpse of your work</p></div>
              <Link href="/vendor/profile-builder" className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85F3D]">Manage photos <ChevronRight className="h-3.5 w-3.5" /></Link>
            </div>
            {gallery.length > 0 ? (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {gallery.map((src, i) => <div key={src + i} className="aspect-square overflow-hidden rounded-xl bg-[#F1ECE4]"><img src={src} alt={`Business gallery photo ${i + 1}`} className="h-full w-full object-cover" /></div>)}
                <Link href="/vendor/profile-builder" className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#D9CFC1] bg-[#FBF9F5] text-[#A45D41]"><Camera className="h-5 w-5" /><span className="text-[11px] font-semibold">Add photos</span></Link>
              </div>
            ) : (
              <Link href="/vendor/profile-builder" className="mt-3 flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9CFC1] bg-[#FBF9F5] text-center">
                <Camera className="h-6 w-6 text-[#A45D41]" /><span className="mt-2 text-sm font-semibold text-[#39483D]">Add your food and event photos</span><span className="mt-1 text-xs text-[#89847C]">Show customers what your business does best</span>
              </Link>
            )}
          </section>

          <section className="mt-6 border-y border-[#EEE7DE] bg-white sm:rounded-2xl sm:border">
            <div className="grid grid-cols-3 divide-x divide-[#EEE7DE]">
              <Link href="/vendor/menu" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 text-[#566257] hover:bg-[#FBF9F5]"><UtensilsCrossed className="h-5 w-5 text-[#B76543]" /><span className="text-xs font-semibold">Menu</span></Link>
              <Link href="/vendor/dashboard" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 text-[#566257] hover:bg-[#FBF9F5]"><CalendarDays className="h-5 w-5 text-[#B76543]" /><span className="text-xs font-semibold">Opportunities</span></Link>
              <Link href="/vendor/preview" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 text-[#566257] hover:bg-[#FBF9F5]"><BriefcaseBusiness className="h-5 w-5 text-[#B76543]" /><span className="text-xs font-semibold">Portfolio</span></Link>
            </div>
          </section>
        </>
      ) : (
        <section className="mx-4 overflow-hidden rounded-2xl border border-[#EEE7DE] bg-white p-5 sm:mx-0">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#F4F0E9] text-[#A45D41]"><UserRound className="h-7 w-7" /></span>
            <div className="min-w-0"><h2 className="truncate text-lg font-bold text-[#263A30]">{name}</h2><p className="truncate text-xs text-[#89847C]">{user.email}</p></div>
          </div>
          {profile?.about && <p className="mt-4 text-sm leading-6 text-[#686B64]">{profile.about}</p>}
          {profile?.city && <p className="mt-3 inline-flex items-center gap-1 text-xs text-[#77766F]"><MapPin className="h-3.5 w-3.5" />{profile.city}</p>}
          <Link href="/profile/edit" className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#B85F3D] px-4 py-3 text-sm font-semibold text-white"><Pencil className="h-4 w-4" /> Edit profile</Link>
        </section>
      )}

      <section className="mx-4 mt-5 overflow-hidden rounded-2xl border border-[#EEE7DE] bg-white sm:mx-0">
        <Link href="/profile/edit" className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-[#FBF9F5]">
          <UserRound className="h-4 w-4 text-[#89847C]" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#344638]">Personal information</span><span className="block text-xs text-[#89847C]">Name, phone and account details</span></span><ChevronRight className="h-4 w-4 text-[#A69D91]" />
        </Link>
        <Link href="/profile/settings" className="flex min-h-14 items-center gap-3 border-t border-[#F0EBE4] px-4 py-3 hover:bg-[#FBF9F5]">
          <Settings className="h-4 w-4 text-[#89847C]" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#344638]">Settings</span><span className="block text-xs text-[#89847C]">Account preferences and sign out</span></span><ChevronRight className="h-4 w-4 text-[#A69D91]" />
        </Link>
      </section>
    </main>
  );
}
