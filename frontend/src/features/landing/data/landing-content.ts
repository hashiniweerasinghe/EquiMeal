import { type EquiMealRole } from "@/config/navigation";

export type LandingIconKey =
  | "recycle"
  | "heartHandshake"
  | "apple"
  | "packagePlus"
  | "clipboardList"
  | "network"
  | "truck"
  | "handHeart"
  | "mapPin"
  | "users"
  | "shieldCheck"
  | "bell"
  | "bot"
  | "calendarCheck"
  | "thermometer"
  | "alertTriangle"
  | "clipboardCheck"
  | "wheat"
  | "bean"
  | "leaf"
  | "heartPulse"
  | "utensils";

export interface MissionPillarItem {
  id: string;
  title: string;
  description: string;
  icon: Extract<LandingIconKey, "recycle" | "heartHandshake" | "apple">;
}

export interface WorkflowStepItem {
  stepNumber: string;
  title: string;
  description: string;
  icon: Extract<
    LandingIconKey,
    "packagePlus" | "clipboardList" | "network" | "truck" | "handHeart"
  >;
}

export type FeatureCategoryId = "all" | "core" | "nutrition-ai";

export interface FeatureCategoryTab {
  id: FeatureCategoryId;
  label: string;
}

export interface PlatformFeatureItem {
  id: string;
  title: string;
  description: string;
  category: Exclude<FeatureCategoryId, "all">;
  stageLabel: string;
  isFutureCapability?: boolean;
  icon: Extract<
    LandingIconKey,
    | "network"
    | "mapPin"
    | "packagePlus"
    | "clipboardList"
    | "truck"
    | "users"
    | "shieldCheck"
    | "bell"
    | "apple"
    | "bot"
  >;
}

// ADMIN is strictly excluded from public-facing registration roles.
export type PublicRoleCode = Exclude<EquiMealRole, "ADMIN">;

export type RolePreviewActionId = "role-donor" | "role-beneficiary" | "role-ngo" | "role-volunteer";

export interface PublicRoleItem {
  role: PublicRoleCode;
  title: string;
  intendedUsers: string;
  benefits: string[];
  verificationPolicy: string;
  privacyNote?: string;
  ctaLabel: string;
  ctaAction: RolePreviewActionId;
  image: {
    src: string;
    alt: string;
  };
}

export interface HeroSlideItem {
  id: string;
  themeLabel: string;
  caption: string;
  src: string;
  alt: string;
}

export const HERO_CAROUSEL_SLIDES: HeroSlideItem[] = [
  {
    id: "fresh-harvest-sustainability",
    themeLabel: "Fresh Food & Sustainability",
    caption: "Wholesome Sri Lankan harvests preserved through responsible community coordination.",
    src: "/images/landing/hero-fresh-harvest.webp",
    alt: "Sunlit spread of fresh Sri Lankan tropical fruits, leafy greens, vegetables, red rice, and heirloom grains on a natural wooden table",
  },
  {
    id: "community-food-sharing",
    themeLabel: "Community Food Sharing",
    caption: "Preparing surplus food safely for respectful neighborhood distribution.",
    src: "/images/landing/hero-community-sharing.webp",
    alt: "Volunteers in a sunlit Sri Lankan kitchen sorting fresh local vegetables, grains, and sealed reusable food containers",
  },
  {
    id: "responsible-food-donation",
    themeLabel: "Responsible Food Donation",
    caption: "Connecting hospitality and culinary surplus before edible food becomes waste.",
    src: "/images/landing/role-donor.webp",
    alt: "Sri Lankan chef carefully packing fresh surplus prepared meal trays in food-grade sealed containers",
  },
  {
    id: "healthy-nutrition",
    themeLabel: "Balanced Nutrition",
    caption: "Supporting dietary variety alongside everyday staple food availability.",
    src: "/images/landing/nutrition-balanced-meals.webp",
    alt: "Balanced Sri Lankan meal with red rice, lentils, vibrant cooked greens, vegetables, and fresh fruit",
  },
  {
    id: "community-collaboration",
    themeLabel: "Community Collaboration",
    caption: "Empowering verified organizations and volunteers across Sri Lanka.",
    src: "/images/landing/hero-community-collaboration.webp",
    alt: "Sri Lankan community volunteers in forest-green aprons organizing fresh produce crates and sealed food boxes together",
  },
];

