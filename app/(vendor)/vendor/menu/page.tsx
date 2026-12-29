import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import {
  upsertMenuItemAction,
  deleteMenuItemAction,
  moveMenuItemAction,
  upsertPackageAction,
  deletePackageAction,
  movePackageAction,
} from "@/lib/actions/vendor-menu";

export const dynamic = "force-dynamic";

export default async function VendorMenuPage({
  searchParams,
}: {
  searchParams?: { saved?: string; deleted?: string; error?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("vendor_members")
    .select("vendor_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  const vendorId = membership?.vendor_id as string | undefined;
  if (!vendorId) redirect("/vendor/onboarding");

  const [{ data: menuItems }, { data: packages }, { data: categories }] =
    await Promise.all([
      supabase
        .from("menu_items")
        .select("*, categories(name)")
        .eq("vendor_id", vendorId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("catering_packages")
        .select("*")
        .eq("vendor_id", vendorId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase.from("categories").select("id, name").order("name"),
    ]);

  const items = menuItems ?? [];
  const pkgList = packages ?? [];
  const catList = categories ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-5 sm:px-4 sm:py-8">
      {searchParams?.saved && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Saved successfully.
        </div>
      )}
      {searchParams?.deleted && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Deleted successfully.
        </div>
      )}
      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {searchParams.error === "invalid_image"
            ? "Invalid image file. Use JPG/PNG/WebP under 5 MB."
            : decodeURIComponent(searchParams.error)}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-forest-deep sm:text-2xl">
            Food Menu & Packages
          </h1>
          <p className="mt-1 text-sm text-muted">
            Add, edit, reorder, hide or delete menu items and fixed catering packages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/vendor/profile-builder"
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
          >
            My Business Profile
          </Link>
          <Link
            href="/vendor/preview"
            className="rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white hover:bg-forest-deep"
          >
            Preview Public Profile
          </Link>
        </div>
      </div>

      {/* ---------------- MENU ITEMS ---------------- */}
      <section className="mt-8">
        <h2 className="text-xl font-semibold text-forest-deep">Menu Items</h2>

        <details className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-forest">
            + Add New Menu Item
          </summary>
          <form action={upsertMenuItemAction} encType="multipart/form-data" className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Food name *</label>
              <input name="name" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Category</label>
              <select name="category_id" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                <option value="">Uncategorised</option>
                {catList.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium">Price (BDT) *</label>
              <input name="price" type="number" step="0.01" min={0} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Serving size</label>
              <input name="serving_size" placeholder="e.g. Per plate / 1kg" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Minimum quantity</label>
              <input name="min_quantity" type="number" min={1} defaultValue={1} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Food photo</label>
              <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-medium">Description</label>
              <textarea name="description" rows={2} className="mt-1 w-full rounded-xl border border-charcoal/15 p-2 text-sm" />
            </div>
            <div className="flex items-center gap-2 md:col-span-2">
              <input type="checkbox" name="is_available" defaultChecked /> <span className="text-sm">Available (visible to customers)</span>
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white">
                Add Menu Item
              </button>
            </div>
          </form>
        </details>

        <div className="mt-4 space-y-4">
          {items.length === 0 && (
            <p className="text-sm text-muted">No menu items added yet.</p>
          )}
          {items.map((item: any, idx: number) => (
            <div key={item.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {item.image_url && (
                    <img src={item.image_url} alt={item.name} className="h-16 w-16 rounded-xl object-cover border border-charcoal/10" />
                  )}
                  <div>
                    <p className="font-semibold text-forest-deep">{item.name}</p>
                    <p className="text-xs text-muted">
                      {(item.categories as any)?.name || "Uncategorised"} • {formatBDT(Number(item.price))} • {item.is_available ? "Available" : "Hidden"}
                    </p>
                    <p className="text-xs text-muted">Min qty: {item.min_quantity ?? 1} • Sort: {idx + 1}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <form action={moveMenuItemAction}>
                    <input type="hidden" name="item_id" value={item.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button type="submit" disabled={idx === 0} className="inline-flex min-h-10 items-center justify-center inline-flex min-h-11 items-center justify-center rounded-lg border border-charcoal/20 px-3 py-2 text-xs disabled:opacity-40">↑ Up</button>
                  </form>
                  <form action={moveMenuItemAction}>
                    <input type="hidden" name="item_id" value={item.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button type="submit" disabled={idx === items.length - 1} className="inline-flex min-h-10 items-center justify-center inline-flex min-h-11 items-center justify-center rounded-lg border border-charcoal/20 px-3 py-2 text-xs disabled:opacity-40">↓ Down</button>
                  </form>
                  <form action={deleteMenuItemAction}>
                    <input type="hidden" name="item_id" value={item.id} />
                    <button type="submit" className="inline-flex min-h-10 items-center justify-center inline-flex min-h-11 items-center justify-center rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100">Delete</button>
                  </form>
                </div>
              </div>

              <details className="mt-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium text-forest">Edit item</summary>
                <form action={upsertMenuItemAction} encType="multipart/form-data" className="mt-3 grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="item_id" value={item.id} />
                  <div>
                    <label className="text-xs font-medium">Name *</label>
                    <input name="name" defaultValue={item.name} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Category</label>
                    <select name="category_id" defaultValue={item.category_id ?? ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                      <option value="">Uncategorised</option>
                      {catList.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium">Price *</label>
                    <input name="price" type="number" step="0.01" min={0} defaultValue={item.price} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Serving size</label>
                    <input name="serving_size" defaultValue={item.serving_size ?? ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Min quantity</label>
                    <input name="min_quantity" type="number" min={1} defaultValue={item.min_quantity ?? 1} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Replace photo</label>
                    <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-medium">Description</label>
                    <textarea name="description" rows={2} defaultValue={item.description ?? ""} className="mt-1 w-full rounded-xl border border-charcoal/15 p-2 text-sm" />
                  </div>
                  <div className="flex items-center gap-2 md:col-span-2">
                    <input type="checkbox" name="is_available" defaultChecked={Boolean(item.is_available)} />
                    <span className="text-sm">Available (visible to customers)</span>
                  </div>
                  <div className="md:col-span-2">
                    <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white">Save Changes</button>
                  </div>
                </form>
              </details>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- PACKAGES ---------------- */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold text-forest-deep">Fixed Catering Packages</h2>

        <details className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-forest">
            + Add New Package
          </summary>
          <form action={upsertPackageAction} encType="multipart/form-data" className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Package name *</label>
              <input name="name" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Pricing model *</label>
              <select name="pricing_model" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                <option value="per_person">Per person</option>
                <option value="package">Per package</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium">Price (BDT) *</label>
              <input name="price" type="number" step="0.01" min={0} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Delivery charge (BDT)</label>
              <input name="delivery_charge" type="number" step="0.01" min={0} defaultValue={0} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Min guests *</label>
              <input name="min_guests" type="number" min={1} defaultValue={10} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Max guests</label>
              <input name="max_guests" type="number" min={1} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium">Package photo</label>
              <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" />
            </div>
            <div>
              <label className="text-xs font-medium">Description</label>
              <input name="description" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-medium">Includes (comma or newline separated)</label>
              <textarea name="includes" rows={3} placeholder="Rice, Chicken Roast, Salad, Water" className="mt-1 w-full rounded-xl border border-charcoal/15 p-2 text-sm" />
            </div>
            <div className="flex items-center gap-2 md:col-span-2">
              <input type="checkbox" name="is_available" defaultChecked /> <span className="text-sm">Available (visible to customers)</span>
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white">Add Package</button>
            </div>
          </form>
        </details>

        <div className="mt-4 space-y-4">
          {pkgList.length === 0 && (
            <p className="text-sm text-muted">No fixed packages added yet.</p>
          )}
          {pkgList.map((p: any, idx: number) => (
            <div key={p.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {p.image_url && (
                    <img src={p.image_url} alt={p.name} className="h-16 w-16 rounded-xl object-cover border border-charcoal/10" />
                  )}
                  <div>
                    <p className="font-semibold text-forest-deep">{p.name}</p>
                    <p className="text-xs text-muted">
                      {formatBDT(Number(p.price))} ({p.pricing_model === "per_person" ? "per person" : "per package"}) • Guests: {p.min_guests}{p.max_guests ? `-${p.max_guests}` : "+"} • {p.is_available ? "Available" : "Hidden"}
                    </p>
                    <p className="text-xs text-muted">Sort: {idx + 1}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <form action={movePackageAction}>
                    <input type="hidden" name="package_id" value={p.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button type="submit" disabled={idx === 0} className="inline-flex min-h-10 items-center justify-center inline-flex min-h-11 items-center justify-center rounded-lg border border-charcoal/20 px-3 py-2 text-xs disabled:opacity-40">↑ Up</button>
                  </form>
                  <form action={movePackageAction}>
                    <input type="hidden" name="package_id" value={p.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button type="submit" disabled={idx === pkgList.length - 1} className="inline-flex min-h-10 items-center justify-center inline-flex min-h-11 items-center justify-center rounded-lg border border-charcoal/20 px-3 py-2 text-xs disabled:opacity-40">↓ Down</button>
                  </form>
                  <form action={deletePackageAction}>
                    <input type="hidden" name="package_id" value={p.id} />
                    <button type="submit" className="inline-flex min-h-10 items-center justify-center inline-flex min-h-11 items-center justify-center rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100">Delete</button>
                  </form>
                </div>
              </div>

              <details className="mt-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium text-forest">Edit package</summary>
                <form action={upsertPackageAction} encType="multipart/form-data" className="mt-3 grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="package_id" value={p.id} />
                  <div>
                    <label className="text-xs font-medium">Name *</label>
                    <input name="name" defaultValue={p.name} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Pricing model</label>
                    <select name="pricing_model" defaultValue={p.pricing_model === "fixed" ? "package" : "per_person"} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                      <option value="per_person">Per person</option>
                      <option value="package">Per package</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium">Price *</label>
                    <input name="price" type="number" step="0.01" min={0} defaultValue={p.price} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Delivery charge</label>
                    <input name="delivery_charge" type="number" step="0.01" min={0} defaultValue={p.delivery_charge ?? 0} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Min guests</label>
                    <input name="min_guests" type="number" min={1} defaultValue={p.min_guests ?? 1} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Max guests</label>
                    <input name="max_guests" type="number" min={1} defaultValue={p.max_guests ?? ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Replace photo</label>
                    <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Description</label>
                    <input name="description" defaultValue={p.description ?? ""} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-medium">Includes (comma/newline separated)</label>
                    <textarea name="includes" rows={3} defaultValue={Array.isArray(p.includes) ? p.includes.join(", ") : ""} className="mt-1 w-full rounded-xl border border-charcoal/15 p-2 text-sm" />
                  </div>
                  <div className="flex items-center gap-2 md:col-span-2">
                    <input type="checkbox" name="is_available" defaultChecked={Boolean(p.is_available)} />
                    <span className="text-sm">Available (visible to customers)</span>
                  </div>
                  <div className="md:col-span-2">
                    <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white">Save Changes</button>
                  </div>
                </form>
              </details>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}