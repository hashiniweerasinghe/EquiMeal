import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Leaf, MapPin, ShieldCheck, Sparkles } from "lucide-react";

export type AuthVisualVariant = "login" | "register" | "recovery";

const AUTH_VISUAL_CONTENT: Record<
  AuthVisualVariant,
  {
    primaryImageSrc: string;
    primaryImageAlt: string;
    secondaryImageSrc: string;
    secondaryImageAlt: string;
    kicker: string;
    heading: string;
    description: string;
    captionLabel: string;
  }
> = {
  login: {
    primaryImageSrc: "/images/landing/hero-fresh-harvest.webp",
    primaryImageAlt:
      "Fresh Sri Lankan fruits, vegetables, and whole grains organized in sustainable distribution baskets",
    secondaryImageSrc: "/images/landing/nutrition-balanced-meals.webp",
    secondaryImageAlt: "Colorful Sri Lankan balanced wholesome meals prepared with fresh produce",
    kicker: "Smart Food Distribution & Nutrition Support",
    heading: "Coordinating surplus food toward equitable nutrition across Sri Lanka.",
    description:
      "Access your verified workspace to manage food donations, community requests, NGO logistics, and accountable safety records.",
    captionLabel: "Balanced Nutrition Focus",
  },
  register: {
    primaryImageSrc: "/images/landing/hero-community-sharing.webp",
    primaryImageAlt: "Sri Lankan community members preparing and sorting balanced food packages",
    secondaryImageSrc: "/images/landing/about-harvest-basket.webp",
    secondaryImageAlt:
      "Sri Lankan farmer holding a woven basket filled with fresh leafy greens, mangoes, and tomatoes",
    kicker: "Verified Community Onboarding",
    heading: "Join donors, families, NGOs, and volunteers reducing avoidable food waste.",
    description:
      "Create a verified EquiMeal account tailored to your community role across all 25 Sri Lankan districts.",
    captionLabel: "Community Food Sharing",
  },
  recovery: {
    primaryImageSrc: "/images/landing/food-safety-storage.webp",
    primaryImageAlt: "Hygienic community kitchen preparation and labeled food safety containers",
    secondaryImageSrc: "/images/landing/hero-fresh-harvest.webp",
    secondaryImageAlt: "Fresh Sri Lankan vegetables, tropical fruits, and grains on natural wood",
    kicker: "Account Security & Recovery",
    heading: "Protecting every community member with accountable verification workflows.",
    description:
      "Email verification, strong passphrases, and single-use recovery tokens safeguard trust across the distribution network.",
    captionLabel: "Accountable Safety Workflows",
  },
};

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  eyebrow?: string;
  maxWidthClass?: string;
  visualVariant?: AuthVisualVariant;
  children: React.ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  eyebrow = "EquiMeal Account Access",
  maxWidthClass = "max-w-lg",
  visualVariant = "login",
  children,
}: AuthLayoutProps) {
  const visual = AUTH_VISUAL_CONTENT[visualVariant];

  return (
    <div className="flex min-h-screen flex-col bg-[image:var(--gradient-natural-cream)] lg:flex-row">
      {/* Left Brand Editorial Panel: Sticky viewport showcase on desktop, compact bar on mobile */}
      <aside
        aria-label="EquiMeal platform overview"
        className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B3020] via-[#0F3D26] to-[#14532D] px-5 py-4 text-white lg:sticky lg:top-0 lg:h-screen lg:w-[44%] lg:max-w-xl lg:overflow-y-auto lg:px-9 lg:py-7 xl:py-9"
      >
        {/* Subtle radiant amber & fresh mint accents (never muddying natural photography) */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-[#F59E0B]/18 blur-3xl" />
          <div className="absolute bottom-12 -left-24 h-72 w-72 rounded-full bg-[#86EFAC]/12 blur-3xl" />
        </div>

        {/* Upper Area: Brand Identity, Navigation & Editorial Copy */}
        <div className="relative z-10 space-y-5 lg:space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5 rounded-xl py-1 text-white transition-opacity hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none"
            >
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#16A34A] to-[#14532D] text-white shadow-[var(--shadow-sm)] ring-1 ring-[#86EFAC]/45">
                <Leaf className="h-5 w-5" aria-hidden="true" />
                <span
                  className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#0B3020]"
                  aria-hidden="true"
                />
              </span>
              <span className="flex flex-col">
                <span className="text-lg leading-none font-[var(--font-heading)] font-bold tracking-tight">
                  EquiMeal
                </span>
                <span className="text-[10px] font-medium text-[#86EFAC] sm:text-[11px]">
                  Equal Access. Better Nutrition.
                </span>
              </span>
            </Link>

            <Link
              href="/"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none sm:px-3.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </Link>
          </div>

          <div className="hidden space-y-3 lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A]/35 bg-[#F59E0B]/15 px-3 py-1 text-xs font-semibold tracking-wider text-[#FDE68A] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>{visual.kicker}</span>
            </div>

            <h2 className="text-xl leading-snug font-[var(--font-heading)] font-bold text-white xl:text-2xl">
              {visual.heading}
            </h2>
            <p className="text-xs leading-relaxed text-[#DCFCE7]/90 xl:text-sm">
              {visual.description}
            </p>
          </div>
        </div>

        {/* Middle Area: Vibrant Layered Dual-Photo Composition (Full Natural Colors) */}
        <div className="relative z-10 my-4 hidden lg:block xl:my-6">
          <div className="relative pr-6 pb-7">
            <div className="relative overflow-hidden rounded-[1.5rem_3rem_1.5rem_2.25rem] border-2 border-white/25 bg-black/15 shadow-[var(--shadow-elevated)]">
              <Image
                src={visual.primaryImageSrc}
                alt={visual.primaryImageAlt}
                width={720}
                height={460}
                priority
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="h-44 w-full object-cover xl:h-52"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                <MapPin className="h-3.5 w-3.5 text-[#FCD34D]" aria-hidden="true" />
                <span>{visual.captionLabel}</span>
              </div>
            </div>

            {/* Overlapping Secondary Produce Inset */}
            <div className="absolute right-0 bottom-0 w-40 overflow-hidden rounded-2xl border-2 border-[#FDE68A] bg-[#0B3020] shadow-[var(--shadow-elevated)] xl:w-44">
              <Image
                src={visual.secondaryImageSrc}
                alt={visual.secondaryImageAlt}
                width={360}
                height={240}
                sizes="180px"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="flex items-center justify-between gap-1.5 bg-[#14532D] px-2.5 py-1.5 text-[10px] font-semibold">
                <span className="text-[#DCFCE7]">All 25 Districts</span>
                <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[#172B23]">
                  Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Area: Verification Trust Strip & Account Policy Notice */}
        <div className="relative z-10 hidden space-y-2.5 lg:block">
          <div className="flex flex-wrap gap-2">
            {["Email-Verified", "25 Districts", "Food Safety First"].map((item) => (
              <span
                key={item}
                className="rounded-full border border-[#86EFAC]/30 bg-white/10 px-3 py-1 text-xs font-medium text-[#ECFDF5] backdrop-blur-xs"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 text-xs leading-relaxed text-[#DCFCE7] backdrop-blur-xs">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FCD34D]" aria-hidden="true" />
              <p>
                Every public account requires email verification. NGO and Volunteer accounts also
                complete administrator verification before operational access.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Auth Form Workspace */}
      <main
        id="main-content"
        className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-10"
      >
        <div
          className="bg-dot-organic pointer-events-none absolute inset-0 opacity-50"
          aria-hidden="true"
        />
        <div className={`relative z-10 w-full ${maxWidthClass}`}>
          <div className="mb-6 space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--amber-border)] bg-[var(--amber-light)] px-3 py-1 text-xs font-semibold tracking-wider text-[var(--amber-foreground)] uppercase">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--brand-secondary)]"
                aria-hidden="true"
              />
              {eyebrow}
            </div>
            <h1 className="text-2xl font-[var(--font-heading)] font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{subtitle}</p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-elevated)] sm:p-8">
            <div
              className="absolute inset-x-0 top-0 h-1 bg-[image:var(--gradient-sustainability)]"
              aria-hidden="true"
            />
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
