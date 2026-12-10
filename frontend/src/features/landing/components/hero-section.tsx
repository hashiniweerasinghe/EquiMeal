import Image from "next/image";
import { Apple, ArrowRight, HeartHandshake, Leaf, MapPin, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { StagePreviewTriggerButton } from "@/features/landing/components/stage-preview-dialog";

const HERO_PILLARS = [
  { label: "Responsible food sharing", icon: ShieldCheck },
  { label: "Community-focused nutrition", icon: Apple },
  { label: "Equitable food access", icon: HeartHandshake },
  { label: "Sustainable food distribution", icon: Leaf },
] as const;

export function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--background)] py-10 sm:py-14 lg:py-20"
    >
      <PageContainer>
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success" className="gap-1.5 px-3.5 py-1.5 text-xs font-semibold">
                <MapPin className="h-3.5 w-3.5 text-[var(--brand-green)]" aria-hidden="true" />
                Smart Food Distribution • Sri Lanka
              </Badge>
            </div>

            <div className="space-y-4">
              <h1
                id="hero-heading"
                className="text-3xl leading-[1.15] font-[var(--font-heading)] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl"
              >
                Good Food. Equal Access. Healthier Communities.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                EquiMeal is designed to connect surplus food with communities in need, reducing
                avoidable waste and supporting equitable access to nutritious food across Sri Lanka.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <StagePreviewTriggerButton
                action="donate"
                variant="default"
                size="lg"
                className="min-h-12 w-full sm:w-auto"
              >
                Donate Food
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </StagePreviewTriggerButton>

              <StagePreviewTriggerButton
                action="find"
                variant="outline"
                size="lg"
                className="min-h-12 w-full border-[var(--brand-primary)]/40 text-[var(--brand-primary)] hover:bg-[var(--green-light)] sm:w-auto"
              >
                Find Food
              </StagePreviewTriggerButton>
            </div>

            <ul
              aria-label="Core platform principles"
              className="grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-[var(--border)] pt-5 sm:grid-cols-2"
            >
              {HERO_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <li
                    key={pillar.label}
                    className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-secondary)]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--green-light)] text-[var(--brand-primary)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>{pillar.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
              <Image
                src="/images/landing/hero-community-sharing.webp"
                alt="Two volunteers in a sunlit Sri Lankan kitchen sorting fresh local vegetables, grains, and sealed reusable food containers on a wooden table"
                width={1152}
                height={864}
                priority
                sizes="(max-width: 1023px) 100vw, 42vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                Illustrative Sri Lankan community food-sharing scene showing coordinated surplus
                preparation for safe redistribution.
              </figcaption>
            </figure>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
