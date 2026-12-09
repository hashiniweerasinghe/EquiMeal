export type EquiMealRole = "DONOR" | "BENEFICIARY" | "NGO" | "VOLUNTEER" | "ADMIN";

export type NavIconKey =
  | "home"
  | "heartHandshake"
  | "mapPin"
  | "apple"
  | "shieldCheck"
  | "layoutDashboard"
  | "packagePlus"
  | "clipboardList"
  | "sparkles"
  | "truck"
  | "users"
  | "barChart"
  | "bell"
  | "settings";

export interface NavItemConfig {
  id: string;
  label: string;
  href?: string;
  icon: NavIconKey;
  status: "active" | "preview";
}

export const ROLE_DISPLAY_NAMES: Record<EquiMealRole, string> = {
  DONOR: "Food Donor",
  BENEFICIARY: "Beneficiary",
  NGO: "NGO / Organization",
  VOLUNTEER: "Volunteer",
  ADMIN: "Administrator",
};

export const PUBLIC_NAV_ITEMS: NavItemConfig[] = [
  { id: "home", label: "Home", href: "/", icon: "home", status: "active" },
  { id: "donations", label: "Donations", icon: "heartHandshake", status: "preview" },
  { id: "map", label: "Distribution Map", icon: "mapPin", status: "preview" },
  { id: "nutrition", label: "Nutrition Hub", icon: "apple", status: "preview" },
  { id: "safety", label: "Food Safety", icon: "shieldCheck", status: "preview" },
];

export const ROLE_NAVIGATION_CONFIG: Record<EquiMealRole, NavItemConfig[]> = {
  DONOR: [
    { id: "donor-overview", label: "Overview", icon: "layoutDashboard", status: "preview" },
    { id: "donor-create", label: "Donate Food", icon: "packagePlus", status: "preview" },
    { id: "donor-history", label: "My Donations", icon: "clipboardList", status: "preview" },
    { id: "donor-matches", label: "Matches", icon: "sparkles", status: "preview" },
    { id: "donor-notifications", label: "Notifications", icon: "bell", status: "preview" },
  ],
  BENEFICIARY: [
    { id: "ben-overview", label: "Overview", icon: "layoutDashboard", status: "preview" },
    { id: "ben-request", label: "Request Food", icon: "clipboardList", status: "preview" },
    { id: "ben-matches", label: "Matched Meals", icon: "sparkles", status: "preview" },
    { id: "ben-deliveries", label: "Deliveries", icon: "truck", status: "preview" },
    { id: "ben-notifications", label: "Notifications", icon: "bell", status: "preview" },
  ],
  NGO: [
    { id: "ngo-overview", label: "Overview", icon: "layoutDashboard", status: "preview" },
    { id: "ngo-requests", label: "Community Requests", icon: "clipboardList", status: "preview" },
    { id: "ngo-matches", label: "Allocations", icon: "sparkles", status: "preview" },
    { id: "ngo-deliveries", label: "Incoming Deliveries", icon: "truck", status: "preview" },
    { id: "ngo-impact", label: "Impact Summary", icon: "barChart", status: "preview" },
  ],
  VOLUNTEER: [
    { id: "vol-overview", label: "Overview", icon: "layoutDashboard", status: "preview" },
    { id: "vol-tasks", label: "Open Delivery Tasks", icon: "mapPin", status: "preview" },
    { id: "vol-assigned", label: "My Deliveries", icon: "truck", status: "preview" },
    { id: "vol-notifications", label: "Alerts", icon: "bell", status: "preview" },
  ],
  ADMIN: [
    { id: "admin-overview", label: "System Overview", icon: "layoutDashboard", status: "preview" },
    { id: "admin-verifications", label: "Verifications", icon: "users", status: "preview" },
    { id: "admin-safety", label: "Safety & Recalls", icon: "shieldCheck", status: "preview" },
    { id: "admin-analytics", label: "Analytics", icon: "barChart", status: "preview" },
    { id: "admin-settings", label: "Platform Settings", icon: "settings", status: "preview" },
  ],
};
