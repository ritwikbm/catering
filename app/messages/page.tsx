import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function sendMessage(formData: FormData) {
  "use server";
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const recipient_id = String(formData.get("recipient_id") || "");
  const quotation_request_id = String(formData.get("quotation_request_id") || "") || null;
  const body = String(formData.get("body") || "").trim();

  if (!recipient_id || !body) return;

  await supabase.from("messages").insert({
    sender_id: user.id,
    recipient_id,
    quotation_request_id,
    body,
  });

  revalidatePath("/messages");
}

export default async function MessagesPage({
  searchParams,
}: {
  searchParams?: Promise<{ with?: string; request?: string }>;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const sp = searchParams ? await searchParams : {};
  const activePartner = sp?.with ?? "";

  const { data: messages } = await supabase
    .from("messages")
    .select("id, sender_id, recipient_id, quotation_request_id, body, created_at")
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order("created_at", { ascending: true });

  const list = messages ?? [];

  // কথোপকথন গ্রুপিং (প্রতিটি ভেন্ডর/পার্টনারের আলাদা থ্রেড)
  const threads = new Map<string, { partnerId: string; requestId: string | null; lastMsg: any }>();
  for (const m of list) {
    const partnerId = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    const key = `${partnerId}:${m.quotation_request_id ?? ""}`;
    threads.set(key, {
      partnerId,
      requestId: m.quotation_request_id,
      lastMsg: m,
    });
  }

  const activeMessages = list.filter((m) => {
    const partnerId = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    const matchPartner = !activePartner || partnerId === activePartner;
    const matchReq = !sp?.request || m.quotation_request_id === sp.request;
    return matchPartner && matchReq;
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-forest-deep">Messages</h1>
      <p className="mt-1 text-sm text-muted">
        Direct communication between customers and vendors.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4">
          <h2 className="text-sm font-semibold">Conversations</h2>
          <div className="mt-3 space-y-2">
            {Array.from(threads.values()).length === 0 && (
              <p className="text-xs text-muted">No conversations yet.</p>
            )}
            {Array.from(threads.values()).map((t) => {
              const href = `/messages?with=${t.partnerId}${t.requestId ? `&request=${t.requestId}` : ""}`;
              return (
                <Link
                  key={`${t.partnerId}-${t.requestId ?? ""}`}
                  href={href}
                  className="block rounded-xl border border-charcoal/10 p-3 text-xs hover:bg-gray-50"
                >
                  <p className="font-medium truncate">Vendor/Customer: {t.partnerId.slice(0, 8)}…</p>
                  <p className="text-muted truncate">{t.lastMsg.body}</p>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-2 rounded-2xl border border-charcoal/10 bg-white p-4 flex flex-col">
          <h2 className="text-sm font-semibold">
            {activePartner ? `Chat with ${activePartner.slice(0, 8)}…` : "Select a conversation"}
          </h2>

          <div className="mt-4 flex-1 space-y-3 overflow-y-auto max-h-[420px]">
            {activeMessages.map((m) => {
              const mine = m.sender_id === user.id;
              return (
                <div
                  key={m.id}
                  className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                    mine
                      ? "ml-auto bg-emerald-700 text-white"
                      : "bg-gray-100 text-gray-900"
                  }`}
                >
                  <p>{m.body}</p>
                  <p className="mt-1 text-[10px] opacity-70">
                    {new Date(m.created_at).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>

          {activePartner && (
            <form action={sendMessage} className="mt-4 flex gap-2">
              <input type="hidden" name="recipient_id" value={activePartner} />
              <input
                type="hidden"
                name="quotation_request_id"
                value={sp?.request ?? ""}
              />
              <input
                name="body"
                required
                placeholder="Write a message..."
                className="h-10 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm"
              />
              <button
                type="submit"
                className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800"
              >
                Send
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}