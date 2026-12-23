import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function VendorDashboard() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vendor } = await supabase
    .from("vendors")
    .select("business_name, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-forest-deep">Vendor dashboard</h1>
      {vendor ? (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-6">
          <p className="font-medium">{vendor.business_name}</p>
          <p className="mt-1 text-sm text-muted">
            Status: <span className="font-medium">{vendor.status.replace("_", " ")}</span>
          </p>
          {vendor.status !== "verified" && (
            <p className="mt-3 rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">
              Your business is pending verification. An administrator will review your profile and documents.
            </p>
          )}
        </div>
      ) : (
        <p className="mt-4 text-muted">No vendor profile found for this account.</p>
      )}
    </div>
  );
}
