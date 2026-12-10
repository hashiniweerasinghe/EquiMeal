import { Info } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { FeaturesFilterTabs } from "@/features/landing/components/features-filter-tabs";

export function FeaturesSection() {
  return (
    <SectionContainer
      id="features"
      aria-labelledby="features-heading"
      spacing="lg"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--background)]"
    >
      <PageContainer>
        <div className="max-w-3xl space-y-4">
          <Badge variant="success" className="px-3 py-1 text-xs font-semibold tracking-wide">
            TECHNOLOGY WITH A PURPOSE
          </Badge>
          <h2
            id="features-heading"
            className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            Smarter Food Distribution. Stronger Communities.
          </h2>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Discover the planned capabilities designed to make food redistribution more efficient,
            responsible, and accessible across Sri Lanka.
          </p>
        </div>

        <FeaturesFilterTabs />

        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:items-center sm:p-5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--info-light)] text-[var(--info-foreground)]">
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
      </PageContainer>
    </SectionContainer>
  );
}
