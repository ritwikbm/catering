import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function CorporateDashboard() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("corporate_members")
    .select("corporate_account_id, corporate_accounts(company_name)")
    .eq("user_id", user.id)
    .maybeSingle();

  const company = (member as { corporate_accounts?: { company_name?: string } } | null)
    ?.corporate_accounts?.company_name;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-forest-deep">Corporate dashboard</h1>
      <p className="mt-2 text-muted">
        {company ? `Managing catering for ${company}.` : "No corporate account linked to this user."}
      </p>
    </div>
  );
}