export const MISSION_PILLARS: MissionPillarItem[] = [
  {
    id: "reduce-food-waste",
    title: "Reduce Food Waste",
    description:
      "Create a structured pathway for sharing suitable surplus food before it becomes waste.",
    icon: "recycle",
  },
  {
    id: "equitable-food-access",
    title: "Equitable Food Access",
    description:
      "Improve coordination between available food resources and communities requiring food support.",
    icon: "heartHandshake",
  },
  {
    id: "better-nutrition",
    title: "Better Nutrition",
    description:
      "Encourage access to diverse, nutritious food while considering dietary requirements and food safety.",
    icon: "apple",
  },
];

export const WORKFLOW_STEPS: WorkflowStepItem[] = [
  {
    stepNumber: "01",
    title: "List Surplus Food",
    description:
      "Food donors provide details about available food, quantities, expiry windows, storage requirements, and allergen information.",
    icon: "packagePlus",
  },
  {
    stepNumber: "02",
    title: "Submit Food Requests",
    description:
      "Beneficiaries and eligible NGOs submit food requests based on their needs, urgency, quantities, and dietary requirements.",
    icon: "clipboardList",
  },
  {
    stepNumber: "03",
    title: "Smart Food Matching",
    description:
      "The planned matching system evaluates suitable food and request combinations using location, availability, expiry urgency, quantity compatibility, and dietary requirements.",
    icon: "network",
  },
  {
    stepNumber: "04",
    title: "Coordinate Delivery",
    description:
      "Approved volunteers—verified via email and mandatory administrator approval—and eligible organizations coordinate collection and distribution within suitable service areas.",
    icon: "truck",
  },
  {
    stepNumber: "05",
    title: "Support Communities",
    description:
      "Recipients receive coordinated food support through responsible handoffs, with planned delivery confirmation and feedback mechanisms.",
    icon: "handHeart",
  },
];

export const FEATURE_CATEGORIES: FeatureCategoryTab[] = [
  { id: "all", label: "All Features" },
  { id: "core", label: "Core Distribution" },
  { id: "nutrition-ai", label: "Nutrition and Intelligent Support" },
];

export const PLATFORM_FEATURES: PlatformFeatureItem[] = [
  {
    id: "smart-food-matching",
    title: "Smart Food Matching",
    description:
      "Planned rule-based matching evaluating location, food availability, expiry urgency, unit compatibility, and dietary needs to prevent duplicate allocations.",
    category: "core",
    stageLabel: "Planned • Stage 03",
    icon: "network",
  },
  {
    id: "location-discovery",
    title: "Location-Based Food Discovery",
    description:
      "District-level food discovery and privacy-preserving coordination across all 25 Sri Lankan districts without exposing private beneficiary addresses.",
    category: "core",
    stageLabel: "Planned • Stage 03",
    icon: "mapPin",
  },
  {
    id: "donation-management",
    title: "Food Donation Management",
    description:
      "Structured surplus listings capturing standardized quantities, preparation and expiry times, storage conditions, and explicit allergen disclosures.",
    category: "core",
    stageLabel: "Planned • Stage 02",
    icon: "packagePlus",
  },
  {
    id: "request-management",
    title: "Food Request Management",
    description:
      "Support requests tailored to household or community needs, capturing required quantities, urgency levels, and dietary restrictions.",
    category: "core",
    stageLabel: "Planned • Stage 02",
    icon: "clipboardList",
  },
  {
    id: "delivery-tracking",
    title: "Delivery Tracking",
    description:
      "Status-based handoff milestones covering volunteer assignment, pickup confirmation, transit updates, and receiver verification.",
    category: "core",
    stageLabel: "Planned • Stage 03",
    icon: "truck",
  },
  {
    id: "volunteer-coordination",
    title: "Volunteer Coordination",
    description:
      "Connects administrator-approved volunteers with suitable collection and delivery tasks within their chosen Sri Lankan service districts.",
    category: "core",
    stageLabel: "Planned • Stage 03",
    icon: "users",
  },
  {
    id: "food-safety-awareness",
    title: "Food Safety and Quality Awareness",
    description:
      "Expiry window checks, storage type guidance, allergen indicators, and incident reporting tools designed to support responsible handling.",
    category: "core",
    stageLabel: "Planned • Stage 02",
    icon: "shieldCheck",
  },
  {
    id: "notifications",
    title: "Notifications",
    description:
      "Timely in-app and email notifications for matching updates, urgent requests, volunteer assignments, and delivery status changes.",
    category: "core",
    stageLabel: "Planned • Stage 03",
    icon: "bell",
  },
  {
    id: "nutrition-support",
    title: "Nutrition Support",
    description:
      "Educational nutrition awareness, labeled nutritional estimates, and community-level gap indicators supporting balanced dietary variety.",
    category: "nutrition-ai",
    stageLabel: "Planned • Stage 04",
    icon: "apple",
  },
  {
    id: "ai-powered-assistance",
    title: "AI-Powered Assistance",
    description:
      "Planned future multilingual guidance for navigating EquiMeal, food redistribution workflows, and general storage or nutrition questions.",
    category: "nutrition-ai",
    stageLabel: "Future Capability • Stage 04",
    isFutureCapability: true,
    icon: "bot",
  },
];

