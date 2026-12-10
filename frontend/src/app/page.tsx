import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/components/landing-page";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const hasPublicSiteUrl = Boolean(
  configuredSiteUrl && !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configuredSiteUrl)
);

const SHARE_DESCRIPTION =
  "EquiMeal connects surplus food awareness with community support, food safety guidance, and nutrition-conscious distribution planning across Sri Lanka.";

export const metadata: Metadata = {
  title: "EquiMeal | Equal Access. Better Nutrition.",
  description:
    "EquiMeal is designed to reduce avoidable food waste and support equitable redistribution of nutritious surplus food across Sri Lanka.",
  // Pre-launch indexing policy: prevent unfinished staging/preview indexing until deployment domain and MVP launch are approved.
  robots: {
    index: false,
    follow: false,
  },
  ...(hasPublicSiteUrl && configuredSiteUrl
    ? {
        metadataBase: new URL(configuredSiteUrl),
      }
    : {}),
  openGraph: {
    title: "EquiMeal | Equal Access. Better Nutrition.",
    description: SHARE_DESCRIPTION,
    type: "website",
    locale: "en_LK",
    siteName: "EquiMeal",
    ...(hasPublicSiteUrl
      ? {
          images: [
            {
              url: "/images/landing/hero-community-sharing.webp",
              width: 1152,
              height: 864,
              alt: "Illustrative Sri Lankan community food-sharing scene",
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: hasPublicSiteUrl ? "summary_large_image" : "summary",
    title: "EquiMeal | Equal Access. Better Nutrition.",
    description: SHARE_DESCRIPTION,
    ...(hasPublicSiteUrl
      ? {
          images: ["/images/landing/hero-community-sharing.webp"],
        }
      : {}),
  },
};

export default function HomePage() {
  return <LandingPage />;
}
