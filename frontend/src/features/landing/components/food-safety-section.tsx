import Image from "next/image";
import {
  AlertTriangle,
  CalendarCheck,
  ClipboardCheck,
  Info,
  ShieldCheck,
  Thermometer,
} from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  FOOD_SAFETY_PRINCIPLES,
  type FoodSafetyPrincipleItem,
} from "@/features/landing/data/landing-content";

const SAFETY_ICONS: Record<
  FoodSafetyPrincipleItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  calendarCheck: CalendarCheck,
  thermometer: Thermometer,
  shieldCheck: ShieldCheck,
  alertTriangle: AlertTriangle,
  clipboardCheck: ClipboardCheck,
};

export function FoodSafetySection() {
  return (
    <SectionContainer
      id="food-safety"
      aria-labelledby="food-safety-heading"
      spacing="lg"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--surface-muted)]"
    >
      <PageContainer>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
              <Image
                src="/images/landing/food-safety-storage.webp"
                alt="Illustrative Sri Lankan community kitchen countertop showing sealed food-grade containers, washed vegetables, dry grains in jars, and an insulated chilled storage crate"
                width={1152}
                height={864}
                sizes="(max-width: 1023px) 100vw, 42vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                Illustrative clean kitchen storage and sealed container preparation—shown for
                general hygiene awareness rather than active facility certification.
              </figcaption>
            </figure>
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="space-y-4">
              <Badge variant="success" className="px-3 py-1 text-xs font-semibold tracking-wide">
                RESPONSIBLE FOOD SHARING
              </Badge>
              <h2
                id="food-safety-heading"
                className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
              >
                Food Safety Comes First.
              </h2>
              <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                Responsible food redistribution begins with proper handling, storage, expiry
                awareness, and transparent food information. EquiMeal is designed to encourage
                responsible food-sharing practices throughout the planned distribution process.
              </p>
            </div>

            <ul aria-label="Food safety awareness principles" className="space-y-3.5">
              {FOOD_SAFETY_PRINCIPLES.map((principle) => {
                const Icon = SAFETY_ICONS[principle.icon];
                return (
                  <li key={principle.id}>
                    <Card className="border-[var(--border)] bg-[var(--surface)]">
                      <CardContent className="flex flex-col gap-3.5 p-5 sm:flex-row sm:items-start">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-light)] text-[var(--brand-primary)]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 space-y-2">
                          <h3 className="text-base font-[var(--font-heading)] font-semibold text-[var(--text-primary)] sm:text-lg">
                            {principle.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                            {principle.description}
                          </p>
                          {principle.tags ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {principle.tags.map((tag) => (
                                <Badge key={tag} variant="neutral">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--warning-light)] text-[var(--warning-foreground)]">
                <Info className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                <span className="font-semibold text-[var(--text-primary)]">
                  Safety Awareness Note:
                </span>{" "}
                This overview shares general food-handling guidance and outlines planned platform
                safeguards. It does not guarantee food safety, regulatory certification, or physical
                inspection coverage.
              </p>
            </div>
          </div>
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
