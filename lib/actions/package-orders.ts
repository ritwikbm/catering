
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createPackageOrderAction(
  formData: FormData
): Promise<void> {
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const packageId = String(formData.get("package_id") || "").trim();
  const quantity = Number(formData.get("quantity") || 0);
  const deliveryDate = String(formData.get("delivery_date") || "").trim();
  const deliveryTime =
    String(formData.get("delivery_time") || "").trim() || null;
  const deliveryAddress = String(
    formData.get("delivery_address") || ""
  ).trim();
  const specialInstructions =
    String(formData.get("special_instructions") || "").trim() || null;

  if (
    !packageId ||
    !Number.isInteger(quantity) ||
    quantity <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate) ||
    deliveryAddress.length < 5
  ) {
    redirect(`/packages/${packageId}/order?error=missing`);
  }

  // Read package details for post-order vendor notification.
  // Price, availability and guest limits are validated inside the RPC.
  const { data: pkg, error: packageError } = await supabase
    .from("catering_packages")
    .select("id, vendor_id, name, pricing_model")
    .eq("id", packageId)
    .maybeSingle();

  if (packageError || !pkg) {
    redirect("/packages");
  }

  const { data: orderId, error: orderError } = await supabase.rpc(
    "create_customer_package_order",
    {
      p_package_id: packageId,
      p_quantity: quantity,
      p_delivery_date: deliveryDate,
      p_delivery_time: deliveryTime,
      p_delivery_address: deliveryAddress,
      p_special_instructions: specialInstructions,
    }
  );

  if (orderError || !orderId) {
    const message = orderError?.message || "Failed to create package order";

    if (message.toLowerCase().includes("unavailable")) {
      redirect(`/packages/${packageId}/order?error=unavailable`);
    }

    if (message.toLowerCase().includes("minimum quantity")) {
      redirect(`/packages/${packageId}/order?error=below_min`);
    }

    if (message.toLowerCase().includes("maximum quantity")) {
      redirect(`/packages/${packageId}/order?error=above_max`);
    }

    redirect(
      `/packages/${packageId}/order?error=${encodeURIComponent(message)}`
    );
  }

  // Notify active vendor members after the order transaction succeeds.
  const { data: vendorMembers } = await supabase
    .from("vendor_members")
    .select("user_id")
    .eq("vendor_id", pkg.vendor_id)
    .eq("is_active", true);

  const userIds = Array.from(
    new Set(
      ((vendorMembers ?? []) as { user_id: string }[])
        .map((member) => member.user_id)
        .filter(Boolean)
    )
  );

  if (userIds.length > 0) {
    const quantityLabel =
      pkg.pricing_model === "per_person" ? "persons" : "packages";

    await supabase.from("notifications").insert(
      userIds.map((userId) => ({
        user_id: userId,
        type: "order",
        title: "New Package Order",
        body: `${pkg.name} — ${quantity} ${quantityLabel}`,
        link: `/orders/${orderId}`,
      }))
    );
  }

  revalidatePath("/vendor/my-work");
  revalidatePath("/dashboard");
  revalidatePath("/orders");

  redirect(`/orders/${orderId}?created=1`);
}
