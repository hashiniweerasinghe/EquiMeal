import { Apple, HeartHandshake, Recycle } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MISSION_PILLARS, type MissionPillarItem } from "@/features/landing/data/landing-content";

const PILLAR_ICONS: Record<
  MissionPillarItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  recycle: Recycle,
  heartHandshake: HeartHandshake,
  apple: Apple,
};

export function AboutSection() {
  return (
    <SectionContainer
      id="about"
      aria-labelledby="about-heading"
      spacing="lg"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--surface-muted)]"
    >
      <PageContainer>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <Badge variant="success" className="px-3 py-1 text-xs font-semibold tracking-wide">
              OUR PURPOSE
            </Badge>

            <h2
              id="about-heading"
              className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              Bridging the Gap Between Food Surplus and Food Need
            </h2>

            <div className="space-y-4 text-base leading-relaxed text-[var(--text-secondary)]">
              <p>
                Across households, hospitality venues, markets, and farms, wholesome edible surplus
                food can go unused even while nearby communities experience difficulties accessing
                sufficient, balanced nutrition.
              </p>
              <p>
                EquiMeal is a proposed technology-enabled platform designed to strengthen
                coordination between food donors, beneficiaries, verified NGOs, and volunteers
                across Sri Lanka—supporting responsible food redistribution as core modules roll out
                incrementally.
              </p>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <ul aria-label="Core EquiMeal mission pillars" className="space-y-4">
              {MISSION_PILLARS.map((pillar) => {
                const Icon = PILLAR_ICONS[pillar.icon];
                return (
                  <li key={pillar.id}>
                    <Card className="transition-colors hover:border-[var(--brand-green)]/50">
                      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--green-light)] text-[var(--brand-primary)]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 space-y-1.5">
                          <h3 className="text-lg font-[var(--font-heading)] font-semibold text-[var(--text-primary)]">
                            {pillar.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                            {pillar.description}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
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
