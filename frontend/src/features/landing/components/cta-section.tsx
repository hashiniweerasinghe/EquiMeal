import Link from "next/link";
import { ArrowRight, HandHeart, HeartPulse, Leaf } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Button } from "@/components/ui/button";
import { StagePreviewTriggerButton } from "@/features/landing/components/stage-preview-dialog";
import {
  CTA_MISSION_INDICATORS,
  type CtaIndicatorItem,
} from "@/features/landing/data/landing-content";

const CTA_ICONS: Record<CtaIndicatorItem["icon"], React.ComponentType<{ className?: string }>> = {
  leaf: Leaf,
  handHeart: HandHeart,
  heartPulse: HeartPulse,
};

export function CTASection() {
  return (
    <SectionContainer
      id="get-started"
      aria-labelledby="get-started-heading"
      spacing="lg"
      className="scroll-mt-20 bg-[var(--background)]"
    >
      <PageContainer>
        <div className="rounded-3xl border border-[var(--brand-primary-border)] bg-[var(--brand-primary)] px-6 py-12 text-center text-white shadow-[var(--shadow-md)] sm:px-10 sm:py-16 lg:px-16">
          <div className="mx-auto max-w-3xl space-y-6">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[var(--brand-accent)] uppercase">
              BE PART OF THE CHANGE
            </span>

            <h2
              id="get-started-heading"
              className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-white sm:text-3xl lg:text-4xl"
            >
              Together, We Can Build a Future Where Good Food Reaches Everyone.
            </h2>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-[var(--green-light)] sm:text-lg">
              Whether you have surplus food to share, need food support, or plan to volunteer your
              time, there is a place for you in the EquiMeal community as live onboarding rolls out.
            </p>

            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
              <StagePreviewTriggerButton
                action="get-started"
                size="lg"
                className="min-h-12 w-full bg-[var(--brand-accent)] font-semibold text-[var(--brand-primary)] hover:bg-[var(--green-light)] focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)] sm:w-auto"
              >
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </StagePreviewTriggerButton>

              <Button
                asChild
                variant="ghost"
                size="lg"
                className="min-h-12 w-full border border-white/40 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)] sm:w-auto"
              >
                <Link href="/#how-it-works">Explore How It Works</Link>
              </Button>
            </div>

            <ul
              aria-label="EquiMeal community mission highlights"
              className="flex flex-wrap items-center justify-center gap-4 border-t border-white/15 pt-6 sm:gap-8"
            >
              {CTA_MISSION_INDICATORS.map((indicator) => {
                const Icon = CTA_ICONS[indicator.icon];
                return (
                  <li
                    key={indicator.id}
                    className="flex items-center gap-2 text-sm font-medium text-[var(--green-light)]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[var(--brand-accent)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>{indicator.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
