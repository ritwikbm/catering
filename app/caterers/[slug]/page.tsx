import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VendorProfileView } from "@/components/vendor/vendor-profile-view";

export const dynamic = "force-dynamic";

export default async function VendorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const supabase = await createClient();

  const { data: vendor } = await supabase
    .from("vendors")
    .select("id, status, business_name, slug, tagline, description, city, district, business_type, service_categories, min_order_quantity, lead_time_hours, years_experience, cover_url, logo_url, gallery_urls, portfolio_urls")
    .eq("slug", (await params).slug)
    .eq("status", "verified")
    .maybeSingle();

  if (!vendor) notFound();

  const [
    { data: packages },
    { data: menuItems, error: menuError },
    { data: areas },
    { data: reviewsData, error: reviewError },
  ] = await Promise.all([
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
      .order("created_at", { ascending: false }),
  ]);

  return (
    <VendorProfileView
      vendor={vendor}
      packages={packages ?? []}
      menuItems={menuItems ?? []}
      menuUnavailable={Boolean(menuError)}
      reviewsUnavailable={Boolean(reviewError)}
      areas={areas ?? []}
      reviews={reviewsData ?? []}
      preview={false}
    />
  );
}