import Image from "next/image";
import { Apple, HeartHandshake, Leaf, Recycle, Sparkles } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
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
      className="relative scroll-mt-20 overflow-hidden border-b border-[var(--amber-border)]/50 bg-[#FEF3C7]/75"
    >
      {/* Warm golden-cream & fresh-mint ambient organic shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#FDE68A]/65 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 -left-24 h-80 w-80 rounded-full bg-[#86EFAC]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-dot-organic pointer-events-none absolute inset-0 opacity-50"
      />

      <PageContainer className="relative z-10">
        <ScrollReveal>
          <div className="space-y-12 lg:space-y-14">
            {/* Editorial Title Row */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="space-y-4 lg:col-span-8">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#14532D]/15 bg-[#14532D] px-4 py-1.5 text-xs font-semibold tracking-wider text-[#FDE68A] uppercase shadow-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                  OUR PURPOSE
                </span>

                <h2
                  id="about-heading"
                  className="text-3xl leading-[1.12] font-[var(--font-heading)] font-extrabold tracking-tight text-[#14532D] sm:text-4xl lg:text-[2.75rem]"
                >
                  Bridging the Gap Between Food Surplus and Food Need
                </h2>
              </div>

              <div className="lg:col-span-4 lg:pb-1">
                <div className="inline-flex items-center gap-3 rounded-[1.5rem_0.75rem_1.5rem_0.75rem] border border-[#14532D]/15 bg-white/85 px-4 py-3 text-xs font-medium text-[#14532D] shadow-xs backdrop-blur-xs">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#14532D]">
                    <Leaf className="h-4.5 w-4.5 text-[#15803D]" aria-hidden="true" />
                  </span>
                  <span>
                    From local Sri Lankan harvests and hospitality kitchens to communities across
                    all 25 districts.
                  </span>
                </div>
              </div>
            </div>

            {/* Asymmetrical Layered Editorial Showcase + Deep Forest Mission Panel */}
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              {/* Row 1 Visual Stage: Farm Landscape (upper-left) overlapping Produce Basket (right) */}
              <div className="grid gap-6 md:grid-cols-12 md:items-center lg:col-span-12">
                <div className="relative md:col-span-7 lg:col-span-7">
                  <div className="overflow-hidden rounded-[2rem_4.5rem_2rem_3.5rem] border-4 border-white bg-white shadow-[var(--shadow-elevated)]">
                    <Image
                      src="/images/landing/about-sustainable-farming.webp"
                      alt="Sunlit rows of green crops and coconut palms across lush Sri Lankan agricultural farmland"
                      width={1152}
                      height={648}
                      sizes="(max-width: 767px) 100vw, (max-width: 1023px) 58vw, 56vw"
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                </div>

                <div className="relative z-20 md:col-span-5 md:mt-10 md:-ml-10 lg:col-span-5 lg:mt-14 lg:-ml-14">
                  <div className="overflow-hidden rounded-[3.5rem_1.75rem_3.5rem_1.75rem] border-4 border-[#FDE68A] bg-white shadow-[var(--shadow-elevated)]">
                    <Image
                      src="/images/landing/about-harvest-basket.webp"
                      alt="Sri Lankan farmer holding a handcrafted woven basket filled with fresh leafy greens, mangoes, red onions, and tomatoes"
                      width={1080}
                      height={810}
                      sizes="(max-width: 767px) 100vw, 38vw"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 bg-[#14532D] px-4 py-2.5 text-xs text-white">
                      <span className="font-semibold text-[#FDE68A]">
                        Sustainable Harvest Coordination
                      </span>
                      <span className="rounded-full bg-[#86EFAC]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#DCFCE7]">
                        Sri Lanka
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2 Contrasting Deep Forest Mission Panel + Community Sharing Inset */}
              <div className="relative lg:col-span-12 lg:-mt-6">
                <div className="relative overflow-hidden rounded-[2.25rem_1.25rem_3rem_1.25rem] border border-[#86EFAC]/25 bg-gradient-to-br from-[#0B3020] via-[#14532D] to-[#15803D] p-6 text-white shadow-[var(--shadow-elevated)] sm:p-8 lg:p-10">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F59E0B]/15 blur-3xl"
                  />

                  <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
                    <div className="space-y-4 text-base leading-relaxed text-[#ECFDF5] sm:text-[1.0625rem] lg:col-span-7">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A]/35 bg-[#F59E0B]/15 px-3.5 py-1 text-xs font-semibold text-[#FDE68A]">
                        <span>EquiMeal Mission</span>
                      </div>
                      <p>
                        Across households, hospitality venues, markets, and farms, wholesome edible
                        surplus food can go unused even while nearby communities experience
                        difficulties accessing sufficient, balanced nutrition.
                      </p>
                      <p className="text-[#DCFCE7]/95">
                        EquiMeal is a proposed technology-enabled platform designed to strengthen
                        coordination between food donors, beneficiaries, verified NGOs, and
                        volunteers across Sri Lanka—supporting responsible food redistribution as
                        core modules roll out incrementally.
                      </p>
                    </div>

                    <div className="lg:col-span-5">
                      <figure className="overflow-hidden rounded-[1.5rem_2.5rem_1.5rem_1.5rem] border-2 border-[#86EFAC]/35 bg-[#0B3020]/70 p-2 shadow-md">
                        <div className="overflow-hidden rounded-[1.15rem_2rem_1.15rem_1.15rem]">
                          <Image
                            src="/images/landing/hero-community-sharing.webp"
                            alt="Two volunteers in a sunlit Sri Lankan kitchen sorting fresh local vegetables, grains, and sealed reusable food containers on a wooden table"
                            width={1152}
                            height={864}
                            sizes="(max-width: 1023px) 100vw, 35vw"
                            className="aspect-[4/3] w-full object-cover"
                          />
                        </div>
                        <figcaption className="px-2.5 pt-2.5 pb-1 text-xs leading-relaxed text-[#DCFCE7]">
                          Illustrative Sri Lankan community kitchen preparation for safe food
                          sharing.
                        </figcaption>
                      </figure>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Connected Editorial Mission Pillars Strip */}
            <ul
              aria-label="Core EquiMeal mission pillars"
              className="grid grid-cols-1 gap-5 md:grid-cols-3"
            >
              {MISSION_PILLARS.map((pillar, index) => {
                const Icon = PILLAR_ICONS[pillar.icon];
                const isAmberAccent = index === 1;
                return (
                  <li key={pillar.id}>
                    <Card className="group h-full overflow-hidden rounded-[1.75rem_1rem_1.75rem_1rem] border-[#14532D]/15 bg-white shadow-[var(--shadow-sm)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)]">
                      <div
                        className={
                          isAmberAccent
                            ? "h-1.5 w-full bg-gradient-to-r from-[#F59E0B] to-[#FCD34D]"
                            : "h-1.5 w-full bg-gradient-to-r from-[#0B3020] via-[#14532D] to-[#16A34A]"
                        }
                        aria-hidden="true"
                      />
                      <CardContent className="flex flex-col gap-4 p-6">
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={
                              isAmberAccent
                                ? "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--amber-border)] bg-[var(--amber-light)] text-[var(--amber-foreground)] transition-transform duration-300 group-hover:scale-105"
                                : "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#86EFAC] bg-[var(--green-light)] text-[#14532D] transition-transform duration-300 group-hover:scale-105"
                            }
                          >
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="text-xs font-extrabold tracking-widest text-[#14532D]/45 tabular-nums">
                            0{index + 1}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="text-lg font-[var(--font-heading)] font-bold text-[#172B23]">
                            {pillar.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#475569]">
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
        </ScrollReveal>
      </PageContainer>
    </SectionContainer>
  );
}
