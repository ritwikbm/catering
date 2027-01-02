import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Check, Trash2, MessageSquare, FileText, ShieldCheck, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { notificationLink } from "@/lib/notification-link";
import { openNotificationAction, markNotificationReadAction, markAllReadAction, deleteNotificationAction } from "@/lib/actions/notifications";

export const dynamic = "force-dynamic";

export default async function NotificationsPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const filter = String(sp?.filter || "all");
  const supabase: any = await createClient();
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
    <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-forest-deep sm:text-2xl">Notifications</h1>
          <p className="mt-1 text-sm text-muted">{unread} unread</p>
        </div>
        {unread > 0 && (
          <form action={markAllReadAction}>
            <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50">Mark all read</button>
          </form>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/notifications" className={`inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-xs font-medium ${filter !== "unread" ? "bg-forest text-white" : "border border-charcoal/15 bg-white"}`}>All</Link>
        <Link href="/notifications?filter=unread" className={`inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-xs font-medium ${filter === "unread" ? "bg-forest text-white" : "border border-charcoal/15 bg-white"}`}>Unread</Link>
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
            const body = (
              <>
                <span className={`grid shrink-0 h-9 w-9 place-items-center rounded-xl ${n.is_read ? "bg-cream" : "bg-white"}`}>
                  <Icon className={`h-4 w-4 ${n.is_read ? "text-muted" : "text-forest"}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-forest-deep">{n.title}</span>
                  {n.body && <span className="block mt-0.5 text-sm text-charcoal">{n.body}</span>}
                  <span className="block mt-1 text-[11px] text-muted">{n.created_at ? new Date(n.created_at).toLocaleString("en-BD") : ""}</span>
                </span>
              </>
            );
            return (
              <div key={n.id} className={`rounded-2xl border p-3.5 shadow-card sm:p-4 ${n.is_read ? "border-charcoal/10 bg-white" : "border-emerald-200 bg-emerald-50"}`}>
                <div className="flex items-start gap-3">
                  {notificationLink(n.link) ? (
                    <form action={openNotificationAction} className="min-w-0 flex-1 self-stretch">
                      <button type="submit" name="id" value={n.id} className="flex h-full min-h-11 w-full items-start gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-forest">
                        {body}
                      </button>
                    </form>
                  ) : (
                    <div className="flex min-w-0 flex-1 items-start gap-3">{body}</div>
                  )}
                  <div className="flex shrink-0 flex-col gap-1">
                    {!n.is_read && (
                      <form action={markNotificationReadAction}>
                        <input type="hidden" name="id" value={n.id} />
                        <button type="submit" aria-label="Mark as read" className="grid h-11 w-11 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-100"><Check className="h-4 w-4" /></button>
                      </form>
                    )}
                    <form action={deleteNotificationAction}>
                      <input type="hidden" name="id" value={n.id} />
                      <button type="submit" aria-label="Delete notification" className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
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