import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateVendorProfileAction } from "@/lib/actions/vendor-profile";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VendorProfileBuilderPage({
  searchParams,
}: {
  searchParams?: { saved?: string; error?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("vendor_members")
    .select("vendor_id, vendors(*)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  const vendor = (membership as any)?.vendors;

  if (!vendor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">
          My Business Profile
        </h1>
        <p className="mt-2 text-sm text-muted">
          You do not have an active vendor business profile yet. Complete onboarding first.
        </p>
        <Link
          href="/vendor/onboarding"
          className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white"
        >
          Go to Onboarding
        </Link>
      </div>
    );
  }

  const [{ data: areas }, { data: typeRows }, { data: categories }] = await Promise.all([
    supabase
      .from("vendor_service_areas")
      .select("area, city")
      .eq("vendor_id", vendor.id)
      .eq("is_active", true),
    supabase.from("vendors").select("business_type").not("business_type", "is", null).limit(200),
    supabase.from("categories").select("id, name").order("name"),
  ]);

  const gallery: string[] = Array.isArray(vendor.gallery_urls)
    ? vendor.gallery_urls
    : [];
  const areasString = (areas ?? [])
    .map((a: any) => (a.area ? a.area : a.city))
    .filter(Boolean)
    .join(", ");

  const uniqueTypes = Array.from(
    new Set(
      [
        vendor.business_type,
        ...((typeRows ?? []).map((r: any) => r.business_type) as string[]),
      ].filter(Boolean)
    )
  );

  const isVerified = vendor.status === "verified";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {searchParams?.saved && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Business profile saved successfully.
        </div>
      )}
      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {searchParams.error === "business_type_locked"
            ? "Business type is locked after verification. Contact admin to change it."
            : searchParams.error === "invalid_image"
            ? "Invalid image file. Use JPG/PNG/WebP under 5 MB."
            : decodeURIComponent(searchParams.error)}
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-forest-deep">
              My Business Profile
            </h1>
            {isVerified ? (
              <Badge variant="success">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified
              </Badge>
            ) : (
              <Badge variant="outline">
                {getBusinessTypeLabel(vendor.status)}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            Manage your public business identity, logo, cover, gallery, specialties and service areas.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/vendor/menu"
              className="rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
            >
              Manage Food Menu & Packages
            </Link>
            <Link
              href="/vendor/onboarding"
              className="rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
            >
              Verification & Business Details
            </Link>
          </div>
        </div>

        <Link
          href="/vendor/preview"
          className="rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-forest-deep"
        >
          Preview Public Profile
        </Link>
      </div>

      <form
        action={updateVendorProfileAction}
        encType="multipart/form-data"
        className="mt-6 space-y-5 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Business name *</label>
            <input
              name="business_name"
              defaultValue={vendor.business_name ?? ""}
              required
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
            {isVerified && (
              <p className="mt-1 text-[11px] text-muted">
                Changing a verified business name is recorded in admin notes for review.
              </p>
            )}
          </div>
          <div>
            <label className="text-sm font-medium">Tagline</label>
            <input
              name="tagline"
              defaultValue={vendor.tagline ?? ""}
              placeholder="e.g. Authentic Kacchi & Event Catering in Dhaka"
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Description</label>
          <textarea
            name="description"
            rows={4}
            defaultValue={vendor.description ?? ""}
            placeholder="Describe your specialties, experience and services..."
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Business type</label>
            {isVerified ? (
              <>
                <input
                  value={getBusinessTypeLabel(vendor.business_type)}
                  disabled
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-gray-50 px-3 text-sm text-muted"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Locked after verification. Contact admin to change business type.
                </p>
              </>
            ) : (
              <select
                name="business_type"
                defaultValue={vendor.business_type ?? ""}
                className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
              >
                <option value="">Select business type</option>
                {uniqueTypes.map((t) => (
                  <option key={String(t)} value={String(t)}>
                    {getBusinessTypeLabel(String(t))}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="text-sm font-medium">
              Specialties / Service Categories (comma separated)
            </label>
            <input
              name="service_categories"
              defaultValue={
                Array.isArray(vendor.service_categories)
                  ? vendor.service_categories.join(", ")
                  : ""
              }
              placeholder="e.g. Wedding Catering, Corporate Lunch, Kacchi Biryani"
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">
            Service areas (comma separated, e.g. Gulshan, Banani, Uttara)
          </label>
          <input
            name="service_areas"
            defaultValue={areasString}
            placeholder="e.g. Gulshan, Banani, Uttara"
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-sm font-medium">City</label>
            <input
              name="city"
              defaultValue={vendor.city ?? ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">District</label>
            <input
              name="district"
              defaultValue={vendor.district ?? ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Years of experience</label>
            <input
              name="years_experience"
              type="number"
              min={0}
              defaultValue={vendor.years_experience ?? ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Contact phone</label>
          <input
            name="phone"
            defaultValue={vendor.phone ?? ""}
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        <div className="grid gap-4 border-t border-charcoal/10 pt-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Business Logo</label>
            {vendor.logo_url && (
              <div className="mt-2 space-y-2">
                <img
                  src={vendor.logo_url}
                  alt="Logo"
                  className="h-16 w-16 rounded-xl border border-charcoal/10 object-cover"
                />
                <label className="flex items-center gap-2 text-xs text-muted">
                  <input type="checkbox" name="remove_logo" /> Remove current logo
                </label>
              </div>
            )}
            <input
              type="file"
              name="logo"
              accept="image/jpeg,image/png,image/webp"
              className="mt-2 block w-full text-xs"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Cover / Banner Image</label>
            {vendor.cover_url && (
              <div className="mt-2 space-y-2">
                <img
                  src={vendor.cover_url}
                  alt="Cover"
                  className="h-20 w-full max-w-xs rounded-xl border border-charcoal/10 object-cover"
                />
                <label className="flex items-center gap-2 text-xs text-muted">
                  <input type="checkbox" name="remove_cover" /> Remove current cover
                </label>
              </div>
            )}
            <input
              type="file"
              name="cover"
              accept="image/jpeg,image/png,image/webp"
              className="mt-2 block w-full text-xs"
            />
          </div>
        </div>

        <div className="border-t border-charcoal/10 pt-4">
          <label className="text-sm font-medium">
            Food / Event Gallery
          </label>
          {gallery.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {gallery.map((url, i) => (
                <div key={url} className="space-y-1">
                  <img
                    src={url}
                    alt={`Gallery ${i + 1}`}
                    className="h-24 w-full rounded-xl border border-charcoal/10 object-cover"
                  />
                  <label className="flex items-center gap-1.5 text-[11px] text-muted">
                    <input type="checkbox" name="remove_gallery" value={url} /> Remove
                  </label>
                </div>
              ))}
            </div>
          )}
          <input
            type="file"
            name="gallery"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="mt-2 block w-full text-xs"
          />
          <p className="mt-1 text-[11px] text-muted">
            JPG/PNG/WebP, max 5 MB per image.
          </p>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-deep"
        >
          Save Business Profile
        </button>
      </form>
    </div>
  );
}