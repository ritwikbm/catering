"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function fileDisputeAction(formData: FormData): Promise<void> {
  const supabase: any = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const order_id = String(formData.get("order_id") || "").trim();
  const category = String(formData.get("category") || "other").trim();
  const description = String(formData.get("description") || "").trim().slice(0, 10000);

  const allowedCategories = new Set([
    "food_quality",
    "delivery_delay",
    "quantity",
    "pricing",
    "cancellation",
    "payment",
    "other",
  ]);

  if (!order_id || !description || !allowedCategories.has(category)) {
    redirect("/dashboard/orders?dispute_error=invalid_input");
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, customer_id, vendor_id")
    .eq("id", order_id)
    .maybeSingle();

  if (orderError || !order || order.customer_id !== user.id) {
    redirect("/dashboard/orders?dispute_error=order_not_found");
  }

  const { error } = await supabase.from("disputes").insert({
    order_id,
    customer_id: user.id,
    vendor_id: order.vendor_id,
    raised_by: user.id,
    reason: category,
    category,
    description,
  });

  if (error) {
    redirect(`/orders/${order_id}?dispute_error=save_failed`);
  }

  revalidatePath(`/orders/${order_id}/dispute`);
  redirect(`/orders/${order_id}?disputed=1`);
}