export const PUBLIC_USER_ROLES: PublicRoleItem[] = [
  {
    role: "DONOR",
    title: "Food Donors",
    intendedUsers: "Hotels, restaurants, supermarkets, farms, caterers & individuals",
    benefits: [
      "Share suitable surplus food",
      "Manage food donation listings",
      "Provide expiry and storage information",
      "Support responsible food redistribution",
    ],
    verificationPolicy: "Email verification required (organization verification optional).",
    ctaLabel: "Become a Donor",
    ctaAction: "role-donor",
    image: {
      src: "/images/landing/role-donor.webp",
      alt: "Illustrative Sri Lankan kitchen manager packing fresh surplus bread, vegetables, and sealed containers in daylight",
    },
  },
  {
    role: "BENEFICIARY",
    title: "Beneficiaries",
    intendedUsers: "Individuals and families requiring food support",
    benefits: [
      "Submit food requests",
      "Specify dietary requirements",
      "Discover suitable food support",
      "Receive relevant request and delivery updates",
    ],
    verificationPolicy: "Email verification required.",
    privacyNote: "Personal addresses and household details remain protected from public maps.",
    ctaLabel: "Find Food Support",
    ctaAction: "role-beneficiary",
    image: {
      src: "/images/landing/role-beneficiary.webp",
      alt: "Illustrative Sri Lankan family arranging fresh local vegetables, fruit, rice, and lentils on a sunlit kitchen table",
    },
  },
  {
    role: "NGO",
    title: "NGOs and Community Organizations",
    intendedUsers: "Registered charities & community organizations",
    benefits: [
      "Coordinate community food requests",
      "Manage suitable bulk food collection",
      "Support community-level distribution",
      "Coordinate with donors and volunteers",
    ],
    verificationPolicy: "Email verification and mandatory administrator approval required.",
    ctaLabel: "Partner With Us",
    ctaAction: "role-ngo",
    image: {
      src: "/images/landing/role-ngo.webp",
      alt: "Illustrative Sri Lankan community organization coordinators packing uniform reusable food parcels inside an airy center",
    },
  },
  {
    role: "VOLUNTEER",
    title: "Volunteers",
    intendedUsers: "Community helpers assisting with safe collection & handoffs",
    benefits: [
      "Support food collection",
      "Coordinate pickup and delivery",
      "Serve selected districts",
      "Contribute to responsible community distribution",
    ],
    verificationPolicy:
      "Email verification required; mandatory administrator approval required before delivery assignments or recipient PII access.",
    ctaLabel: "Become a Volunteer",
    ctaAction: "role-volunteer",
    image: {
      src: "/images/landing/role-volunteer.webp",
      alt: "Illustrative Sri Lankan volunteer carefully loading sealed insulated food delivery crates into a vehicle in morning light",
    },
  },
];

export interface FoodSafetyPrincipleItem {
  id: string;
  title: string;
  description: string;
  tags?: string[];
  icon: Extract<
    LandingIconKey,
    "calendarCheck" | "thermometer" | "shieldCheck" | "alertTriangle" | "clipboardCheck"
  >;
}

export interface NutritionPillarItem {
  id: string;
  title: string;
  description: string;
  examples?: string[];
  icon: Extract<LandingIconKey, "wheat" | "bean" | "apple" | "leaf">;
}

export const STORAGE_CATEGORIES = ["Ambient", "Refrigerated", "Frozen"] as const;

