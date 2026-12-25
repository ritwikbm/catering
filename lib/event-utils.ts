export const PREDEFINED_EVENT_TYPES = [
  "Wedding",
  "Birthday",
  "Corporate Event",
  "Family Gathering",
  "Engagement",
  "Religious Event",
  "Anniversary",
  "Graduation",
  "Conference",
  "Other",
];

export const ORDERING_METHOD_LABELS: Record<string, { label: string; description: string; badge: string }> = {
  fixed_package: {
    label: "Fixed Package Order",
    description: "Order a pre-designed catering package from a verified vendor.",
    badge: "Package",
  },
  custom_menu: {
    label: "Custom Menu Request",
    description: "Build a custom menu with a selected vendor and request a quote.",
    badge: "Custom Menu",
  },
  public_bidding: {
    label: "Public Catering Request",
    description: "Publish an open requirement and receive quotations from multiple vendors.",
    badge: "Public Bidding",
  },
  multi_vendor: {
    label: "Multi-Vendor Event Cart",
    description: "Combine food items from multiple vendors into one event.",
    badge: "Multi-Vendor",
  },
};

export function getOrderingMethodLabel(method: string | null | undefined) {
  if (!method) return "Request";
  return ORDERING_METHOD_LABELS[method]?.label ?? method;
}
