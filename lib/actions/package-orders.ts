"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createPackageOrderAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const packageId = String(formData.get("package_id") || "").trim();
  const quantity = Number(formData.get("quantity") || 0);
  const deliveryDate = String(formData.get("delivery_date") || "").trim();
  const deliveryTime = String(formData.get("delivery_time") || "").trim() || null;
  const deliveryAddress = String(formData.get("delivery_address") || "").trim();
  const specialInstructions = String(formData.get("special_instructions") || "").trim() || null;

  if (!packageId || !Number.isInteger(quantity) || quantity <= 0 || !deliveryDate || deliveryAddress.length < 5) {
    redirect(`/packages/${packageId}/order?error=missing`);
  }

  const { data: pkgRaw } = await supabase
    .from("catering_packages")
    .select("id, name, vendor_id, price, delivery_charge, currency, pricing_model, min_guests, max_guests, is_available, vendors(status)")
    .eq("id", packageId)
    .maybeSingle();

  const pkg = pkgRaw as any;
  if (!pkg) redirect("/packages");
  const vendor = Array.isArray(pkg.vendors) ? pkg.vendors[0] : pkg.vendors;
  if (!pkg.is_available || vendor?.status !== "verified") {
    redirect(`/packages/${packageId}/order?error=unavailable`);
  }
  if (pkg.min_guests && quantity < Number(pkg.min_guests)) {
    redirect(`/packages/${packageId}/order?error=below_min`);
  }
  if (pkg.max_guests && quantity > Number(pkg.max_guests)) {
    redirect(`/packages/${packageId}/order?error=above_max`);
  }

  const { data: orderId, error } = await supabase.rpc("create_customer_package_order", {
    p_package_id: packageId,
    p_quantity: quantity,
    p_delivery_date: deliveryDate,
    p_delivery_time: deliveryTime,
    p_delivery_address: deliveryAddress,
    p_special_instructions: specialInstructions,
  });

  if (error || !orderId) {
    const message = String(error?.message || "").toLowerCase();
    const code = message.includes("unavailable") || message.includes("verified") ? "unavailable"
      : message.includes("minimum") ? "below_min"
      : message.includes("maximum") ? "above_max"
      : "failed";
    redirect(`/packages/${packageId}/order?error=${code}`);
  }

  await supabase.rpc("notify_related_participants", {
    p_entity_type: "order",
    p_entity_id: orderId,
    p_direction: "vendors",
    p_type: "order",
    p_title: "New Package Order",
    p_body: `${pkg.name} — ${quantity} ${pkg.pricing_model === "per_person" ? "persons" : "packages"}`,
    p_link: `/orders/${orderId}`,
  });

  revalidatePath("/vendor/my-work");
  revalidatePath("/vendor/dashboard");
  revalidatePath("/dashboard");
  revalidatePath("/orders");
  redirect(`/orders/${orderId}?created=1`);
}
