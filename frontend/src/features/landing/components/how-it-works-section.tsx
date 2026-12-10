import { ClipboardList, HandHeart, Info, Network, PackagePlus, Truck } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--surface)]"
    >
      <PageContainer>
        <div className="max-w-3xl space-y-4">
          <Badge variant="accent" className="px-3 py-1 text-xs font-semibold tracking-wide">
            SIMPLE. RESPONSIBLE. CONNECTED.
          </Badge>
          <h2
            id="how-it-works-heading"
            className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            How EquiMeal Works
          </h2>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            From surplus food to meaningful community support, EquiMeal is designed to simplify
            responsible food redistribution.
          </p>
        </div>

        <ol
          aria-label="Intended five-step food redistribution workflow"
          className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5"
        >
          {WORKFLOW_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step.icon];
            const hasConnector = index < WORKFLOW_STEPS.length - 1;
            return (
              <li key={step.stepNumber} className="relative flex min-w-0">
                <Card className="flex w-full flex-col border-[var(--border)] bg-[var(--background)]">
                  <CardContent className="flex flex-1 flex-col gap-4 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex h-8 min-w-10 items-center justify-center rounded-lg bg-[var(--brand-primary)] px-2.5 text-xs font-bold tracking-wider text-white tabular-nums">
                        {step.stepNumber}
                      </span>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-light)] text-[var(--brand-primary)]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-base font-[var(--font-heading)] font-semibold text-[var(--text-primary)]">
                        {step.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {step.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {hasConnector ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none hidden xl:absolute xl:top-9 xl:-right-3 xl:z-10 xl:block xl:h-0.5 xl:w-2 xl:bg-[var(--brand-green)]/45"
                  />
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:items-center sm:p-5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--info-light)] text-[var(--info-foreground)]">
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
      </PageContainer>
    </SectionContainer>
  );
}
