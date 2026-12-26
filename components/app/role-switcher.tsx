import { switchRoleModeAction } from "@/lib/actions/role-switch";

export function RoleSwitcher({
  activeMode,
  canAdmin,
  canVendor,
}: {
  activeMode: string;
  canAdmin: boolean;
  canVendor: boolean;
}) {
  return (
    <form
      action={switchRoleModeAction}
      className="flex items-center gap-1 rounded-xl border border-charcoal/15 bg-white p-1"
    >
      <select
        name="mode"
        defaultValue={activeMode}
        className="h-8 rounded-lg bg-transparent px-2 text-xs outline-none"
      >
        <option value="customer">Customer View</option>
        {canVendor && <option value="vendor">Vendor Mode</option>}
        {canAdmin && <option value="admin">Admin Mode</option>}
      </select>
      <button
        type="submit"
        className="h-8 rounded-lg bg-forest px-2.5 text-xs font-medium text-white"
      >
        Switch
      </button>
    </form>
  );
}