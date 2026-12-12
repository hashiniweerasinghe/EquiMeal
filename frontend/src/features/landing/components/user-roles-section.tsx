import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { PUBLIC_USER_ROLES } from "@/features/landing/data/landing-content";

export function UserRolesSection() {
  return (
    <SectionContainer
      id="roles"
      aria-labelledby="roles-heading"
      spacing="lg"
      className="relative scroll-mt-20 overflow-hidden border-b border-[var(--border)]"
      style={{ background: "var(--gradient-sustainability)" }}
    >
      <PageContainer className="relative z-10">
        <ScrollReveal>
          <div className="max-w-3xl space-y-4">
            <Badge variant="amber" className="px-3.5 py-1 text-xs font-semibold tracking-wide">
              EVERYONE HAS A ROLE
            </Badge>
            <h2
              id="roles-heading"
              className="text-2xl leading-tight font-[var(--font-heading)] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl"
            >
              One Platform. A Shared Purpose.
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Bringing together individuals, food businesses, community organizations, and
              volunteers to support equitable food access across Sri Lanka.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {PUBLIC_USER_ROLES.map((item, index) => {
              const isAmber = index % 2 === 1;
              return (
                <Card
                  key={item.role}
                  id={`role-${item.role.toLowerCase()}`}
                  className="group flex h-full scroll-mt-24 flex-col overflow-hidden rounded-3xl border-[var(--border)] bg-[var(--surface)]/95 shadow-[var(--shadow-sm)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-muted)]">
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      width={1344}
                      height={756}
                      sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 25vw"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/35 to-transparent"
                    />
                    <Badge
                      variant={isAmber ? "amber" : "success"}
                      className="absolute bottom-3 left-3 shadow-xs"
                    >
                      {item.role}
                    </Badge>
                  </div>

                  <CardContent className="flex flex-1 flex-col gap-4 p-5">
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-[var(--font-heading)] font-bold text-[var(--text-primary)]">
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
                            className={
                              isAmber
                                ? "mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                                : "mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]"
                            }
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
                    <Button
                      asChild
                      variant="outline"
                      className={
                        isAmber
                          ? "min-h-11 w-full justify-between rounded-xl border-[var(--amber-border)] bg-[var(--amber-light)]/45 font-semibold text-[var(--amber-foreground)] hover:bg-[var(--amber-light)]"
                          : "min-h-11 w-full justify-between rounded-xl border-[var(--brand-primary)]/30 font-semibold text-[var(--brand-primary)] hover:bg-[var(--green-light)]"
                      }
                    >
                      <Link href={`/register?role=${item.role}`}>
                        <span>{item.ctaLabel}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>

          <p className="mt-6 text-xs leading-relaxed text-[var(--text-secondary)]">
            Illustrations shown above depict planned Sri Lankan community participation scenarios
            and do not represent active platform operations. Public registration is designed for
            Donors, Beneficiaries, NGOs, and Volunteers only.
          </p>
        </ScrollReveal>
      </PageContainer>
    </SectionContainer>
  );
}
