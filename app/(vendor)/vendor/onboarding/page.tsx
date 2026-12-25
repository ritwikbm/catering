import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureVendorDraftAction } from "@/lib/actions/onboarding";
import { OnboardingWizard } from "@/components/vendor/onboarding-wizard";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function VendorOnboardingPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/vendor/onboarding");

  const { data: vendor } = await supabase
    .from("vendors")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!vendor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-2xl font-semibold text-forest-deep">Start Vendor Onboarding</h1>
        <p className="mt-2 text-muted">
          Create your catering business draft to begin onboarding. You can save progress at any step.
        </p>
        <form action={ensureVendorDraftAction} className="mt-6 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
          <div>
            <label className="text-sm font-medium">Business / Display Name</label>
            <input
              name="business_name"
              required
              placeholder="e.g. Dhaka Royal Catering"
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <Button type="submit">Create Draft & Continue</Button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">Vendor Onboarding</h1>
          <p className="mt-1 text-sm text-muted">
            Status: <span className="font-medium capitalize">{String(vendor.status).replace("_", " ")}</span>
          </p>
        </div>
        <Link href="/vendor/dashboard">
          <Button variant="secondary">Go to Dashboard</Button>
        </Link>
      </div>

      <OnboardingWizard
        vendor={{
          id: vendor.id,
          business_name: vendor.business_name,
          business_type: vendor.business_type ?? "catering_company",
          tagline: vendor.tagline,
          description: vendor.description,
          phone: vendor.phone,
          email: vendor.email,
          city: vendor.city ?? "Dhaka",
          district: vendor.district ?? "Dhaka",
          years_experience: vendor.years_experience,
          category_details: (vendor.category_details as Record<string, string>) ?? {},
          service_categories: vendor.service_categories ?? [],
          portfolio_urls: vendor.portfolio_urls ?? [],
          status: vendor.status,
          onboarding_step: vendor.onboarding_step ?? 1,
        }}
      />
    </div>
  );
}
