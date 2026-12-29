"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function submitReviewAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const order_id = String(formData.get("order_id") || "").trim();
  const rating = Number(formData.get("rating") || 0);
  const comment = String(formData.get("comment") || "").trim().slice(0, 5000);
  if (!order_id || !Number.isInteger(rating) || rating < 1 || rating > 5) return;

  const { data: order } = await supabase
    .from("orders")
    .select("id, customer_id, vendor_id, status")
    .eq("id", order_id)
    .maybeSingle();

  if (!order || order.customer_id !== user.id) return;
  if (!["delivered", "completed"].includes(String(order.status))) return;

  const { data: existingReviewId, error: lookupError } = await supabase.rpc(
    "get_my_order_review_id",
    { p_order_id: order_id }
  );
  if (lookupError) {
    redirect(`/orders/${order_id}?review_error=lookup_failed`);
  }

  const result = existingReviewId
    ? await supabase.from("reviews").update({ rating, comment }).eq("id", existingReviewId)
    : await supabase.from("reviews").insert({
        order_id,
        customer_id: user.id,
        vendor_id: order.vendor_id,
        rating,
        comment,
      });

  if (result.error) {
    redirect(`/orders/${order_id}?review_error=${encodeURIComponent(result.error.message)}`);
  }

  revalidatePath(`/orders/${order_id}/review`);
  redirect(`/orders/${order_id}?reviewed=1`);
}
