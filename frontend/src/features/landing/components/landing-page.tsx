import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { AboutSection } from "@/features/landing/components/about-section";
import { CTASection } from "@/features/landing/components/cta-section";
import { FeaturesSection } from "@/features/landing/components/features-section";
import { FoodSafetySection } from "@/features/landing/components/food-safety-section";
import { HeroSection } from "@/features/landing/components/hero-section";
import { HowItWorksSection } from "@/features/landing/components/how-it-works-section";
import { NutritionSection } from "@/features/landing/components/nutrition-section";
import { UserRolesSection } from "@/features/landing/components/user-roles-section";

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <PublicHeader transparentOverHero />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <HeroSection />
        <AboutSection />
        <HowItWorksSection />
        <FeaturesSection />
        <UserRolesSection />
        <FoodSafetySection />
        <NutritionSection />
        <CTASection />
      </main>
      <PublicFooter />
    </div>
  );
}
