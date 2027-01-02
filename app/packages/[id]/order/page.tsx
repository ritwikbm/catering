import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { createPackageOrderAction } from "@/lib/actions/package-orders";

export const dynamic = "force-dynamic";

export default async function PackageOrderPage({ params, searchParams }: { params: any; searchParams?: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");
  const sp = (await Promise.resolve(searchParams)) || {};

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/packages/${id}/order`);

  const { data: pkgRaw } = await supabase
    .from("catering_packages")
    .select("*, vendors(id, business_name)")
    .eq("id", id).maybeSingle();
  const pkg = pkgRaw as any;
  if (!pkg) notFound();

  if (!pkg.is_available) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Package unavailable</h1>
        <p className="mt-2 text-sm text-muted">This package is not currently available for ordering.</p>
        <Link href="/packages" className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">
          Browse Packages
        </Link>
      </div>
    );
  }

  const isPerPerson = pkg.pricing_model === "per_person";
  const minQty = Number(pkg.min_guests || 1);
  const maxQty = pkg.max_guests ? Number(pkg.max_guests) : null;

  const errorMap: Record<string, string> = {
    missing: "Please fill quantity, delivery date and address.",
    unavailable: "Package is unavailable.",
    below_min: `Minimum quantity is ${minQty}.`,
    above_max: maxQty ? `Maximum quantity is ${maxQty}.` : "",
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-5 sm:px-4 sm:py-8">
      <Link href={`/packages/${id}`} className="inline-flex items-center gap-1 text-xs text-emerald-700 underline">
        <ArrowLeft className="h-3 w-3" /> Back to Package
      </Link>

      {sp.error && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMap[String(sp.error)] || decodeURIComponent(String(sp.error))}
        </div>
      )}

      <h1 className="mt-2 text-2xl font-semibold text-forest-deep">Order Package</h1>
      <p className="mt-1 text-sm text-muted">
        {pkg.name} — {pkg.vendors?.business_name || "Vendor"}
      </p>

      <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted">Price</span>
          <span className="text-lg font-semibold text-forest">
            {formatBDT(Number(pkg.price || 0))}
            <span className="text-xs font-normal text-muted"> {isPerPerson ? "/ person" : "/ package"}</span>
          </span>
        </div>
        {pkg.delivery_charge > 0 && (
          <div className="mt-1 flex items-baseline justify-between text-sm">
            <span className="text-muted">Delivery charge</span>
            <span>{formatBDT(Number(pkg.delivery_charge))}</span>
          </div>
        )}
      </div>

      <form action={createPackageOrderAction} className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
        <input type="hidden" name="package_id" value={pkg.id} />

        <div>
          <label className="text-sm font-medium">
            {isPerPerson ? "Number of persons *" : "Number of packages *"}
          </label>
          <input name="quantity" type="number" min={minQty} max={maxQty ?? undefined} required defaultValue={minQty}
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          <p className="mt-1 text-xs text-muted">
            Minimum {minQty}{maxQty ? `, maximum ${maxQty}` : ""}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Delivery date *</label>
            <input name="delivery_date" type="date" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium">Delivery time (optional)</label>
            <input name="delivery_time" placeholder="e.g. 12:30 PM" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Delivery address *</label>
          <textarea name="delivery_address" rows={2} required placeholder="House / Office / Venue, Area, City"
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium">Special instructions</label>
          <textarea name="special_instructions" rows={3} placeholder="e.g. Less spicy, deliver 2 hours before event, event code CH-XXXXXX"
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
        </div>

        <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-white hover:bg-forest-deep sm:w-auto">
          <ShoppingBag className="h-4 w-4" /> Place Order
        </button>
        <p className="text-xs text-muted">
          Standalone order — no Event needed. Vendor will confirm and quote final availability.
        </p>
      </form>
    </div>
  );
}