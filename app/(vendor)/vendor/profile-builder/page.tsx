
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateVendorProfileAction } from "@/lib/actions/vendor-profile";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VendorProfileBuilderPage({
  searchParams: input,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  const searchParams = await input;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: vendorRows } = await supabase.rpc("get_my_vendor_profile");
  const vendor = Array.isArray(vendorRows) ? vendorRows[0] : null;

  if (!vendor) {
    return (
      <div className="mx-auto w-full max-w-2xl px-3 py-6 sm:px-4 sm:py-10">
        <h1 className="text-2xl font-semibold text-forest-deep">
          My Business Profile
        </h1>
        <p className="mt-2 text-sm text-muted">
          You do not have an active vendor business profile yet. Complete
          onboarding first.
        </p>
        <Link
          href="/vendor/onboarding"
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white"
        >
          Go to Onboarding
        </Link>
      </div>
    );
  }

  const [{ data: areas, error: areaError }, { data: typeRows }] = await Promise.all([
    supabase
      .from("vendor_service_areas")
      .select("area, city")
      .eq("vendor_id", vendor.id)
      .eq("is_active", true),
    supabase
      .from("vendors")
      .select("business_type")
      .not("business_type", "is", null)
      .limit(200),
  ]);

  if (areaError) return <p role="alert" className="p-6">Could not load your service areas. Please retry before editing.</p>;

  const gallery: string[] = Array.isArray(vendor.gallery_urls)
    ? vendor.gallery_urls
    : [];

  const areasString = (areas ?? [])
    .map((area: any) => (area.area ? area.area : area.city))
    .filter(Boolean)
    .join(", ");

  const uniqueTypes = Array.from(
    new Set(
      [
        vendor.business_type,
        ...((typeRows ?? []).map(
          (row: any) => row.business_type
        ) as string[]),
      ].filter(Boolean)
    )
  );

  const isVerified = ["verified", "approved"].includes(String(vendor.status || "").toLowerCase());

  return (
    <div className="mx-auto max-w-3xl px-3 py-5 sm:px-5 sm:py-9">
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
              : searchParams.error}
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
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified
              </Badge>
            ) : (
              <Badge variant="outline">
                {getBusinessTypeLabel(vendor.status)}
              </Badge>
            )}
          </div>

          <p className="mt-1 text-sm text-muted">
            Manage your business identity, photos, specialties and service
            areas.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/profile/settings"
              className="inline-flex min-h-11 items-center rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
            >
              Account Settings
            </Link>
            <Link
              href="/vendor/menu"
              className="inline-flex min-h-11 items-center rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
            >
              Manage Food Menu & Packages
            </Link>

            <Link
              href="/vendor/onboarding"
              className="inline-flex min-h-11 items-center rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
            >
              Verification & Business Details
            </Link>
          </div>
        </div>

        <Link
          href="/vendor/preview"
          className="inline-flex min-h-11 items-center rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white hover:bg-forest-deep"
        >
          Preview Public Profile
        </Link>
      </div>

      <form
        action={updateVendorProfileAction}
        encType="multipart/form-data"
        className="mt-6 space-y-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6"
      >
        <section className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Business name *
            <input
              name="business_name"
              defaultValue={vendor.business_name ?? ""}
              required
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
            {isVerified && (
              <span className="mt-1 block text-[11px] text-muted">
                Changing a verified business name is recorded in admin notes
                for review.
              </span>
            )}
          </label>

          <label className="text-sm font-medium">
            Tagline
            <input
              name="tagline"
              defaultValue={vendor.tagline ?? ""}
              placeholder="e.g. Authentic Kacchi & Event Catering"
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </label>
        </section>

        <label className="block text-sm font-medium">
          About your business
          <textarea
            name="description"
            rows={4}
            defaultValue={vendor.description ?? ""}
            placeholder="Introduce your business, specialties, experience and catering services..."
            className="mt-2 w-full rounded-xl border border-charcoal/15 p-3 text-sm"
          />
        </label>

        <section className="grid gap-4 border-t border-charcoal/10 pt-5 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Business type</label>

            {isVerified ? (
              <>
                <input
                  value={getBusinessTypeLabel(vendor.business_type)}
                  disabled
                  className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 bg-gray-50 px-3 text-sm text-muted"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Locked after verification. Contact admin to change business
                  type.
                </p>
              </>
            ) : (
              <select
                name="business_type"
                defaultValue={vendor.business_type ?? ""}
                className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
              >
                <option value="">Select business type</option>
                {uniqueTypes.map((type) => (
                  <option key={String(type)} value={String(type)}>
                    {getBusinessTypeLabel(String(type))}
                  </option>
                ))}
              </select>
            )}
          </div>

          <label className="text-sm font-medium">
            Specialties / Service Categories
            <input
              name="service_categories"
              defaultValue={
                Array.isArray(vendor.service_categories)
                  ? vendor.service_categories.join(", ")
                  : ""
              }
              placeholder="Wedding Catering, Corporate Lunch, Kacchi"
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </label>
        </section>

        <label className="block text-sm font-medium">
          Service areas
          <input
            name="service_areas"
            defaultValue={areasString}
            placeholder="e.g. Gulshan, Banani, Uttara"
            className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
          <span className="mt-1 block text-[11px] text-muted">
            Separate multiple areas with commas.
          </span>
        </label>

        <section className="grid gap-4 border-t border-charcoal/10 pt-5 sm:grid-cols-2">
          <label className="text-sm font-medium">
            City
            <input
              name="city"
              defaultValue={vendor.city ?? ""}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </label>

          <label className="text-sm font-medium">
            District
            <input
              name="district"
              defaultValue={vendor.district ?? ""}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </label>

          <label className="text-sm font-medium">
            Years of experience
            <input
              name="years_experience"
              type="number"
              min={0}
              defaultValue={vendor.years_experience ?? ""}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </label>

          <label className="text-sm font-medium">
            Contact phone
            <input
              name="phone"
              defaultValue={vendor.phone ?? ""}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </label>
        </section>

        <section className="space-y-5 border-t border-charcoal/10 pt-5">
          <h2 className="text-base font-semibold text-forest-deep">
            Business photos
          </h2>

          <ImageUploadField
            name="logo"
            label="Business logo"
            currentImages={vendor.logo_url ? [vendor.logo_url] : []}
            removalName="remove_logo"
            multiple={false}
            helperText="Square logo recommended. JPG, PNG or WebP · Max 5 MB."
          />

          <div className="border-t border-charcoal/10 pt-5">
            <ImageUploadField
              name="cover"
              label="Cover / banner photo"
              currentImages={vendor.cover_url ? [vendor.cover_url] : []}
              removalName="remove_cover"
              multiple={false}
              helperText="A wide photo of your food, team or setup works best."
            />
          </div>

          <div className="border-t border-charcoal/10 pt-5">
            <ImageUploadField
              name="gallery"
              label="Food & event gallery"
              currentImages={gallery}
              removalName="remove_gallery"
              multiple={true}
              maxFiles={8}
              helperText="Show food, catering setups and past events. You can select multiple photos at once."
            />
          </div>
        </section>

        <div className="border-t border-charcoal/10 pt-5">
          <button
            type="submit"
            className="min-h-11 w-full rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-deep sm:w-auto"
          >
            Save Business Profile
          </button>
        </div>
      </form>
    </div>
  );
}
