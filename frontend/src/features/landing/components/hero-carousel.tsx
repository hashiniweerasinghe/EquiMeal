"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { type HeroSlideItem } from "@/features/landing/data/landing-content";

export const HERO_AUTOPLAY_INTERVAL_MS = 5000;

export interface HeroCarouselProps {
  slides: readonly HeroSlideItem[];
  autoAdvanceMs?: number;
  children: React.ReactNode;
}

export function HeroCarousel({
  slides,
  autoAdvanceMs = HERO_AUTOPLAY_INTERVAL_MS,
  children,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [loadedIndexes, setLoadedIndexes] = React.useState<number[]>(() => [0]);
  const [manualNavTick, setManualNavTick] = React.useState(0);
  const [isUserPaused, setIsUserPaused] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = React.useState(false);
  const [isTabHidden, setIsTabHidden] = React.useState(() =>
    typeof document !== "undefined" ? document.hidden : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
  const [liveStatus, setLiveStatus] = React.useState("");

  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const lastWheelNavRef = React.useRef(0);

  const slideCount = slides.length;
  const isPaused =
    isUserPaused || isHovered || isFocusedWithin || isTabHidden || prefersReducedMotion;

  const ensureSlideLoaded = React.useCallback((index: number) => {
    setLoadedIndexes((prev) => (prev.includes(index) ? prev : [...prev, index]));
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();

    mediaQuery.addEventListener?.("change", updatePreference);
    return () => mediaQuery.removeEventListener?.("change", updatePreference);
  }, []);

  React.useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    const handleVisibilityChange = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const goToSlide = React.useCallback(
    (nextIndex: number, announce = true) => {
      if (slideCount === 0) {
        return;
      }
      const normalized = ((nextIndex % slideCount) + slideCount) % slideCount;
      ensureSlideLoaded(normalized);
      setActiveIndex(normalized);
      setManualNavTick((tick) => tick + 1);
      if (announce) {
        const target = slides[normalized];
        if (target) {
          setLiveStatus(`Slide ${normalized + 1} of ${slideCount}: ${target.themeLabel}`);
        }
      }
    },
    [ensureSlideLoaded, slideCount, slides]
  );

  // Preload only the upcoming slide slightly ahead of transition, never all at initial load.
  React.useEffect(() => {
    if (slideCount <= 1 || isPaused) {
      return;
    }
    const nextIdx = (activeIndex + 1) % slideCount;
    const prefetchTimer = window.setTimeout(() => {
      ensureSlideLoaded(nextIdx);
    }, 1500);
    return () => window.clearTimeout(prefetchTimer);
  }, [activeIndex, ensureSlideLoaded, isPaused, slideCount]);

  // Automatic 5-second slide advancement restarting cleanly on manual selection.
  React.useEffect(() => {
    if (slideCount <= 1 || isPaused) {
      return;
    }
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % slideCount;
        setLoadedIndexes((loaded) => (loaded.includes(next) ? loaded : [...loaded, next]));
        return next;
      });
    }, autoAdvanceMs);

    return () => window.clearInterval(interval);
  }, [autoAdvanceMs, isPaused, manualNavTick, slideCount]);

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) {
      return;
    }
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      goToSlide(deltaX < 0 ? activeIndex + 1 : activeIndex - 1, true);
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLElement>) => {
    const absX = Math.abs(event.deltaX);
    const absY = Math.abs(event.deltaY);
    if (absX < 38 || absX <= absY * 1.4) {
      return;
    }
    const now = Date.now();
    if (now - lastWheelNavRef.current < 650) {
      return;
    }
    lastWheelNavRef.current = now;
    goToSlide(event.deltaX > 0 ? activeIndex + 1 : activeIndex - 1, true);
  };

  const handleControlsKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(activeIndex - 1, true);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(activeIndex + 1, true);
    }
  };

  const activeSlide = slides[activeIndex] ?? slides[0];

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="EquiMeal featured photography showcase"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocusedWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsFocusedWithin(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      onKeyDown={handleControlsKeyDown}
      className="relative overflow-hidden bg-[#0B3020] text-white"
    >
      {/* Photographic Slides Layer */}
      <div className="absolute inset-0" aria-hidden="true">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          const shouldRender = loadedIndexes.includes(index) || index === 0;
          return (
            <div
              key={slide.id}
              data-slide-active={isActive ? "true" : "false"}
              className={cn(
                "absolute inset-0 transition-opacity duration-700 ease-out",
                isActive ? "z-10 opacity-100" : "z-0 opacity-0"
              )}
            >
              {shouldRender ? (
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority={index === 0}
                  sizes="100vw"
                  className={cn(
                    "object-cover object-center",
                    isActive && !isPaused && !prefersReducedMotion && "animate-ken-burns"
                  )}
                />
              ) : null}
            </div>
          );
        })}

        {/* Atmospheric Green & Amber Gradient Overlay for guaranteed legibility */}
        <div
          className="pointer-events-none absolute inset-0 z-20"
          style={{ background: "var(--gradient-hero-overlay)" }}
        />
        <div className="pointer-events-none absolute -top-24 right-1/4 z-20 h-96 w-96 rounded-full bg-[#F59E0B]/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 bg-gradient-to-t from-[#0b2a17]/90 to-transparent" />
      </div>

      {/* Screen-reader polite status updated strictly on manual control actions */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </p>

      {/* Foreground Content + Interactive Slide Controls */}
      <div className="relative z-30">
        {children}

        {/* Bottom Carousel Bar */}
        <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
            {activeSlide ? (
              <div className="flex min-w-0 items-center gap-2.5 text-xs sm:text-sm">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/20 text-[#FDE68A] ring-1 ring-[#F59E0B]/40">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#FDE68A]">
                    <span className="mr-2 text-white/75 tabular-nums">
                      0{activeIndex + 1} / 0{slideCount}
                    </span>
                    {activeSlide.themeLabel}
                  </p>
                  <p className="hidden truncate text-xs text-white/80 sm:block">
                    {activeSlide.caption}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Slide Dots */}
              <div
                role="group"
                aria-label="Choose hero slide"
                className="flex items-center gap-1.5"
              >
                {slides.map((slide, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => goToSlide(index, true)}
                      aria-label={`Slide ${index + 1}: ${slide.themeLabel}`}
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "flex min-h-8 min-w-8 items-center justify-center rounded-full p-1 transition-all focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none"
                      )}
                    >
                      <span
                        className={cn(
                          "block h-2 rounded-full transition-all duration-300",
                          isActive ? "w-6 bg-[#F59E0B]" : "w-2 bg-white/45 hover:bg-white/75"
                        )}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Prev / Pause / Next buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToSlide(activeIndex - 1, true)}
                  aria-label="Previous hero slide"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-[#103820]/70 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextPaused = !isUserPaused;
                    setIsUserPaused(nextPaused);
                    setLiveStatus(nextPaused ? "Hero slideshow paused" : "Hero slideshow playing");
                  }}
                  aria-pressed={isUserPaused}
                  aria-label={isUserPaused ? "Play hero slideshow" : "Pause hero slideshow"}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-[#103820]/70 px-3 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none"
                >
                  {isPaused ? (
                    <Play className="h-3.5 w-3.5 text-[#FDE68A]" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5 text-[#FDE68A]" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{isPaused ? "Play" : "Pause"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => goToSlide(activeIndex + 1, true)}
                  aria-label="Next hero slide"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-[#103820]/70 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
