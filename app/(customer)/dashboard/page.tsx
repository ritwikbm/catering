import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function CustomerDashboard() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-forest-deep">
        Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
      </h1>
      <p className="mt-2 text-muted">
        Your customer dashboard. Quotation requests, bookings and favourites will appear here.
      </p>
    </div>
  );
}
