import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveSettingsAction, addCategoryAction, deleteCategoryAction } from "@/lib/actions/admin-settings";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: settingsRaw }, { data: catsRaw }] = await Promise.all([
    supabase.from("platform_settings").select("key, value"),
    supabase.from("categories").select("id, name").order("name"),
  ]);

  const map: Record<string, string> = {};
  ((settingsRaw ?? []) as any[]).forEach((r) => { if (r.key) map[r.key] = String(r.value ?? ""); });
  const categories: any[] = (catsRaw ?? []) as any[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/admin" className="text-xs text-emerald-700 underline">← Admin</Link>
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Platform Settings</h1>

      <form action={saveSettingsAction} className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <h2 className="font-semibold text-forest-deep">General</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs font-medium">Support Email</label>
            <input name="support_email" defaultValue={map.support_email || ""} className="mt-1 h-10 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">Platform Commission</label>
            <div className="mt-1 flex h-10 items-center rounded-xl border border-charcoal/15 bg-gray-50 px-3 text-sm font-semibold text-forest-deep">
              0% — No platform commission
            </div>
            <p className="mt-1 text-[11px] text-muted">Current platform policy. Vendor receives the full accepted quotation amount and delivery charge.</p>
          </div>
          <div>
            <label className="text-xs font-medium">Minimum Notice (hours)</label>
            <input name="min_notice_hours" type="number" defaultValue={map.min_notice_hours || "24"} className="mt-1 h-10 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" name="allow_public_requests" defaultChecked={map.allow_public_requests !== "false"} />
            Allow public catering requests
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" name="maintenance_mode" defaultChecked={map.maintenance_mode === "true"} />
            Maintenance mode
          </label>
        </div>
        <button type="submit" className="rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Save Settings</button>
      </form>

      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <h2 className="font-semibold text-forest-deep">Menu Categories</h2>
        <form action={addCategoryAction} className="mt-3 flex gap-2">
          <input name="name" required placeholder="e.g. Biryani, Dessert, BBQ" className="h-10 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm" />
          <button type="submit" className="rounded-xl bg-forest px-4 text-sm font-medium text-white">Add</button>
        </form>
        <ul className="mt-4 divide-y divide-charcoal/10 text-sm">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2">
              <span>{c.name}</span>
              <form action={deleteCategoryAction}>
                <input type="hidden" name="category_id" value={c.id} />
                <button type="submit" className="rounded-lg border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-700">Delete</button>
              </form>
            </li>
          ))}
          {categories.length === 0 && <li className="py-3 text-xs text-muted">No categories yet.</li>}
        </ul>
      </div>
    </div>
  );
}