export const FOOD_SAFETY_PRINCIPLES: FoodSafetyPrincipleItem[] = [
  {
    id: "expiry-awareness",
    title: "Expiry Awareness",
    description:
      "Preparation times, expiry details, and suitable sharing windows help donors and coordinators prioritize wholesome food. Planned matching safeguards are designed to exclude expired listings automatically once live modules launch.",
    icon: "calendarCheck",
  },
  {
    id: "proper-storage",
    title: "Proper Food Storage",
    description:
      "Clear storage guidance helps contributors handle items appropriately during holding and pickup using standardized storage categories.",
    tags: [...STORAGE_CATEGORIES],
    icon: "thermometer",
  },
  {
    id: "responsible-handling",
    title: "Responsible Food Handling",
    description:
      "Emphasizes hygienic preparation spaces, clean sealed food-grade packaging, and timely collection and handoffs without implying that every listing is physically inspected or certified.",
    icon: "shieldCheck",
  },
  {
    id: "allergen-awareness",
    title: "Allergen Awareness",
    description:
      "Transparent allergen declarations help protect recipients with sensitivities. Missing or undeclared allergen information must always be treated as unknown—never as allergen-free.",
    icon: "alertTriangle",
  },
  {
    id: "incident-reporting",
    title: "Quality and Incident Reporting",
    description:
      "Planned reporting tools will allow donors, recipients, NGOs, and volunteers to flag food quality concerns for structured administrative review and recall handling in later stages.",
    icon: "clipboardCheck",
  },
];

export const NUTRITION_AWARENESS_PILLARS: NutritionPillarItem[] = [
  {
    id: "staples-energy",
    title: "Energy and Staple Foods",
    description:
      "Staple foods provide an accessible foundation of daily dietary energy across communities.",
    examples: ["Sri Lankan rice", "Whole grains"],
    icon: "wheat",
  },
  {
    id: "protein-sources",
    title: "Protein Sources",
    description:
      "Both plant-based and animal protein sources support balanced meals while accommodating dietary preferences and allergen disclosures.",
    examples: ["Dhal", "Pulses", "Legumes", "Eggs", "Fish"],
    icon: "bean",
  },
  {
    id: "fruits-vegetables",
    title: "Fruits and Vegetables",
    description:
      "Access to seasonal vegetables and fresh local fruit contributes important fiber and dietary variety.",
    examples: ["Leafy greens (mallung)", "Okra & brinjal", "Papaya & bananas"],
    icon: "apple",
  },
  {
    id: "dietary-diversity",
    title: "Dietary Diversity",
    description:
      "Encourages combining varied food groups across meals rather than focusing solely on food volume, without prescribing individualized diets or targets.",
    icon: "leaf",
  },
];

export const FUTURE_NUTRITION_CAPABILITIES: string[] = [
  "Food nutrition information",
  "Estimated nutritional values",
  "Dietary diversity awareness",
  "Nutritional gap indicators",
  "Nutrition-aware food distribution support",
  "Future AI-assisted general nutrition guidance",
];

export interface CtaIndicatorItem {
  id: string;
  label: string;
  icon: Extract<LandingIconKey, "leaf" | "handHeart" | "heartPulse">;
}

export const CTA_MISSION_INDICATORS: CtaIndicatorItem[] = [
  { id: "reduce-waste", label: "Reduce Food Waste", icon: "leaf" },
  { id: "share-responsibly", label: "Share Food Responsibly", icon: "handHeart" },
  { id: "support-nutrition", label: "Support Better Nutrition", icon: "heartPulse" },
];

export interface FooterLinkItem {
  label: string;
  href: string;
}

export const FOOTER_QUICK_LINKS: FooterLinkItem[] = [
  { label: "Home", href: "/#home" },
  { label: "About EquiMeal", href: "/#about" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Platform Features", href: "/#features" },
];

export const FOOTER_COMMUNITY_LINKS: FooterLinkItem[] = [
  { label: "Food Donors", href: "/#role-donor" },
  { label: "Beneficiaries", href: "/#role-beneficiary" },
  { label: "NGOs and Community Organizations", href: "/#role-ngo" },
  { label: "Volunteers", href: "/#role-volunteer" },
];

export const FOOTER_RESOURCE_LINKS: FooterLinkItem[] = [
  { label: "Food Safety", href: "/#food-safety" },
  { label: "Nutrition Awareness", href: "/#nutrition" },
  { label: "Get Started", href: "/#get-started" },
];

export const FOOTER_UPCOMING_RESOURCES: string[] = [
  "FAQ & Support (Upcoming)",
  "Privacy & Terms (Upcoming)",
];
