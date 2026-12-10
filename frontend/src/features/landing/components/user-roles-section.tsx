import Image from "next/image";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { StagePreviewTriggerButton } from "@/features/landing/components/stage-preview-dialog";
import { PUBLIC_USER_ROLES } from "@/features/landing/data/landing-content";

export function UserRolesSection() {
  return (
    <SectionContainer
      id="roles"
      aria-labelledby="roles-heading"
      spacing="lg"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--surface-muted)]"
    >
      <PageContainer>
        <div className="max-w-3xl space-y-4">
          <Badge variant="accent" className="px-3 py-1 text-xs font-semibold tracking-wide">
            EVERYONE HAS A ROLE
          </Badge>
          <h2
            id="roles-heading"
            className="text-2xl leading-tight font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            One Platform. A Shared Purpose.
          </h2>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Bringing together individuals, food businesses, community organizations, and volunteers
            to support equitable food access across Sri Lanka.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PUBLIC_USER_ROLES.map((item) => (
            <Card
              key={item.role}
              id={`role-${item.role.toLowerCase()}`}
              className="flex h-full scroll-mt-24 flex-col overflow-hidden border-[var(--border)] bg-[var(--surface)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-muted)]">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  width={1344}
                  height={756}
                  sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 25vw"
                  className="h-full w-full object-cover"
                />
              </div>

              <CardContent className="flex flex-1 flex-col gap-4 p-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="neutral">{item.role}</Badge>
                  </div>
                  <h3 className="text-lg font-[var(--font-heading)] font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.intendedUsers}
                  </p>
                </div>

                <ul className="space-y-2 text-sm text-[var(--text-primary)]">
                  {item.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <p className="flex items-start gap-1.5 font-medium text-[var(--text-primary)]">
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-green)]"
                      aria-hidden="true"
                    />
                    <span>{item.verificationPolicy}</span>
                  </p>
                  {item.privacyNote ? <p>{item.privacyNote}</p> : null}
                </div>
              </CardContent>

              <CardFooter className="p-5 pt-0">
                <StagePreviewTriggerButton
                  action={item.ctaAction}
                  variant="outline"
                  className="min-h-11 w-full justify-between border-[var(--brand-primary)]/35 text-[var(--brand-primary)] hover:bg-[var(--green-light)]"
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </StagePreviewTriggerButton>
              </CardFooter>
            </Card>
          ))}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-[var(--text-secondary)]">
          Illustrations shown above depict planned Sri Lankan community participation scenarios and
          do not represent active platform operations. Public registration is designed for Donors,
          Beneficiaries, NGOs, and Volunteers only.
        </p>
      </PageContainer>
    </SectionContainer>
  );
}
