"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createPackageOrderAction(formData: FormData): Promise<void> {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const package_id = String(formData.get("package_id") || "").trim();
  const quantity = Number(formData.get("quantity") || 0);
  const delivery_date = String(formData.get("delivery_date") || "").trim();
  const delivery_time = String(formData.get("delivery_time") || "").trim() || null;
  const delivery_address = String(formData.get("delivery_address") || "").trim();
  const special_instructions = String(formData.get("special_instructions") || "").trim() || null;

  if (!package_id || !Number.isFinite(quantity) || quantity <= 0 || !delivery_date || !delivery_address) {
    redirect(`/packages/${package_id}/order?error=missing`);
  }

  const { data: pkgRaw } = await supabase
    .from("catering_packages")
    .select("*, vendors(id, business_name)")
    .eq("id", package_id).maybeSingle();
  const pkg = pkgRaw as any;
  if (!pkg) redirect("/packages");
  if (!pkg.is_available) redirect(`/packages/${package_id}/order?error=unavailable`);
  if (pkg.min_guests && quantity < Number(pkg.min_guests)) {
    redirect(`/packages/${package_id}/order?error=below_min`);
  }
  if (pkg.max_guests && quantity > Number(pkg.max_guests)) {
    redirect(`/packages/${package_id}/order?error=above_max`);
  }

  const price = Number(pkg.price || 0);
  const delivery_charge = Number(pkg.delivery_charge || 0);
  const subtotal = quantity * price;
  const grand_total = subtotal + delivery_charge;
  const isPerPerson = pkg.pricing_model === "per_person";

  const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const { data: order, error } = await supabase.from("orders").insert({
    order_number: orderNumber,
    customer_id: user.id,
    vendor_id: pkg.vendor_id,
    package_id: pkg.id,
    event_id: null,
    status: "awaiting_confirmation",
    payment_status: "unpaid",
    event_type: "Package Order",
    event_date: delivery_date,
    event_time: delivery_time,
    guest_count: isPerPerson ? quantity : null,
    delivery_address,
    special_instructions:
      (special_instructions ? special_instructions + "\n\n" : "") +
      `Package: ${pkg.name}${pkg.package_code ? ` (${pkg.package_code})` : ""}`,
    subtotal,
    discount_total: 0,
    delivery_charge,
    service_charge: 0,
    tax_total: 0,
    platform_commission: 0,
    vendor_payable: subtotal,
    grand_total,
    currency: "BDT",
    ordering_method: "package_direct",
  }).select("id").single();

  if (error || !order) redirect(`/packages/${package_id}/order?error=${encodeURIComponent(error?.message || "failed")}`);

  try {
    await supabase.from("order_items").insert({
      order_id: order.id,
      description: `${pkg.name} × ${quantity} ${isPerPerson ? "persons" : "packages"}`,
      quantity,
      unit_price: price,
      per_person: isPerPerson,
      line_total: subtotal,
      sort_order: 0,
    });
  } catch {}

  try {
    await supabase.from("order_status_history").insert({
      order_id: order.id,
      to_status: "awaiting_confirmation",
      note: "Standalone package order placed",
    });
  } catch {}

  const { data: vms } = await supabase.from("vendor_members").select("user_id").eq("vendor_id", pkg.vendor_id).eq("is_active", true);
  const userIds = Array.from(new Set(((vms ?? []) as any[]).map((m) => String(m.user_id)).filter(Boolean)));
  if (userIds.length) {
    await supabase.from("notifications").insert(
      userIds.map((uid) => ({
        user_id: uid, type: "order", title: "New Package Order",
        body: `${pkg.name} — ${quantity} ${isPerPerson ? "persons" : "packages"}`,
        link: `/orders/${order.id}`,
      }))
    );
  }

  revalidatePath("/vendor/my-work");
  revalidatePath("/dashboard");
  redirect(`/orders/${order.id}?created=1`);
}