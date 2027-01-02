import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ShoppingBag } from "lucide-react";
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
    redirect(`/messages?with=${encodeURIComponent(recipientId)}&error=message_not_allowed`);
  }

  revalidatePath("/messages");
}

export default async function MessagesPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const activePartner = String(sp?.with || "");
  const packageCode = String(sp?.package || "").trim();

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Mark this partner's incoming messages as read before loading the thread.
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(activePartner)) {
    const { error: markReadError } = await supabase.rpc("mark_messages_read", {
      p_partner_id: activePartner,
    });
    if (markReadError) {
      console.error("Could not mark conversation as read:", markReadError.message);
    }
  }

  const { data: msgsRaw, error: messagesError } = await supabase.from("messages")
    .select("id, sender_id, recipient_id, quotation_request_id, body, created_at, is_read")
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order("created_at", { ascending: true });
  if (messagesError) return <p role="alert">Could not load messages. Please retry.</p>;
  const list: any[] = (msgsRaw ?? []) as any[];

  const partnerIds = new Set<string>();
  list.forEach((m) => {
    const pid = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    if (pid) partnerIds.add(String(pid));
  });
  if (activePartner) partnerIds.add(activePartner);

  const partnerNames = new Map<string, string>();
  if (partnerIds.size) {
    const pidArr = Array.from(partnerIds);
    const { data: partnerRows } = await supabase.rpc("get_message_partner_names", {
      p_user_ids: pidArr,
    });
    ((partnerRows ?? []) as any[]).forEach((partner) => {
      if (partner.user_id) {
        partnerNames.set(String(partner.user_id), String(partner.display_name || "User"));
      }
    });
  }

  const threads = new Map<string, { partnerId: string; lastMsg: any; unread: number }>();
  list.forEach((m) => {
    const partnerId = String(m.sender_id === user.id ? m.recipient_id : m.sender_id);
    if (!partnerId) return;
    const existing = threads.get(partnerId);
    const unread = (existing?.unread || 0) + (m.recipient_id === user.id && !m.is_read ? 1 : 0);
    threads.set(partnerId, { partnerId, lastMsg: m, unread });
  });
  const threadList = Array.from(threads.values()).sort(
    (a, b) => new Date(b.lastMsg.created_at).getTime() - new Date(a.lastMsg.created_at).getTime()
  );

  const activeMessages = list.filter((m) => {
    const partnerId = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    return !activePartner || partnerId === activePartner;
  });

  const activeName = activePartner ? partnerNames.get(activePartner) || activePartner.slice(0, 8) : "";
  const defaultBody = packageCode ? `Hi, I'm interested in package ${packageCode}.` : "";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-forest-deep">Messages</h1>
      <p className="mt-1 text-sm text-muted">Direct chat with your caterers.</p>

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

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold">Conversations</h2>
          <div className="mt-3 space-y-2">
            {threadList.length === 0 && <p className="text-xs text-muted">No conversations yet.</p>}
            {threadList.map((t) => {
              const name = partnerNames.get(t.partnerId) || `User ${t.partnerId.slice(0, 6)}`;
              const active = t.partnerId === activePartner;
              return (
                <Link key={t.partnerId} href={`/messages?with=${t.partnerId}`}
                  className={`block rounded-xl border p-3 text-xs ${active ? "border-forest bg-forest-soft" : "border-charcoal/10 hover:bg-gray-50"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-medium">{name}</p>
                    {t.unread > 0 && <span className="rounded-full bg-terracotta px-1.5 text-[10px] text-white">{t.unread}</span>}
                  </div>
                  <p className="mt-0.5 truncate text-muted">{t.lastMsg.body}</p>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card md:col-span-2">
          <h2 className="text-sm font-semibold">{activePartner ? `Chat with ${activeName}` : "Select a conversation"}</h2>
          <div className="mt-4 max-h-[420px] flex-1 space-y-3 overflow-y-auto">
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
          {activePartner && (
            <form action={sendMessage} className="mt-4 flex gap-2">
              <input type="hidden" name="recipient_id" value={activePartner} />
              <input type="hidden" name="quotation_request_id" value={sp?.request ?? ""} />
              <input name="body" required placeholder="Write a message..." defaultValue={defaultBody}
                className="h-11 min-w-0 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm" />
              <button type="submit" className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Send</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}