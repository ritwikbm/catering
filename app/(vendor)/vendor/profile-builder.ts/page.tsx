import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateVendorProfileAction } from "@/lib/actions/vendor-profile";

export const dynamic = "force-dynamic";

export default async function VendorProfileBuilderPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
          Business Profile Builder
        </h1>
        <p className="mt-2 text-sm text-muted">
          You do not have an active vendor business profile yet. Complete
          onboarding first.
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

  const gallery: string[] = Array.isArray(vendor.gallery_urls)
    ? vendor.gallery_urls
    : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">
            Business Profile Builder
          </h1>
          <p className="mt-1 text-sm text-muted">
            Customize your public business identity, logo, cover and food
            gallery.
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

        {vendor.slug && (
          <Link
            href={`/caterers/${vendor.slug}`}
            target="_blank"
            className="rounded-xl border border-charcoal/15 px-3 py-2 text-xs font-medium hover:bg-gray-50"
          >
            Preview Public Profile
          </Link>
        )}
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

        {/* Logo & Cover */}
        <div className="grid gap-4 border-t border-charcoal/10 pt-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">
              Business Logo (image)
            </label>
            {vendor.logo_url && (
              <div className="mt-2">
                <img
                  src={vendor.logo_url}
                  alt="Logo"
                  className="h-16 w-16 rounded-xl border border-charcoal/10 object-cover"
                />
              </div>
            )}
            <input
              type="file"
              name="logo"
              accept="image/*"
              className="mt-2 block w-full text-xs"
            />
          </div>
          <div>
            <label className="text-sm font-medium">
              Cover / Banner Image
            </label>
            {vendor.cover_url && (
              <div className="mt-2">
                <img
                  src={vendor.cover_url}
                  alt="Cover"
                  className="h-20 w-full max-w-xs rounded-xl border border-charcoal/10 object-cover"
                />
              </div>
            )}
            <input
              type="file"
              name="cover"
              accept="image/*"
              className="mt-2 block w-full text-xs"
            />
          </div>
        </div>

        {/* Gallery */}
        <div className="border-t border-charcoal/10 pt-4">
          <label className="text-sm font-medium">
            Food / Event Gallery (multiple images)
          </label>
          {gallery.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {gallery.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={`Gallery ${i + 1}`}
                  className="h-24 w-full rounded-xl border border-charcoal/10 object-cover"
                />
              ))}
            </div>
          )}
          <input
            type="file"
            name="gallery"
            accept="image/*"
            multiple
            className="mt-2 block w-full text-xs"
          />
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