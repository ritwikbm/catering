import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QuoteForm } from "@/components/quote/quote-form";

export const dynamic = "force-dynamic";

export default async function QuotePage({
  searchParams,
}: {
  searchParams?: Promise<{ vendor?: string; package?: string; mode?: string }>;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/quote");

  const sp = searchParams ? await searchParams : {};

  const { data: vendors } = await supabase
    .from("vendors")
    .select("id, business_name, city, district")
    .eq("status", "verified")
    .order("business_name");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold text-forest-deep">
        Request a Custom Catering Quote
      </h1>
      <p className="mt-2 text-muted">
        Share your event details and receive competitive quotations from verified caterers.
      </p>
      <QuoteForm
        vendors={vendors ?? []}
        preselectedVendorId={sp?.vendor}
        preselectedPackageId={sp?.package}
      />
    </div>
  );
}