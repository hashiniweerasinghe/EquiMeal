import { Info } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { FeaturesFilterTabs } from "@/features/landing/components/features-filter-tabs";

export function FeaturesSection() {
  return (
    <SectionContainer
      id="features"
      aria-labelledby="features-heading"
      spacing="lg"
      className="relative scroll-mt-20 overflow-hidden border-b border-[var(--border)] bg-[var(--background)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#DCFCE7]/75 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-24 h-72 w-72 rounded-full bg-[#FEF3C7]/75 blur-3xl"
      />

      <PageContainer className="relative z-10">
        <ScrollReveal>
          <div className="max-w-3xl space-y-4">
            <Badge variant="amberSoft" className="px-3.5 py-1 text-xs font-semibold tracking-wide">
              TECHNOLOGY WITH A PURPOSE
            </Badge>
            <h2
              id="features-heading"
              className="text-2xl leading-tight font-[var(--font-heading)] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl"
            >
              Smarter Food Distribution. Stronger Communities.
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Discover the planned capabilities designed to make food redistribution more efficient,
              responsible, and accessible across Sri Lanka.
            </p>
          </div>

          <FeaturesFilterTabs />

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-[var(--shadow-xs)] sm:items-center sm:p-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--info-light)] text-[var(--info-foreground)]">
              <Info className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                Planned Platform Roadmap:
              </span>{" "}
              This landing page introduces the approved EquiMeal architecture. Live donations, smart
              matching, delivery milestones, nutrition analysis, notifications, and AI guidance will
              be delivered incrementally in upcoming phases.
            </p>
          </div>
        </ScrollReveal>
      </PageContainer>
    </SectionContainer>
  );
}
