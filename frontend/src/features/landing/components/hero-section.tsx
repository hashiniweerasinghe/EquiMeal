import { Apple, ArrowRight, HeartHandshake, Leaf, MapPin, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { HeroCarousel } from "@/features/landing/components/hero-carousel";
import { StagePreviewTriggerButton } from "@/features/landing/components/stage-preview-dialog";
import { HERO_CAROUSEL_SLIDES } from "@/features/landing/data/landing-content";

const HERO_PILLARS = [
  { label: "Responsible food sharing", icon: ShieldCheck, accent: "green" },
  { label: "Equitable food access", icon: HeartHandshake, accent: "amber" },
  { label: "Community-focused nutrition", icon: Apple, accent: "green" },
  { label: "Sustainable food distribution", icon: Leaf, accent: "amber" },
] as const;

export function HeroSection() {
  return (
    <section id="home" aria-labelledby="hero-heading" className="relative scroll-mt-20">
      <HeroCarousel slides={HERO_CAROUSEL_SLIDES}>
        <PageContainer className="pt-24 pb-8 sm:pt-28 sm:pb-10 lg:pt-32 lg:pb-12">
          <div className="max-w-3xl space-y-6">
            {/* Editorial Brand Crest & Location Pill */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/20 bg-[#103820]/75 px-3.5 py-2 backdrop-blur-md">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#16A34A] to-[#14532D] text-white shadow-sm ring-1 ring-[#86EFAC]/40">
                  <Leaf className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="leading-tight">
                  <span className="block text-sm font-[var(--font-heading)] font-bold tracking-tight text-white">
                    EquiMeal
                  </span>
                  <span className="block text-[11px] font-medium text-[#FDE68A]">
                    Equal Access. Better Nutrition.
                  </span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#86EFAC]/35 bg-[#14532D]/75 px-3.5 py-1.5 text-xs font-semibold text-[#DCFCE7] backdrop-blur-md">
                <MapPin className="h-3.5 w-3.5 text-[#FDE68A]" aria-hidden="true" />
                Smart Food Distribution • Sri Lanka
              </span>
            </div>

            {/* Editorial Headline & Supporting Mission */}
            <div className="space-y-4">
              <h1
                id="hero-heading"
                className="text-3xl leading-[1.12] font-[var(--font-heading)] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem]"
              >
                Good Food. <span className="text-[#86EFAC]">Equal Access.</span>{" "}
                <span className="text-[#FDE68A]">Healthier Communities.</span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-[#ECFDF5]/95 sm:text-lg">
                EquiMeal is designed to connect surplus food with communities in need, reducing
                avoidable waste and supporting equitable access to nutritious food across Sri Lanka.
              </p>
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <StagePreviewTriggerButton
                action="donate"
                variant="default"
                size="lg"
                className="min-h-12 w-full border border-[#86EFAC]/35 bg-gradient-to-r from-[#15803D] to-[#16A34A] px-7 text-base font-semibold text-white shadow-[0_12px_28px_-6px_rgba(22,163,74,0.55)] transition-all hover:-translate-y-0.5 hover:brightness-105 focus-visible:ring-white focus-visible:ring-offset-[#14532D] sm:w-auto"
              >
                Donate Food
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </StagePreviewTriggerButton>

              <StagePreviewTriggerButton
                action="find"
                variant="secondary"
                size="lg"
                className="min-h-12 w-full border border-[#FCD34D]/60 bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] px-7 text-base font-semibold text-[#172B23] shadow-[0_10px_24px_-6px_rgba(245,158,11,0.45)] transition-all hover:-translate-y-0.5 hover:brightness-105 focus-visible:ring-white focus-visible:ring-offset-[#14532D] sm:w-auto"
              >
                Find Food
              </StagePreviewTriggerButton>
            </div>
          </div>

          {/* Floating Glassmorphism Mission Strip */}
          <ul
            aria-label="Core platform principles"
            className="mt-10 grid grid-cols-1 gap-3 rounded-2xl border border-white/15 bg-[#0e361d]/75 p-4 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-4 lg:p-5"
          >
            {HERO_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const isAmber = pillar.accent === "amber";
              return (
                <li
                  key={pillar.label}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-medium text-white"
                >
                  <span
                    className={
                      isAmber
                        ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/20 text-[#FDE68A] ring-1 ring-[#F59E0B]/40"
                        : "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#16A34A]/30 text-[#86EFAC] ring-1 ring-[#86EFAC]/35"
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{pillar.label}</span>
                </li>
              );
            })}
          </ul>
        </PageContainer>
      </HeroCarousel>
    </section>
  );
}
