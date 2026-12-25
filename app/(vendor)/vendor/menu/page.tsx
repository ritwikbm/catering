import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MenuPackageManager } from "@/components/vendor/menu-package-manager";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function VendorMenuPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("vendor_members")
    .select("vendor_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  const vendorId = member?.vendor_id as string | undefined;
  if (!vendorId) redirect("/vendor/onboarding");

  const [{ data: categories }, { data: menuItems }, { data: packages }] = await Promise.all([
    supabase.from("categories").select("id, name").eq("is_active", true).order("sort_order"),
    supabase.from("menu_items").select("*").eq("vendor_id", vendorId).order("created_at", { ascending: false }),
    supabase.from("catering_packages").select("*").eq("vendor_id", vendorId).order("created_at", { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/vendor/dashboard" className="text-sm text-forest hover:underline">â† Back to Vendor Dashboard</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">Menu & Packages</h1>
          <p className="mt-1 text-sm text-muted">
            Add individual menu items and fixed catering packages. You can also operate via custom quotations only.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <h2 className="font-semibold text-forest-deep">Your Menu Items ({(menuItems ?? []).length})</h2>
          {(menuItems ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">No menu items yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-charcoal/10 text-sm">
              {(menuItems ?? []).map((it) => (
                <li key={it.id} className="flex justify-between py-2">
                  <span>{it.name}</span>
                  <span className="font-medium">{formatBDT(Number(it.price))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <h2 className="font-semibold text-forest-deep">Your Packages ({(packages ?? []).length})</h2>
          {(packages ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">No packages yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-charcoal/10 text-sm">
              {(packages ?? []).map((p) => (
                <li key={p.id} className="flex justify-between py-2">
                  <span>{p.name} (min {p.min_guests} guests)</span>
                  <span className="font-medium">{formatBDT(Number(p.price))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <MenuPackageManager vendorId={vendorId} categories={categories ?? []} />
    </div>
  );
}
