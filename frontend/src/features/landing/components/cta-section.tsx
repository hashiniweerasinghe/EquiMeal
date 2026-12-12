"use client";

import Link from "next/link";
import { ArrowRight, HandHeart, HeartPulse, Leaf } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { useOptionalAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import {
  CTA_MISSION_INDICATORS,
  type CtaIndicatorItem,
} from "@/features/landing/data/landing-content";
import { getRoleDashboardPath } from "@/lib/auth-redirect";

const CTA_ICONS: Record<CtaIndicatorItem["icon"], React.ComponentType<{ className?: string }>> = {
  leaf: Leaf,
  handHeart: HandHeart,
  heartPulse: HeartPulse,
};

export function CTASection() {
  const auth = useOptionalAuth();
  const activeUser = auth?.isAuthenticated ? auth.user : null;
  const primaryHref = activeUser ? getRoleDashboardPath(activeUser.role) : "/register";
  const primaryLabel = activeUser ? "Go to Dashboard" : "Get Started";

  return (
    <SectionContainer
      id="get-started"
      aria-labelledby="get-started-heading"
      spacing="lg"
      className="scroll-mt-20"
      style={{ background: "var(--gradient-natural-cream)" }}
    >
      <PageContainer>
        <ScrollReveal>
          <div
            className="relative overflow-hidden rounded-[2rem] border border-[#1e6b3d] px-6 py-12 text-center text-white shadow-[var(--shadow-elevated)] sm:px-10 sm:py-16 lg:px-16"
            style={{ background: "var(--gradient-forest)" }}
          >
            {/* Atmospheric green and amber radial accents */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#86EFAC]/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-[#F59E0B]/25 blur-3xl"
            />

            <div className="relative z-10 mx-auto max-w-3xl space-y-6">
              <span className="inline-flex items-center rounded-full border border-[#FCD34D]/35 bg-[#F59E0B]/20 px-4 py-1 text-xs font-semibold tracking-wider text-[#FDE68A] uppercase">
                BE PART OF THE CHANGE
              </span>

              <h2
                id="get-started-heading"
                className="text-2xl leading-tight font-[var(--font-heading)] font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl"
              >
                Together, We Can Build a Future Where Good Food Reaches Everyone.
              </h2>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#DCFCE7] sm:text-lg">
                Whether you have surplus food to share, need food support, or plan to volunteer your
                time, there is a place for you in the EquiMeal community as live onboarding rolls
                out.
              </p>

              <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="min-h-12 w-full rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] px-7 font-semibold text-[#172B23] shadow-[0_10px_24px_-6px_rgba(245,158,11,0.5)] transition-all hover:-translate-y-0.5 hover:brightness-105 focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)] sm:w-auto"
                >
                  <Link href={primaryHref}>
                    {primaryLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>

                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="min-h-12 w-full rounded-xl border border-white/40 bg-white/10 px-6 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)] sm:w-auto"
                >
                  <Link href="/#how-it-works">Explore How It Works</Link>
                </Button>
              </div>

              <ul
                aria-label="EquiMeal community mission highlights"
                className="flex flex-wrap items-center justify-center gap-4 border-t border-white/15 pt-6 sm:gap-8"
              >
                {CTA_MISSION_INDICATORS.map((indicator, idx) => {
                  const Icon = CTA_ICONS[indicator.icon];
                  const isAmber = idx === 1;
                  return (
                    <li
                      key={indicator.id}
                      className="flex items-center gap-2 text-sm font-medium text-[#DCFCE7]"
                    >
                      <span
                        className={
                          isAmber
                            ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/20 text-[#FDE68A]"
                            : "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-[#86EFAC]"
                        }
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span>{indicator.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </ScrollReveal>
      </PageContainer>
    </SectionContainer>
  );
}
