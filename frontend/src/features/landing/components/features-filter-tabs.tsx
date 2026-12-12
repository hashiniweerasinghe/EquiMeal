"use client";

import * as React from "react";
import {
  Apple,
  Bell,
  Bot,
  ClipboardList,
  MapPin,
  Network,
  PackagePlus,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FEATURE_CATEGORIES,
  PLATFORM_FEATURES,
  type FeatureCategoryId,
  type PlatformFeatureItem,
} from "@/features/landing/data/landing-content";
import { cn } from "@/lib/utils";

const FEATURE_ICONS: Record<
  PlatformFeatureItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  network: Network,
  mapPin: MapPin,
  packagePlus: PackagePlus,
  clipboardList: ClipboardList,
  truck: Truck,
  users: Users,
  shieldCheck: ShieldCheck,
  bell: Bell,
  apple: Apple,
  bot: Bot,
};

function FeatureGrid({ features }: { features: PlatformFeatureItem[] }) {
  const isTwoColView = features.length <= 2;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 md:grid-cols-2",
        isTwoColView ? "lg:grid-cols-2" : "lg:grid-cols-6"
      )}
    >
      {features.map((feature, index) => {
        const Icon = FEATURE_ICONS[feature.icon];
        const isPrimarySpotlight = !isTwoColView && index === 0;
        const isSecondarySpotlight = !isTwoColView && index === 1;
        const isWideBottom = !isTwoColView && features.length > 6 && index >= 8;
        const isAmberCard = feature.isFutureCapability || index % 3 === 2;

        const colSpanClass = isTwoColView
          ? ""
          : isPrimarySpotlight || isSecondarySpotlight || isWideBottom
            ? "lg:col-span-3"
            : "lg:col-span-2";

        if (isPrimarySpotlight) {
          return (
            <Card
              key={feature.id}
              className={cn(
                "group relative flex h-full flex-col overflow-hidden rounded-3xl border-[#1e6b3d] text-white shadow-[var(--shadow-elevated)] transition-transform duration-300 hover:-translate-y-0.5",
                colSpanClass
              )}
              style={{ background: "var(--gradient-forest)" }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[#F59E0B]/25 blur-2xl"
              />
              <CardContent className="relative z-10 flex flex-1 flex-col gap-5 p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#FDE68A] ring-1 ring-white/25">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <Badge variant="amber">{feature.stageLabel}</Badge>
                </div>

                <div className="min-w-0 space-y-2.5">
                  <h3 className="text-xl font-[var(--font-heading)] font-bold text-white">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#DCFCE7] sm:text-base">
                    {feature.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        }

        return (
          <Card
            key={feature.id}
            className={cn(
              "group flex h-full flex-col rounded-2xl border-[var(--border)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--brand-green)]/45 hover:shadow-[var(--shadow-elevated)]",
              isSecondarySpotlight
                ? "rounded-3xl bg-gradient-to-br from-[#DCFCE7]/55 via-[var(--surface)] to-[#FEF3C7]/60"
                : feature.isFutureCapability
                  ? "bg-gradient-to-br from-[var(--surface)] to-[#FEF3C7]/45"
                  : "bg-[var(--surface)]",
              colSpanClass
            )}
          >
            <CardContent className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105",
                    isAmberCard
                      ? "border border-[var(--amber-border)] bg-[var(--amber-light)] text-[var(--amber-foreground)]"
                      : "border border-[#86EFAC] bg-[var(--green-light)] text-[var(--brand-primary)]"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant={feature.isFutureCapability ? "amberSoft" : "neutral"}>
                  {feature.stageLabel}
                </Badge>
              </div>

              <div className="min-w-0 space-y-2">
                <h3 className="text-base font-[var(--font-heading)] font-bold text-[var(--text-primary)] sm:text-lg">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {feature.description}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function FeaturesFilterTabs() {
  const [selectedCategory, setSelectedCategory] = React.useState<FeatureCategoryId>("all");

  const getFilteredFeatures = (category: FeatureCategoryId): PlatformFeatureItem[] => {
    if (category === "all") {
      return PLATFORM_FEATURES;
    }
    return PLATFORM_FEATURES.filter((feature) => feature.category === category);
  };

  return (
    <Tabs
      value={selectedCategory}
      onValueChange={(value) => setSelectedCategory(value as FeatureCategoryId)}
      className="mt-8 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TabsList
          aria-label="Platform feature categories"
          className="h-auto flex-wrap gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-xs)]"
        >
          {FEATURE_CATEGORIES.map((category) => (
            <TabsTrigger
              key={category.id}
              value={category.id}
              className="min-h-10 rounded-xl px-4 data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#14532D] data-[state=active]:to-[#15803D] data-[state=active]:text-white"
            >
              {category.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <p className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-sm text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
          Showing{" "}
          <span className="font-bold text-[var(--brand-primary)] tabular-nums">
            {getFilteredFeatures(selectedCategory).length}
          </span>{" "}
          planned capabilities
        </p>
      </div>

      {FEATURE_CATEGORIES.map((category) => (
        <TabsContent key={category.id} value={category.id}>
          <FeatureGrid features={getFilteredFeatures(category.id)} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
