"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function deleteReviewAction(formData: FormData): Promise<void> {
  const id = String(formData.get("review_id") || "").trim();
  if (!id) return;
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.rpc("admin_delete_review", { p_review_id: id });
  revalidatePath("/admin/reviews");
}