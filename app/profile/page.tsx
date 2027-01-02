import { readOriginProfile, readOriginIdentity } from "@/lib/supabase/origin-profile";
import { activeVendor } from "@/lib/active-vendor";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VendorProfileView } from "@/components/vendor/vendor-profile-view";
import { MapPin, Pencil, Settings, Building2, Heart, SlidersHorizontal } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const identity = await readOriginIdentity();
  if (!identity) redirect("/login");
  const userId = identity.id;
  const userEmail = identity.email;

  const supabase: any = await createClient();
  const [guard, { data: profile }, { data: membership, error: membershipError }, { data: savedCaterers }] = await Promise.all([
    readOriginProfile(userId),
    supabase
      .from("profiles")
      .select("full_name, avatar_url, cover_url, city, about, customer_type, org_name, org_type, contact_person, preferences")
      .eq("id", userId)
      .maybeSingle(),
    activeVendor(supabase.from("vendor_members").select("vendor_id"), userId),
    supabase
      .from("favourites")
      .select("id, vendor_id, vendor:vendors(id, business_name, slug, logo_url, city)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  if (!guard || membershipError || (!membership?.vendor_id && !profile)) {
    return <p role="alert" className="p-6">Could not load your profile. Please retry.</p>;
  }

  if (membership?.vendor_id) {
    const vendorId = String(membership.vendor_id);
    const [{ data: vendorRows }, { data: areas }, { data: packages }, { data: menuItems, error: menuError }, { data: reviews, error: reviewError }] =
      await Promise.all([
        supabase.rpc("get_my_vendor_profile"),
        supabase
          .from("vendor_service_areas")
          .select("id, area, city")
          .eq("vendor_id", vendorId)
          .eq("is_active", true),
        supabase
          .from("catering_packages")
          .select("*")
          .eq("vendor_id", vendorId)
          .eq("is_available", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("menu_items")
          .select("*, categories(name)")
          .eq("vendor_id", vendorId)
          .eq("is_available", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("reviews")
          .select("rating, comment, created_at")
          .eq("vendor_id", vendorId)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    const vendor = (Array.isArray(vendorRows) ? vendorRows : [vendorRows])
      .find((row: any) => String(row?.id) === vendorId);

    if (vendor) {
      return (
        <VendorProfileView
          vendor={vendor}
          packages={packages ?? []}
          menuItems={menuItems ?? []}
          menuUnavailable={Boolean(menuError)}
          reviewsUnavailable={Boolean(reviewError)}
          areas={areas ?? []}
          reviews={reviews ?? []}
          preview={true}
        />
      );
    }

    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-10">
        <section className="rounded-2xl border border-[#EEE7DE] bg-white p-6">
          <h1 className="text-xl font-semibold text-[#263A30]">Business profile unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-[#77746E]">
            Your vendor membership exists, but the business profile could not be loaded.
          </p>
          <Link href="/vendor/profile-builder" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#B85F3D] px-4 py-3 text-sm font-semibold text-white">
            Open Business Information
          </Link>
        </section>
      </main>
    );
  }

  const isOrganization = profile?.customer_type === "organization";
  const name = isOrganization ? (profile?.org_name || profile?.contact_person || "Your organization") : (profile?.full_name || userEmail.split("@")[0] || "Your account");
  const preferences = profile?.preferences && typeof profile.preferences === "object" ? profile.preferences : {};
  return (
    <main className="mx-auto w-full max-w-3xl [overflow-wrap:anywhere] px-3 pb-10 pt-5 sm:px-5 sm:py-9">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A45D41]">CaterHub account</p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-[#263A30]">My Profile</h1>
        </div>
        <Link href="/profile/settings" aria-label="Profile settings" title="Settings" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#EAE3D9] bg-white text-[#59645A] shadow-sm transition hover:bg-[#F8F5F0]">
          <Settings className="h-5 w-5" />
        </Link>
      </div>

      <section className="overflow-hidden rounded-3xl border border-[#EEE7DE] bg-white shadow-sm">
        <div className="relative z-0 h-36 bg-[#E5EAE1] sm:h-48">
          {profile?.cover_url ? (
            <img src={profile.cover_url} alt="Profile cover" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#E8EDE5] via-[#DCE6DC] to-[#F1E9DE]" />
          )}
        </div>
        <div className="relative z-10 px-5 pb-6 text-center sm:px-7">
          <div className="relative z-20 mx-auto -mt-12 grid h-24 w-24 place-items-center overflow-hidden rounded-full border-4 border-white bg-[#E9EFE8] text-forest shadow-lg sm:h-28 sm:w-28">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-3xl font-bold">{String(name).charAt(0).toUpperCase()}</span>
            )}
          </div>
          <h2 className="mt-3 break-words text-xl font-bold text-[#263A30] sm:text-2xl">{name}</h2>
          <p className="mt-1 text-xs text-[#89847C]">{userEmail}</p>
          {profile?.city && <p className="mt-3 inline-flex items-center gap-1 text-sm text-[#77766F]"><MapPin className="h-4 w-4 text-[#B76543]" />{profile.city}</p>}
          {isOrganization ? <div className="mx-auto mt-4 max-w-xl rounded-2xl bg-[#F8F6F1] p-4 text-left"><h3 className="flex items-center gap-2 text-sm font-semibold text-[#263A30]"><Building2 className="h-4 w-4" /> Organization Details</h3><p className="mt-2 text-sm text-[#686B64]">{profile?.org_type ? String(profile.org_type).replace(/_/g, " ") : "Organization"}</p>{profile?.contact_person && <p className="mt-1 text-sm text-[#686B64]">Contact person: {profile.contact_person}</p>}</div> : profile?.about ? <p className="mx-auto mt-4 max-w-xl whitespace-pre-line text-sm leading-6 text-[#686B64]">{profile.about}</p> : null}
          <Link href="/profile/edit" className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#B85F3D] px-4 py-3 text-sm font-semibold text-white sm:w-auto sm:px-8">
            <Pencil className="h-4 w-4" /> Edit profile
          </Link>
        </div>
      </section>
      <section className="mt-5 rounded-3xl border border-[#EEE7DE] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-base font-bold text-[#263A30]"><Heart className="h-4 w-4 text-[#B76543]" /> Saved Caterers</h2><Link href="/caterers" className="text-xs font-semibold text-[#A45D41]">Explore caterers</Link></div>
        {savedCaterers?.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{savedCaterers.map((saved: any) => { const vendor = Array.isArray(saved.vendor) ? saved.vendor[0] : saved.vendor; if (!vendor) return null; return <Link key={saved.id} href={vendor.slug ? `/caterers/${vendor.slug}` : "/caterers"} className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#EEE7DE] p-3 hover:bg-[#FCFAF7]"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#E8EDE5]">{vendor.logo_url ? <img src={vendor.logo_url} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center font-bold text-[#34513E]">{String(vendor.business_name || "C").charAt(0)}</div>}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#263A30]">{vendor.business_name}</p><p className="mt-0.5 text-xs text-[#89847C]">{vendor.city || "CaterHub vendor"}</p></div></Link>; })}</div> : <p className="mt-3 text-sm text-[#89847C]">You haven't saved any caterers yet.</p>}
      </section>
      <section className="mt-5 rounded-3xl border border-[#EEE7DE] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-base font-bold text-[#263A30]"><SlidersHorizontal className="h-4 w-4 text-[#B76543]" /> Preferences</h2><Link href="/profile/edit#preferences" className="text-xs font-semibold text-[#A45D41]">Edit preferences</Link></div>
        <div className="mt-3 flex flex-wrap gap-2">{[...(preferences.preferred_cuisines || []), ...(preferences.event_types || []), ...(preferences.dietary_requirements || [])].map((item: string, i: number) => <span key={String(item)+i} className="rounded-full bg-[#F4F0E9] px-3 py-1.5 text-xs text-[#59645A]">{item}</span>)}{preferences.budget_range && <span className="rounded-full bg-[#F4F0E9] px-3 py-1.5 text-xs text-[#59645A]">Budget: {preferences.budget_range}</span>}{preferences.preferred_service_area && <span className="rounded-full bg-[#F4F0E9] px-3 py-1.5 text-xs text-[#59645A]">Area: {preferences.preferred_service_area}</span>}{!preferences.budget_range && !preferences.preferred_service_area && !(preferences.preferred_cuisines || []).length && !(preferences.event_types || []).length && !(preferences.dietary_requirements || []).length && <span className="text-sm text-[#89847C]">No preferences added yet.</span>}</div>
      </section>
    </main>
  );
}
