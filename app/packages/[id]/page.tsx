import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MapPin, Clock, Users, ShieldCheck, CheckCircle2, ShoppingBag, MessageSquare, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { PackageCodeCopy } from "@/components/packages/package-code-copy";

export const dynamic = "force-dynamic";

export default async function PackageDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/packages/${id}`);

  const { data: pkgRaw } = await supabase
    .from("catering_packages")
    .select("*, vendors(id, business_name, slug, city, district, logo_url, status)")
    .eq("id", id).maybeSingle();
  const pkg = pkgRaw as any;
  if (!pkg) notFound();

  const vendor = pkg.vendors || {};
  const isVerified = vendor.status === "verified";
  const isPerPerson = pkg.pricing_model === "per_person";

  const { data: vmRaw } = await supabase
    .from("vendor_members").select("user_id")
    .eq("vendor_id", pkg.vendor_id).eq("is_active", true)
    .limit(1).maybeSingle();
  const vendorUserId = vmRaw?.user_id as string | undefined;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/packages" className="inline-flex items-center gap-1 text-xs text-emerald-700 underline">
        <ArrowLeft className="h-3 w-3" /> All Packages
      </Link>

      <div className="mt-3 overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-card">
        {pkg.image_url && (
          <img src={pkg.image_url} alt={pkg.name} className="h-56 w-full object-cover" />
        )}
        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-forest-deep">{pkg.name}</h1>
              <Link href={vendor.slug ? `/caterers/${vendor.slug}` : "#"}
                className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted hover:text-forest">
                {vendor.logo_url ? (
                  <img src={vendor.logo_url} alt={vendor.business_name} className="h-6 w-6 rounded-md object-cover" />
                ) : (
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-forest text-[10px] font-bold text-white">
                    {String(vendor.business_name || "V").charAt(0).toUpperCase()}
                  </span>
                )}
                {vendor.business_name || "Vendor"}
                {isVerified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />}
              </Link>
            </div>
            {pkg.package_code && (
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wide text-muted">Package Code</p>
                <PackageCodeCopy code={pkg.package_code} />
              </div>
            )}
          </div>

          {pkg.description && <p className="mt-3 text-sm text-charcoal">{pkg.description}</p>}

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <p className="text-3xl font-bold text-forest">{formatBDT(Number(pkg.price || 0))}</p>
            <span className="text-sm text-muted">{isPerPerson ? "/ person" : "/ package"}</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
            {vendor.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />{vendor.city}{vendor.district ? `, ${vendor.district}` : ""}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Users className="h-4 w-4" />Min {pkg.min_guests || 1}{pkg.max_guests ? `, max ${pkg.max_guests}` : "+"}
            </span>
            {pkg.delivery_charge > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" />Delivery: {formatBDT(Number(pkg.delivery_charge))}
              </span>
            )}
          </div>

          {Array.isArray(pkg.includes) && pkg.includes.length > 0 && (
            <div className="mt-5 border-t border-charcoal/10 pt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Includes</p>
              <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                {pkg.includes.map((inc: any, i: number) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-forest" /> {String(inc)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={`/packages/${pkg.id}/order`}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-deep">
              <ShoppingBag className="h-4 w-4" /> Order this Package
            </Link>
            {vendorUserId && (
              <Link href={`/messages?with=${vendorUserId}`}
                className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-5 py-2.5 text-sm font-medium hover:bg-gray-50">
                <MessageSquare className="h-4 w-4" /> Message Vendor
              </Link>
            )}
            {vendor.slug && (
              <Link href={`/caterers/${vendor.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-5 py-2.5 text-sm font-medium hover:bg-gray-50">
                View Vendor
              </Link>
            )}
          </div>

          <p className="mt-3 text-xs text-muted">
            No event required — order standalone. If you have a specific event, mention its code in the notes.
          </p>
        </div>
      </div>
    </div>
  );
}