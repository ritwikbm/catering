import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sendAnnouncementAction } from "@/lib/actions/admin-announcement";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-4 sm:py-8">
      <h1 className="text-2xl font-semibold text-forest-deep">Send Announcement</h1>
      <p className="mt-1 text-sm text-muted">Broadcast an in-app notification to your users.</p>

      <form action={sendAnnouncementAction} className="mt-6 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
        <div>
          <label className="text-sm font-medium">Send to *</label>
          <select name="audience" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
            <option value="all">All users</option>
            <option value="customers">All customers</option>
            <option value="vendors">All vendors</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Title *</label>
          <input name="title" required placeholder="e.g. New feature: Multi-vendor events" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Message *</label>
          <textarea name="body" rows={4} required className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
        </div>
        <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-forest px-5 py-3 text-sm font-medium text-white hover:bg-forest-deep sm:w-auto">
          Send Announcement
        </button>
      </form>
    </div>
  );
}