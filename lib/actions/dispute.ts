"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function fileDisputeAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const order_id = String(formData.get("order_id") || "").trim();
  const category = String(formData.get("category") || "other").trim();
  const description = String(formData.get("description") || "").trim();
  if (!order_id || !description) return;

  const { data: order } = await supabase.from("orders").select("id, customer_id, vendor_id").eq("id", order_id).maybeSingle();
  if (!order || order.customer_id !== user.id) return;

  await supabase.from("disputes").insert({
    order_id, customer_id: user.id, vendor_id: order.vendor_id,
    category, description, status: "open", priority: "normal",
  });
  revalidatePath(`/orders/${order_id}/dispute`);
  redirect(`/orders/${order_id}?disputed=1`);
}