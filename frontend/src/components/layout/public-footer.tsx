import Link from "next/link";
import { Leaf } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--brand-primary-border)] bg-[var(--brand-primary)] text-white">
      <PageContainer className="py-10 sm:py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-green)] text-white">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-[var(--font-heading)] font-bold">EquiMeal</p>
                <p className="text-xs text-[var(--green-light)]">Equal Access. Better Nutrition.</p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[var(--green-light)]">
              Smart Food Distribution and Nutrition Support Platform connecting surplus food donors,
              beneficiaries, verified NGOs, and volunteers across Sri Lanka.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">Platform</h3>
            <ul className="space-y-2 text-sm text-[var(--green-light)]">
              <li>
                <Link href="/" className="hover:text-white hover:underline">
                  Development Status
                </Link>
              </li>
              <li className="text-white/75">Public Catalog (Planned in Phase 05)</li>
              <li className="text-white/75">Distribution Map (Planned in Stage 03)</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              Trust &amp; Safety
            </h3>
            <ul className="space-y-2 text-sm text-[var(--green-light)]">
              <li className="text-white/75">Food Safety Guidelines (Planned)</li>
              <li className="text-white/75">Privacy &amp; Data Protection (Planned)</li>
              <li className="text-white/75">Contact &amp; Support Channels (Planned)</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-6 text-xs text-[var(--green-light)]">
          <p>EquiMeal — Sri Lanka Food Distribution and Nutrition Support Platform.</p>
        </div>
      </PageContainer>
    </footer>
  );
}
