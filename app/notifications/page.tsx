import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Check, Trash2, MessageSquare, FileText, ShieldCheck, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { markNotificationReadAction, markAllReadAction, deleteNotificationAction } from "@/lib/actions/notifications";

export const dynamic = "force-dynamic";

export default async function NotificationsPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const filter = String(sp?.filter || "all");
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let q = supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
  if (filter === "unread") q = q.eq("is_read", false);
  const { data: list } = await q;

  const notifications: any[] = (list ?? []) as any[];
  const unread = notifications.filter((n) => !n.is_read).length;

  const iconFor = (type: string) => {
    if (type?.includes("message")) return MessageSquare;
    if (type?.includes("quotation")) return FileText;
    if (type?.includes("verification")) return ShieldCheck;
    if (type?.includes("order")) return Package;
    return Bell;
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">Notifications</h1>
          <p className="mt-1 text-sm text-muted">{unread} unread</p>
        </div>
        {unread > 0 && (
          <form action={markAllReadAction}>
            <button type="submit" className="rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50">Mark all read</button>
          </form>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Link href="/notifications" className={`rounded-xl px-3 py-1.5 text-xs font-medium ${filter !== "unread" ? "bg-forest text-white" : "border border-charcoal/15 bg-white"}`}>All</Link>
        <Link href="/notifications?filter=unread" className={`rounded-xl px-3 py-1.5 text-xs font-medium ${filter === "unread" ? "bg-forest text-white" : "border border-charcoal/15 bg-white"}`}>Unread</Link>
      </div>

      {notifications.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-8 text-center shadow-card">
          <Bell className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 text-sm text-muted">You have no notifications.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {notifications.map((n) => {
            const Icon = iconFor(String(n.type || ""));
            return (
              <div key={n.id} className={`rounded-2xl border p-4 shadow-card ${n.is_read ? "border-charcoal/10 bg-white" : "border-emerald-200 bg-emerald-50"}`}>
                <div className="flex items-start gap-3">
                  <div className={`grid h-9 w-9 place-items-center rounded-xl ${n.is_read ? "bg-cream" : "bg-white"}`}>
                    <Icon className={`h-4 w-4 ${n.is_read ? "text-muted" : "text-forest"}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-forest-deep">{n.title}</p>
                    {n.body && <p className="mt-0.5 text-sm text-charcoal">{n.body}</p>}
                    <p className="mt-1 text-[11px] text-muted">{n.created_at ? new Date(n.created_at).toLocaleString("en-BD") : ""}</p>
                    {n.link && <Link href={n.link} className="mt-2 inline-block text-xs font-medium text-emerald-700 underline">Open</Link>}
                  </div>
                  <div className="flex flex-col gap-1">
                    {!n.is_read && (
                      <form action={markNotificationReadAction}>
                        <input type="hidden" name="id" value={n.id} />
                        <button type="submit" className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100"><Check className="h-4 w-4" /></button>
                      </form>
                    )}
                    <form action={deleteNotificationAction}>
                      <input type="hidden" name="id" value={n.id} />
                      <button type="submit" className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}