// A successful list may still be truncated by the PostgREST row limit.
export async function verificationDocuments(supabase: any, vendorId?: string) {
  let query = supabase.from("vendor_documents").select("*", { count: "exact" });
  if (vendorId) query = query.eq("vendor_id", vendorId);
  const { data, count, error } = await query;
  if (error || !Array.isArray(data) || count !== data.length) return null;

  return Promise.all(data.map(async (doc: any) => {
    const path = String(doc.file_path || doc.file_url || "").trim();
    const parts = path.split("/");
    if (!doc.vendor_id || parts[0] !== String(doc.vendor_id) || parts.length !== 2 ||
        !/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(parts[1]) ||
        (doc.file_path && doc.file_url && doc.file_path !== doc.file_url)) return { ...doc, signed_url: null };
    const signed = await supabase.storage.from("vendor-documents").createSignedUrl(path, 600);
    return { ...doc, signed_url: signed.error ? null : signed.data?.signedUrl ?? null };
  }));
}

export async function requireReadableDocuments(supabase: any, vendorId: string) {
  const docs = await verificationDocuments(supabase, vendorId);
  if (!docs || docs.some(doc => !doc.signed_url)) {
    throw new Error("Could not load all verification documents. Retry before approving.");
  }
}
