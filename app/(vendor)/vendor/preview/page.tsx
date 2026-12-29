import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VendorProfileView } from "@/components/vendor/vendor-profile-view";

export const dynamic = "force-dynamic";

export default async function VendorPreviewPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vendorRows } = await supabase.rpc("get_my_vendor_profile");
  const vendor = Array.isArray(vendorRows) ? vendorRows[0] : null;
  if (!vendor) {
    return (
      <div className="mx-auto w-full max-w-2xl px-3 py-6 sm:px-4 sm:py-10">
        <h1 className="text-2xl font-semibold text-forest-deep">
          Public Profile Preview
        </h1>
        <p className="mt-2 text-sm text-muted">
          No active vendor business profile found. Complete onboarding first.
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

  const [{ data: packages }, { data: menuItems }, { data: areas }, { data: reviewsData }] =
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
        .select("rating, created_at")
        .eq("vendor_id", vendor.id),
    ]);

  return (
    <div>
      <div className="sticky top-0 z-20 border-b border-amber-300 bg-amber-50 px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-amber-900">
            <strong>Preview Mode:</strong> This is exactly how customers see your public profile.
            {vendor.status !== "verified" && (
              <span className="ml-1">
                (Not publicly visible until admin approves your verification.)
              </span>
            )}
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link
              href="/vendor/profile-builder"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              ← Edit Profile
            </Link>
            <Link
              href="/vendor/menu"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              Manage Menu & Packages
            </Link>
          </div>
        </div>
      </div>

      <VendorProfileView
        vendor={vendor}
        packages={packages ?? []}
        menuItems={menuItems ?? []}
        areas={areas ?? []}
        reviews={reviewsData ?? []}
        preview={true}
      />
    </div>
  );
}