import Link from "next/link";
import { Leaf, MapPin } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import {
  FOOTER_COMMUNITY_LINKS,
  FOOTER_QUICK_LINKS,
  FOOTER_RESOURCE_LINKS,
  FOOTER_UPCOMING_RESOURCES,
} from "@/features/landing/data/landing-content";

const currentYear = new Date().getFullYear();

export function PublicFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[var(--brand-primary-border)] bg-[#0f3d21] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#16A34A] via-[#F59E0B] to-[#86EFAC]"
      />
      <PageContainer className="py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 sm:col-span-2 lg:col-span-4">
            <Link
              href="/#home"
              aria-label="EquiMeal — Equal Access. Better Nutrition."
              className="inline-flex items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]"
            >
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#16A34A] to-[#14532D] text-white ring-1 ring-[#86EFAC]/40">
                <Leaf className="h-5 w-5" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#0f3d21]"
                />
              </span>
              <span>
                <span className="block text-lg leading-tight font-[var(--font-heading)] font-bold text-white">
                  EquiMeal
                </span>
                <span className="block text-xs text-[var(--green-light)]">
                  Equal Access. Better Nutrition.
                </span>
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-[var(--green-light)]">
              EquiMeal is designed to support responsible food redistribution, equitable food
              access, and nutrition awareness across Sri Lanka.
            </p>

            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-accent)]">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Focused on communities across all 25 districts of Sri Lanka</span>
            </p>
          </div>

          <nav aria-label="Footer quick links" className="space-y-3 lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm text-[var(--green-light)]">
              {FOOTER_QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-8 items-center rounded transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Footer community roles" className="space-y-3 lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">Community</h3>
            <ul className="space-y-2 text-sm text-[var(--green-light)]">
              {FOOTER_COMMUNITY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-8 items-center rounded transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Footer resources" className="space-y-3 lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">Resources</h3>
            <ul className="space-y-2 text-sm text-[var(--green-light)]">
              {FOOTER_RESOURCE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-8 items-center rounded transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              {FOOTER_UPCOMING_RESOURCES.map((item) => (
                <li key={item} className="flex min-h-8 items-center text-[var(--green-light)]/80">
                  {item}
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs leading-relaxed text-[var(--green-light)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {currentYear} EquiMeal. Smart Food Distribution and Nutrition Support Platform
            for Sri Lanka.
          </p>
          <p className="text-[var(--brand-accent)]">
            Pre-launch public preview — transactional features roll out in upcoming stages.
          </p>
        </div>
      </PageContainer>
    </footer>
  );
}
