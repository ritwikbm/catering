// Match get_my_vendor_profile. Check owner privileges AFTER choosing the
// business so an owner role on a different membership cannot redirect a save.
export function activeVendor(query: any, userId: string) {
  return query.eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: false, nullsFirst: false })
    .order("vendor_id", { ascending: true })
    .limit(1)
    .maybeSingle();
}
