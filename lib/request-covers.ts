import type { SupabaseClient } from "@supabase/supabase-js";

function coverPath(request: { customer_id: string; id: string; attachment_path?: string }) {
  const raw = request.attachment_path;
  if (typeof raw !== "string" || !raw.trim()) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { parsed = raw.trim(); }
  const paths = Array.isArray(parsed) ? parsed : [parsed];
  const prefix = `${request.customer_id}/${request.id}/`;
  return paths.find((path): path is string =>
    typeof path === "string" && path.startsWith(prefix) &&
    path.length > prefix.length && !path.split("/").some(part => part === ".." || part === ".")
  ) ?? null;
}

export async function requestCovers<T extends {customer_id: string; id: string; attachment_path?: string}>(
  supabase: SupabaseClient, requests: T[]
) {
  const paths = requests.map(coverPath);
  const unique = Array.from(new Set(paths.filter((path): path is string => Boolean(path))));
  const signed = new Map<string, string>();
  if (unique.length) {
    const { data, error } = await supabase.storage.from("quotation-attachments")
      .createSignedUrls(unique, 600);
    if (!error) {
      for (const entry of data ?? []) {
        if (entry.path && entry.signedUrl && !entry.error) signed.set(entry.path, entry.signedUrl);
      }
    }
  }
  return requests.map((request, i) => ({
    ...request, coverPhotoUrl: signed.get(paths[i] ?? "") ?? null,
  }));
}
