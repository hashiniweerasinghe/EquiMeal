import Image from "next/image";
import { Apple, Bean, HeartPulse, Info, Leaf, Utensils, Wheat } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  FUTURE_NUTRITION_CAPABILITIES,
  NUTRITION_AWARENESS_PILLARS,
  type NutritionPillarItem,
} from "@/features/landing/data/landing-content";

const NUTRITION_ICONS: Record<
  NutritionPillarItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  wheat: Wheat,
  bean: Bean,
  apple: Apple,
  leaf: Leaf,
};

export function NutritionSection() {
  return (
    <SectionContainer
      id="nutrition"
      aria-labelledby="nutrition-heading"
      spacing="lg"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--surface)]"
    >
      <PageContainer>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="space-y-4">
              <Badge variant="accent" className="px-3 py-1 text-xs font-semibold tracking-wide">
                BEYOND FOOD DISTRIBUTION
              </Badge>
              <h2
                id="nutrition-heading"
                className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
              >
                More Than Food. Better Nutrition.
              </h2>
              <div className="space-y-3 text-base leading-relaxed text-[var(--text-secondary)]">
                <p>
                  EquiMeal aims to support access to diverse and nutritious food, encouraging
                  dietary awareness and more balanced food distribution across Sri Lanka.
                </p>
                <p className="text-sm leading-relaxed sm:text-base">
                  Food availability alone does not necessarily ensure dietary diversity or balanced
                  daily nutrition—highlighting why thoughtful food pairing matters.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {NUTRITION_AWARENESS_PILLARS.map((pillar) => {
                const Icon = NUTRITION_ICONS[pillar.icon];
                return (
                  <Card
                    key={pillar.id}
                    className="flex h-full flex-col border-[var(--border)] bg-[var(--background)]"
                  >
                    <CardContent className="flex flex-1 flex-col gap-3 p-5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-light)] text-[var(--brand-primary)]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="text-base font-[var(--font-heading)] font-semibold text-[var(--text-primary)]">
                          {pillar.title}
                        </h3>
                      </div>

                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {pillar.description}
                      </p>

                      {pillar.examples ? (
                        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                          {pillar.examples.map((example) => (
                            <Badge key={example} variant="outline">
                              {example}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card className="border-[var(--border)] bg-[var(--surface-muted)]">
              <CardContent className="space-y-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--green-light)] text-[var(--brand-primary)]">
                      <HeartPulse className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-[var(--font-heading)] font-semibold text-[var(--text-primary)]">
                      Future Nutrition Support
                    </h3>
                  </div>
                  <Badge variant="warning">Planned • Stage 04</Badge>
                </div>

                <ul
                  aria-label="Planned future nutrition capabilities"
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {FUTURE_NUTRITION_CAPABILITIES.map((capability) => (
                    <li
                      key={capability}
                      className="flex items-start gap-2 text-sm text-[var(--text-primary)]"
                    >
                      <Utensils
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]"
                        aria-hidden="true"
                      />
                      <span>{capability}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--info)]" aria-hidden="true" />
                  <p>
                    <span className="font-semibold text-[var(--text-primary)]">
                      Educational Notice:
                    </span>{" "}
                    Nutrition tools, external reference datasets, and AI-assisted guidance are not
                    yet integrated. Future nutritional estimates will be educational, based on
                    reference food data, and never a substitute for professional medical or dietary
                    advice.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
              <Image
                src="/images/landing/nutrition-balanced-meals.webp"
                alt="Illustrative balanced Sri Lankan home meal with steamed red rice, red lentil dhal curry, green leafy mallung, cooked vegetables, fish, boiled eggs, papaya, and bananas"
                width={1152}
                height={864}
                sizes="(max-width: 1023px) 100vw, 42vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                Illustrative balanced Sri Lankan meal showcasing staple grains, dhal, greens,
                proteins, and local fruits for dietary diversity awareness.
              </figcaption>
            </figure>
          </div>
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
