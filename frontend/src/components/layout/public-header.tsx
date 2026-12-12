"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Globe,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageContainer } from "@/components/layout/page-container";
import { useOptionalAuth, type AuthContextValue } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import {
  LANGUAGE_OPTIONS,
  PUBLIC_NAV_ITEMS,
  ROLE_DISPLAY_NAMES,
  type NavItemConfig,
} from "@/config/navigation";
import { getRoleDashboardPath } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import type { CurrentUser } from "@/types/auth";

export interface PublicHeaderProps {
  items?: NavItemConfig[];
  showPreviewAuthPlaceholder?: boolean;
  transparentOverHero?: boolean;
}

function AuthenticatedDesktopControls({
  user,
  busy,
  onSignOut,
}: {
  user: CurrentUser;
  busy: boolean;
  onSignOut: (allDevices: boolean) => void;
}) {
  return (
    <div className="hidden items-center gap-2 md:flex">
      <Button
        asChild
        size="sm"
        className="min-h-10 bg-gradient-to-r from-[#86EFAC] to-[#DCFCE7] px-4 text-sm font-semibold text-[#14532D] shadow-xs hover:brightness-95 focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)]"
      >
        <Link href={getRoleDashboardPath(user.role)}>
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          Dashboard
        </Link>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10 border border-white/35 bg-white/10 px-3 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)]"
          >
            <span className="max-w-28 truncate">{user.firstName}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            {user.fullName} ({ROLE_DISPLAY_NAMES[user.role]})
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={getRoleDashboardPath(user.role)}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              My Workspace
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={busy} onSelect={() => onSignOut(false)}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </DropdownMenuItem>
          <DropdownMenuItem disabled={busy} onSelect={() => onSignOut(true)}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Sign Out All Devices
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function AuthenticatedHeaderBinding({
  auth,
  renderDesktop,
  renderMobile,
}: {
  auth: AuthContextValue;
  renderDesktop: (busy: boolean, onSignOut: (allDevices: boolean) => void) => React.ReactNode;
  renderMobile: (busy: boolean, onSignOut: (allDevices: boolean) => void) => React.ReactNode;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const handleSignOut = React.useCallback(
    async (allDevices: boolean) => {
      setBusy(true);
      try {
        const result = allDevices ? await auth.logoutAll() : await auth.logout();
        if (!result.serverRevoked) {
          toast.warning(
            "Signed out in this browser, but server revocation could not be confirmed due to a network error."
          );
        } else {
          toast.success(
            allDevices ? "Signed out across all active sessions." : "Signed out safely."
          );
        }
        router.push("/login?reason=logged_out");
      } finally {
        setBusy(false);
      }
    },
    [auth, router]
  );

  return (
    <>
      {renderDesktop(busy, (allDevices) => void handleSignOut(allDevices))}
      {renderMobile(busy, (allDevices) => void handleSignOut(allDevices))}
    </>
  );
}

export function PublicHeader({
  items = PUBLIC_NAV_ITEMS,
  showPreviewAuthPlaceholder = true,
  transparentOverHero = false,
}: PublicHeaderProps) {
  const auth = useOptionalAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [activeNavId, setActiveNavId] = React.useState<string>("home");
  const mobileMenuId = React.useId();
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);

  const activeUser = auth?.isAuthenticated ? auth.user : null;

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 48);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleCloseMobile = React.useCallback((restoreFocus = false) => {
    setMobileOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  }, []);

  return (
    <header
      className={cn(
        "z-40 text-white transition-[background-color,box-shadow,border-color] duration-300",
        transparentOverHero ? "fixed inset-x-0 top-0" : "sticky top-0",
        transparentOverHero && !isScrolled
          ? "border-b border-transparent bg-gradient-to-b from-[#0B3020]/90 via-[#0F3D26]/65 to-transparent backdrop-blur-[6px]"
          : "border-b border-white/10 bg-gradient-to-r from-[#0B3020] via-[#0F3D26] to-[#14532D] shadow-[0_10px_30px_rgba(11,48,32,0.28)] backdrop-blur-lg"
      )}
    >
      <PageContainer>
        <div className="flex min-h-16 items-center justify-between gap-3 py-2.5">
          <Link
            href="/#home"
            aria-label="EquiMeal — Equal Access. Better Nutrition."
            onClick={() => setActiveNavId("home")}
            className="group flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)] sm:gap-3"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#16A34A] to-[#14532D] text-white shadow-sm ring-1 ring-[#86EFAC]/45 transition-transform duration-200 group-hover:scale-105">
              <Leaf className="h-5 w-5" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#14532D]"
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base leading-tight font-[var(--font-heading)] font-bold tracking-tight sm:text-lg">
                EquiMeal
              </span>
              <span className="block text-[10px] font-medium text-[#DCFCE7] sm:text-xs">
                Equal Access. Better Nutrition.
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
            {items.map((item) => {
              const isActive = activeNavId === item.id;
              return item.status === "active" && item.href ? (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveNavId(item.id)}
                  className={cn(
                    "relative inline-flex min-h-10 items-center rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]",
                    isActive
                      ? "bg-white/12 text-[#FDE68A]"
                      : "text-white/95 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3.5 bottom-1 h-0.5 rounded-full bg-[#F59E0B]"
                    />
                  ) : null}
                </Link>
              ) : (
                <span
                  key={item.id}
                  aria-disabled="true"
                  title="Upcoming section"
                  className="inline-flex min-h-10 cursor-default items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium whitespace-nowrap text-white/75"
                >
                  <span>{item.label}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                    Soon
                  </span>
                </span>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Language preview selector"
                  className="min-h-10 rounded-xl border border-white/25 bg-white/8 px-2.5 text-white hover:bg-white/15 hover:text-white focus-visible:ring-[#FDE68A] focus-visible:ring-offset-[var(--brand-primary)]"
                >
                  <Globe className="h-4 w-4 text-[#86EFAC]" aria-hidden="true" />
                  <span className="text-xs font-semibold">EN</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>Platform Language</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {LANGUAGE_OPTIONS.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    disabled={lang.status !== "active"}
                    className="justify-between"
                  >
                    <span className="flex items-center gap-2">
                      {lang.status === "active" ? (
                        <Check
                          className="h-3.5 w-3.5 text-[var(--brand-green)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="inline-block w-3.5" aria-hidden="true" />
                      )}
                      {lang.label}
                    </span>
                    {lang.status === "active" ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="neutral">{lang.stageLabel ?? "Soon"}</Badge>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {showPreviewAuthPlaceholder && (!auth || !activeUser) ? (
              <div className="hidden items-center gap-2 md:flex">
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="min-h-10 rounded-xl border border-white/35 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/20 hover:text-white focus-visible:ring-[#FDE68A] focus-visible:ring-offset-[var(--brand-primary)]"
                >
                  <Link href="/login">Login</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="min-h-10 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] px-4 text-sm font-semibold text-[#172B23] shadow-sm transition-all hover:brightness-105 focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)]"
                >
                  <Link href="/register">Get Started</Link>
                </Button>
              </div>
            ) : null}

            {showPreviewAuthPlaceholder && auth && activeUser ? (
              <AuthenticatedHeaderBinding
                auth={auth}
                renderDesktop={(busy, onSignOut) => (
                  <AuthenticatedDesktopControls
                    user={activeUser}
                    busy={busy}
                    onSignOut={onSignOut}
                  />
                )}
                renderMobile={(busy, onSignOut) => (
                  <MobileNav
                    open={mobileOpen}
                    onClose={handleCloseMobile}
                    items={items}
                    panelId={mobileMenuId}
                    showAuthActions={showPreviewAuthPlaceholder}
                    user={activeUser}
                    onSignOut={onSignOut}
                    isSigningOut={busy}
                  />
                )}
              />
            ) : (
              <MobileNav
                open={mobileOpen}
                onClose={handleCloseMobile}
                items={items}
                panelId={mobileMenuId}
                showAuthActions={showPreviewAuthPlaceholder}
              />
            )}

            <IconButton
              ref={menuButtonRef}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
              variant="ghost"
              className="min-h-11 min-w-11 rounded-xl text-white hover:bg-white/15 hover:text-white focus-visible:ring-[#FDE68A] focus-visible:ring-offset-[var(--brand-primary)] xl:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      </PageContainer>
    </header>
  );
}
