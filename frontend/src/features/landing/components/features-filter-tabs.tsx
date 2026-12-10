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
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {features.map((feature) => {
        const Icon = FEATURE_ICONS[feature.icon];
        return (
          <Card
            key={feature.id}
            className="flex h-full flex-col border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--brand-green)]/45"
          >
            <CardContent className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-light)] text-[var(--brand-primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant={feature.isFutureCapability ? "warning" : "neutral"}>
                  {feature.stageLabel}
                </Badge>
              </div>

              <div className="min-w-0 space-y-2">
                <h3 className="text-base font-[var(--font-heading)] font-semibold text-[var(--text-primary)] sm:text-lg">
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
        <TabsList aria-label="Platform feature categories">
          {FEATURE_CATEGORIES.map((category) => (
            <TabsTrigger key={category.id} value={category.id} className="min-h-10">
              {category.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <p className="text-sm text-[var(--text-secondary)]">
          Showing{" "}
          <span className="font-semibold text-[var(--text-primary)] tabular-nums">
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
