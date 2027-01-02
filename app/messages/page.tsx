import { readOriginProfile, readOriginIdentity } from "@/lib/supabase/origin-profile";
import { chatId, chatPath } from "@/lib/chat";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function sendMessage(formData: FormData) {
  "use server";
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const recipientId = String(formData.get("recipient_id") || "").trim();
  const requestId = String(formData.get("quotation_request_id") || "").trim();
  const body = String(formData.get("body") || "").trim();

  if (!recipientId || !body || body.length > 10000 || recipientId === user.id) return;

  const { error } = requestId
    ? await supabase.rpc("send_request_message", {
        p_recipient_id: recipientId,
        p_request_id: requestId,
        p_body: body,
      })
    : await supabase.rpc("send_direct_message", {
        p_recipient_id: recipientId,
        p_body: body,
      });

  if (error) {
    redirect(`${chatPath(recipientId, requestId)}&error=message_not_allowed`);
  }

  revalidatePath("/messages");
}

export default async function MessagesPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const partner = String(sp?.with || "").toLowerCase();
  const request = String(sp?.request || "").toLowerCase();
  const packageCode = String(sp?.package || "").trim();

  const supabase: any = await createClient();
  const user = await readOriginIdentity();
  if (!user) redirect("/login");
  const userId = user.id;

  const activePartner = chatId(partner) && partner !== user.id && (!request || chatId(request)) ? partner : "";
  const activeKey = chatPath(activePartner, request);

  // The scoped read RPC combines the two serial database round trips. Older
  // schema versions fall back only for a genuinely missing RPC, not permission errors.
  const [guard, inbox] = await Promise.all([
    readOriginProfile(userId),
    supabase.rpc("get_my_message_inbox"),
  ]);
  if (!guard) return <p role="alert">Could not verify your account. Please retry.</p>;
  const useLegacy = ["PGRST202", "42883"].includes(String(inbox.error?.code || ""));
  const { data: msgsRaw, error: messagesError } = useLegacy
    ? await supabase.from("messages")
        .select("id, sender_id, recipient_id, quotation_request_id, body, created_at, is_read")
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: false })
    : inbox;
  if (messagesError) return <p role="alert">Could not load messages. Please retry.</p>;
  const list: any[] = [...(msgsRaw ?? [])].reverse();

  const partnerNames = new Map<string, string>();
  const partnerIds = new Set<string>();
  list.forEach((m) => {
    const pid = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    if (!pid) return;
    if (typeof m.partner_name === "string" && m.partner_name) {
      partnerNames.set(String(pid), m.partner_name);
    }
    if (useLegacy) partnerIds.add(String(pid));
  });
  if (activePartner && !partnerNames.has(activePartner)) partnerIds.add(activePartner);

  const activeMessages = list.filter(m =>
    activePartner && (m.sender_id === user.id ? m.recipient_id : m.sender_id) === activePartner &&
    (m.quotation_request_id ?? "") === request
  );
  const incoming = activeMessages.filter(m => m.recipient_id === user.id && !m.is_read);
  // Partner lookup accepts at most 100 IDs per call.
  const ids = Array.from(partnerIds);
  const names: PromiseLike<{ data: any[] | null }>[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    names.push(supabase.rpc("get_message_partner_names", { p_user_ids: ids.slice(i, i + 100) }));
  }
  const [partners, read] = await Promise.all([
    Promise.all(names),
    incoming.length ? supabase.rpc("mark_message_thread_read", {
      p_partner_id: activePartner, p_request_id: request || null,
    }) : null,
  ]);
  if (read && !read.error) incoming.forEach(m => { m.is_read = true; });
  for (const row of partners.flatMap(result => result.data ?? [])) {
    if (row.user_id) partnerNames.set(row.user_id, row.display_name || "User");
  }

  const threads = new Map<string, { partnerId: string; lastMsg: any; unread: number }>();
  list.forEach((m) => {
    const partnerId = String(m.sender_id === user.id ? m.recipient_id : m.sender_id);
    if (!partnerId) return;
    const key = chatPath(partnerId, m.quotation_request_id);
    const existing = threads.get(key);
    const unread = (existing?.unread || 0) + (m.recipient_id === user.id && !m.is_read ? 1 : 0);
    threads.set(key, { partnerId, lastMsg: m, unread });
  });
  const threadList = Array.from(threads.values()).sort(
    (a, b) => new Date(b.lastMsg.created_at).getTime() - new Date(a.lastMsg.created_at).getTime()
  );

  const activeName = activePartner ? partnerNames.get(activePartner) || "New conversation" : "";
  const defaultBody = packageCode ? `Hi, I'm interested in package ${packageCode}.` : "";

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col">
      <h1 className={`mb-3 text-2xl font-semibold text-forest-deep ${activePartner ? "hidden md:block" : ""}`}>Messages</h1>


      {read?.error && <p role="alert">Could not mark this conversation as read.</p>}
      {sp?.error === "message_not_allowed" && <p role="alert">Message could not be sent. Please check the conversation and try again.</p>}
      {packageCode && activePartner && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <ShoppingBag className="mt-0.5 h-5 w-5 text-amber-700" />
          <div>
            <p className="font-semibold text-amber-900">Asking about package <span className="font-mono">{packageCode}</span></p>
            <p className="mt-0.5 text-xs text-amber-900">Mention this code in your message so the vendor knows exactly which package you mean.</p>
          </div>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 gap-4 md:grid-cols-3">
        <div className={`min-w-0 overflow-y-auto rounded-2xl border border-charcoal/10 bg-white p-2 shadow-card ${activePartner ? "hidden md:block" : ""}`}>
          <h2 className="sr-only">Conversations</h2>
          <div className="space-y-1">
            {threadList.length === 0 && <p className="text-xs text-muted">No conversations yet.</p>}
            {threadList.map((t) => {
              const name = partnerNames.get(t.partnerId) || `User ${t.partnerId.slice(0, 6)}`;
              const context = t.lastMsg.quotation_request_id;
              const href = chatPath(t.partnerId, context);
              const active = href === activeKey;
              return (
                <Link key={href} href={href} prefetch={false}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl p-2 ${active ? "bg-forest-soft" : "hover:bg-gray-50"}`}>
                  <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cream font-semibold text-forest">
                    {Array.from(name)[0]?.toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{name}</span>
                    <span className="block truncate text-xs text-muted">{context ? "Request " + context.slice(0, 8) : "Direct"}</span>
                    <span className="block truncate text-sm">{t.lastMsg.body}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted">
                    <time dateTime={t.lastMsg.created_at}>{new Date(t.lastMsg.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                    {t.unread > 0 && <span className="rounded-full bg-terracotta px-2 text-white">{t.unread}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className={`min-h-0 min-w-0 flex-col rounded-2xl border border-charcoal/10 bg-white p-3 shadow-card md:col-span-2 ${activePartner ? "flex" : "hidden md:flex"}`}>
          <div className="flex items-center gap-2 border-b border-charcoal/10 pb-2">
            <Link href="/messages" prefetch={false} aria-label="Back to inbox" title="Back to inbox" className="grid h-11 w-11 shrink-0 place-items-center md:hidden">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h2 className="min-w-0 truncate text-sm font-semibold">
              {activePartner ? activeName : "Select a conversation"}
              {activePartner && request && <span className="block text-xs font-normal text-muted">Request {request.slice(0, 8)}</span>}
            </h2>
          </div>
          <div key={activeKey} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
            <div className="space-y-3 py-3">
              {activeMessages.map((m) => {
                const mine = m.sender_id === user.id;
                return (
                  <div key={m.id} className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${mine ? "ml-auto bg-emerald-700 text-white" : "bg-gray-100 text-gray-900"}`}>
                    <p className="break-words">{m.body}</p>
                    <p className="mt-1 text-[10px] opacity-70">{new Date(m.created_at).toLocaleString()}</p>
                  </div>
                );
              })}
            </div>
          </div>
          {activePartner && (
            <form key={"composer:" + activeKey} action={sendMessage} className="flex shrink-0 gap-2 border-t border-charcoal/10 pt-3">
              <input type="hidden" name="recipient_id" value={activePartner} />
              <input type="hidden" name="quotation_request_id" value={request} />
              <input name="body" aria-label="Message" required placeholder="Write a message..." defaultValue={defaultBody}
                className="h-11 min-w-0 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm" />
              <button type="submit" className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Send</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}