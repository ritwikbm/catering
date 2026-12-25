export type VendorBusinessType =
  | "individual_caterer"
  | "catering_company"
  | "restaurant"
  | "home_food"
  | "hotel_banquet"
  | "event_management";

export type VendorCategoryConfig = {
  id: VendorBusinessType;
  label: string;
  shortLabel: string;
  description: string;
  extraFields: { key: string; label: string; placeholder: string; type?: "text" | "number" | "textarea" }[];
};

export const VENDOR_BUSINESS_TYPES: VendorCategoryConfig[] = [
  {
    id: "individual_caterer",
    label: "Individual Caterer",
    shortLabel: "Individual Caterer",
    description: "Independent catering professionals offering food and event catering services.",
    extraFields: [
      { key: "speciality_cuisine", label: "Speciality Cuisine", placeholder: "e.g. Kacchi, Bengali, Mughlai" },
      { key: "prep_location", label: "Food Preparation Location", placeholder: "e.g. Dhanmondi, Dhaka" },
      { key: "max_capacity", label: "Maximum Serving Capacity (guests)", placeholder: "e.g. 300", type: "number" },
      { key: "event_types_served", label: "Types of Events Served", placeholder: "Weddings, Birthdays, Corporate" },
    ],
  },
  {
    id: "catering_company",
    label: "Catering Company",
    shortLabel: "Catering Company",
    description: "Professional catering businesses serving weddings, corporate events, and other occasions.",
    extraFields: [
      { key: "reg_business_name", label: "Registered Business Name", placeholder: "Legal registered name" },
      { key: "reg_status", label: "Business Registration Status", placeholder: "e.g. Trade License / RJSC Registered" },
      { key: "office_address", label: "Office Address", placeholder: "Full office address" },
      { key: "team_size", label: "Team Size", placeholder: "e.g. 15 staff", type: "number" },
      { key: "max_event_capacity", label: "Maximum Event Capacity (guests)", placeholder: "e.g. 1500", type: "number" },
      { key: "operating_locations", label: "Operating Locations", placeholder: "Gulshan, Banani, Uttara" },
    ],
  },
  {
    id: "restaurant",
    label: "Restaurant",
    shortLabel: "Restaurant",
    description: "Restaurants offering catering, bulk food orders, and event dining services.",
    extraFields: [
      { key: "restaurant_address", label: "Restaurant Address", placeholder: "Main branch address" },
      { key: "branches", label: "Number of Branches", placeholder: "e.g. 2", type: "number" },
      { key: "cuisine_type", label: "Cuisine Type", placeholder: "e.g. Thai, Bengali, Fast Food" },
      { key: "operating_hours", label: "Operating Hours", placeholder: "e.g. 11am - 11pm" },
      { key: "bulk_capacity", label: "Bulk Order Capacity (guests)", placeholder: "e.g. 500", type: "number" },
    ],
  },
  {
    id: "home_food",
    label: "Home-based Food Business",
    shortLabel: "Home Food",
    description: "Home kitchens and small food businesses offering homemade food and catering services.",
    extraFields: [
      { key: "food_specialities", label: "Food Specialities", placeholder: "Homemade Biryani, Pitha, Tiffin" },
      { key: "prep_capacity", label: "Food Preparation Capacity (guests)", placeholder: "e.g. 80", type: "number" },
      { key: "advance_notice", label: "Advance Order Requirements", placeholder: "e.g. 24 hours notice" },
      { key: "delivery_pickup", label: "Delivery / Pickup Availability", placeholder: "Delivery within 5km, Pickup available" },
    ],
  },
  {
    id: "hotel_banquet",
    label: "Hotel / Banquet Services",
    shortLabel: "Hotel / Banquet",
    description: "Hotels, banquet halls, and hospitality businesses offering event and catering facilities.",
    extraFields: [
      { key: "venue_name", label: "Hotel / Venue Name", placeholder: "Venue name" },
      { key: "venue_address", label: "Venue Address", placeholder: "Full venue address" },
      { key: "halls_count", label: "Number of Banquet Halls", placeholder: "e.g. 3", type: "number" },
      { key: "max_guest_capacity", label: "Maximum Guest Capacity", placeholder: "e.g. 800", type: "number" },
      { key: "banquet_facilities", label: "Banquet Facilities", placeholder: "Parking, AC Hall, Stage, Sound" },
    ],
  },
  {
    id: "event_management",
    label: "Event Management Company",
    shortLabel: "Event Management",
    description: "Event management businesses coordinating events and arranging catering services.",
    extraFields: [
      { key: "company_address", label: "Business Address", placeholder: "Office address" },
      { key: "event_types_managed", label: "Event Types Managed", placeholder: "Weddings, Conferences, Concerts" },
      { key: "team_size", label: "Team Size", placeholder: "e.g. 10", type: "number" },
      { key: "catering_model", label: "Catering Arrangement Model", placeholder: "Own Kitchen / Third-party Catering / Both" },
    ],
  },
];

export const SERVICE_CATEGORIES = [
  "Wedding Catering",
  "Corporate Catering",
  "Birthday Catering",
  "Buffet Catering",
  "Private Dining",
  "Outdoor Catering",
  "Home Events",
  "Religious and Social Events",
  "Institutional Catering",
  "Special Occasions",
];

export const EVENT_TYPES = [
  { slug: "wedding", name: "Wedding", description: "Full-service wedding catering and banquet menus." },
  { slug: "corporate", name: "Corporate & Office", description: "Daily lunches, meetings, conferences and office events." },
  { slug: "birthday", name: "Birthday & Parties", description: "Birthday celebrations, anniversaries and private parties." },
  { slug: "buffet", name: "Buffet & Live Stations", description: "Buffet setups and live cooking stations." },
  { slug: "home", name: "Home Gatherings", description: "Family dinners, aqiqah, mehendi and small events." },
  { slug: "iftar", name: "Iftar & Ramadan", description: "Iftar boxes, Ramadan buffets and corporate iftar." },
  { slug: "conference", name: "Conferences & Training", description: "Tea breaks, snacks and lunch for seminars." },
  { slug: "religious", name: "Religious & Social", description: "Milad, qurbani, community and social programs." },
];

export function getBusinessTypeLabel(type: string | null | undefined): string {
  const found = VENDOR_BUSINESS_TYPES.find((t) => t.id === type);
  return found ? found.label : "Catering Company";
}
