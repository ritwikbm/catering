import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function markAllRead() {
  "use server";
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  revalidatePath("/notifications");
}

export default async function NotificationsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, is_read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const list = notifications ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-forest-deep">Notifications</h1>
        <form action={markAllRead}>
          <button
            type="submit"
            className="rounded-lg border border-charcoal/15 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
          >
            Mark all as read
          </button>
        </form>
      </div>

      <div className="mt-6 space-y-3">
        {list.length === 0 && (
          <p className="text-sm text-muted">No notifications yet.</p>
        )}
        {list.map((n) => (
          <div
            key={n.id}
            className={`rounded-xl border p-4 ${
              n.is_read ? "border-charcoal/10 bg-white" : "border-emerald-200 bg-emerald-50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{n.title}</p>
              <span className="text-[11px] text-muted">
                {new Date(n.created_at).toLocaleString()}
              </span>
            </div>
            {n.body && <p className="mt-1 text-xs text-muted">{n.body}</p>}
            {n.link && (
              <Link
                href={n.link}
                className="mt-2 inline-block text-xs font-medium text-emerald-700 underline"
              >
                Open
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}