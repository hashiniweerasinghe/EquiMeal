import { ClipboardList, HandHeart, Info, Network, PackagePlus, Truck } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { WORKFLOW_STEPS, type WorkflowStepItem } from "@/features/landing/data/landing-content";

const STEP_ICONS: Record<WorkflowStepItem["icon"], React.ComponentType<{ className?: string }>> = {
  packagePlus: PackagePlus,
  clipboardList: ClipboardList,
  network: Network,
  truck: Truck,
  handHeart: HandHeart,
};

export function HowItWorksSection() {
  return (
    <SectionContainer
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      spacing="lg"
      className="relative scroll-mt-20 overflow-hidden border-b border-[var(--border)]"
      style={{ background: "var(--gradient-natural-cream)" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-72 w-72 rounded-full bg-[#DCFCE7]/80 blur-3xl"
      />

      <PageContainer className="relative z-10">
        <ScrollReveal>
          <div className="max-w-3xl space-y-4">
            <Badge variant="success" className="px-3.5 py-1 text-xs font-semibold tracking-wide">
              SIMPLE. RESPONSIBLE. CONNECTED.
            </Badge>
            <h2
              id="how-it-works-heading"
              className="text-2xl leading-tight font-[var(--font-heading)] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl"
            >
              How EquiMeal Works
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              From surplus food to meaningful community support, EquiMeal is designed to simplify
              responsible food redistribution.
            </p>
          </div>

          {/* Connected Workflow Track */}
          <div className="relative mt-12">
            {/* Desktop connecting dashed path */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-11 right-16 left-16 hidden border-t-2 border-dashed border-[#15803D]/30 xl:block"
            />

            <ol
              aria-label="Intended five-step food redistribution workflow"
              className="relative grid grid-cols-1 gap-5 pl-6 before:absolute before:top-4 before:bottom-4 before:left-2 before:w-0.5 before:bg-gradient-to-b before:from-[#16A34A] before:via-[#F59E0B] before:to-[#14532D] md:grid-cols-2 md:pl-0 md:before:hidden xl:grid-cols-5"
            >
              {WORKFLOW_STEPS.map((step, index) => {
                const Icon = STEP_ICONS[step.icon];
                const isAmber = index % 2 === 1;
                return (
                  <li key={step.stepNumber} className="group relative flex min-w-0">
                    {/* Mobile vertical timeline marker */}
                    <span
                      aria-hidden="true"
                      className={
                        isAmber
                          ? "absolute top-6 -left-[22px] h-3.5 w-3.5 rounded-full border-2 border-white bg-[#F59E0B] shadow-xs md:hidden"
                          : "absolute top-6 -left-[22px] h-3.5 w-3.5 rounded-full border-2 border-white bg-[#15803D] shadow-xs md:hidden"
                      }
                    />

                    <Card className="flex w-full flex-col overflow-hidden rounded-2xl border-[var(--border)] bg-[var(--surface)]/95 shadow-[var(--shadow-sm)] transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-elevated)]">
                      {/* Top Color Accent Strip */}
                      <div
                        aria-hidden="true"
                        className={
                          isAmber
                            ? "h-1.5 w-full bg-gradient-to-r from-[#F59E0B] to-[#FCD34D]"
                            : "h-1.5 w-full bg-gradient-to-r from-[#14532D] to-[#16A34A]"
                        }
                      />

                      <CardContent className="flex flex-1 flex-col gap-4 p-5">
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={
                              isAmber
                                ? "inline-flex h-9 min-w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#FBBF24] px-2.5 text-xs font-extrabold tracking-wider text-[#172B23] tabular-nums shadow-xs"
                                : "inline-flex h-9 min-w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#14532D] to-[#15803D] px-2.5 text-xs font-extrabold tracking-wider text-white tabular-nums shadow-xs"
                            }
                          >
                            {step.stepNumber}
                          </span>
                          <span
                            className={
                              isAmber
                                ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--amber-border)] bg-[var(--amber-light)] text-[var(--amber-foreground)] transition-transform duration-300 group-hover:scale-105"
                                : "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#86EFAC] bg-[var(--green-light)] text-[var(--brand-primary)] transition-transform duration-300 group-hover:scale-105"
                            }
                          >
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-base font-[var(--font-heading)] font-bold text-[var(--text-primary)]">
                            {step.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                            {step.description}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-[var(--shadow-xs)] sm:items-center sm:p-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--info-light)] text-[var(--info-foreground)]">
              <Info className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                Intended Platform Workflow:
              </span>{" "}
              Live donation listings, food requests, matching recommendations, and delivery tracking
              are scheduled for upcoming Stage 02 and Stage 03 development phases.
            </p>
          </div>
        </ScrollReveal>
      </PageContainer>
    </SectionContainer>
  );
}
