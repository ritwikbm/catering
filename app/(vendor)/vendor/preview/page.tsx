import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { VendorProfileView } from "@/components/vendor/vendor-profile-view";

export const dynamic = "force-dynamic";

export default async function VendorPreviewPage() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("x-caterhub-user-id");
  if (!userId) redirect("/login");

  const supabase = await createClient();
  const { data: vendorRows } = await supabase.rpc("get_my_vendor_profile");
  const vendor = Array.isArray(vendorRows) ? vendorRows[0] : null;

  if (!vendor) {
    return (
      <div className="mx-auto w-full max-w-2xl px-3 py-6 sm:px-4 sm:py-10">
        <h1 className="text-2xl font-semibold text-forest-deep">Public Profile Preview</h1>
        <p className="mt-2 text-sm text-muted">
          No active vendor business profile found. Open Business Information to complete your profile.
        </p>
        <Link
          href="/vendor/profile-builder"
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white"
        >
          Open Business Information
        </Link>
      </div>
    );
  }

  const [{ data: packages }, { data: menuItems, error: menuError }, { data: areas }, { data: reviewsData, error: reviewError }] =
    await Promise.all([
      supabase
        .from("catering_packages")
        .select("*")
        .eq("vendor_id", vendor.id)
        .eq("is_available", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_items")
        .select("*, categories(name)")
        .eq("vendor_id", vendor.id)
        .eq("is_available", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("vendor_service_areas")
        .select("*")
        .eq("vendor_id", vendor.id)
        .eq("is_active", true),
      supabase
        .from("reviews")
        .select("rating, comment, created_at")
        .eq("vendor_id", vendor.id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  return (
    <div>
      <div className="sticky top-0 z-20 border-b border-amber-300 bg-amber-50 px-4 py-3">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm text-amber-900">
            <strong>Preview Mode:</strong> This is how customers see your business profile.
            {vendor.status !== "verified" && (
              <span className="ml-1">(Not publicly visible until verification is approved.)</span>
            )}
            <span className="ml-1">Use the Settings icon on the profile to edit business information.</span>
          </p>
        </div>
      </div>

      <VendorProfileView
        vendor={vendor}
        packages={packages ?? []}
        menuItems={menuItems ?? []}
        menuUnavailable={Boolean(menuError)}
        reviewsUnavailable={Boolean(reviewError)}
        areas={areas ?? []}
        reviews={reviewsData ?? []}
        preview={true}
      />
    </div>
  );
}
