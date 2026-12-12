import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  HERO_AUTOPLAY_INTERVAL_MS,
  HeroCarousel,
} from "@/features/landing/components/hero-carousel";
import { HERO_CAROUSEL_SLIDES } from "@/features/landing/data/landing-content";

function mockMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: reducedMotion && query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("HeroCarousel (5-Second Cinematic Autoplay)", () => {
  beforeEach(() => {
    mockMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("uses 5000ms autoplay constant, renders slide 0 initially, and lazily loads subsequent slides", () => {
    expect(HERO_AUTOPLAY_INTERVAL_MS).toBe(5000);

    const { container } = render(
      <HeroCarousel slides={HERO_CAROUSEL_SLIDES}>
        <h1>EquiMeal Hero Content</h1>
      </HeroCarousel>
    );

    const region = screen.getByRole("region", {
      name: "EquiMeal featured photography showcase",
    });
    expect(region).toHaveAttribute("aria-roledescription", "carousel");
    expect(screen.getByRole("heading", { level: 1, name: "EquiMeal Hero Content" })).toBeVisible();

    const slideContainers = container.querySelectorAll("[data-slide-active]");
    expect(slideContainers).toHaveLength(HERO_CAROUSEL_SLIDES.length);
    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "true");
    expect(slideContainers[1]).toHaveAttribute("data-slide-active", "false");

    // Initially only slide 0 renders its <img> to defer remaining slides cleanly.
    expect(container.querySelectorAll("img")).toHaveLength(1);

    // Selecting slide 3 via its indicator dot loads and activates slide 3.
    const thirdSlide = HERO_CAROUSEL_SLIDES[2]!;
    fireEvent.click(screen.getByRole("button", { name: `Slide 3: ${thirdSlide.themeLabel}` }));

    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "false");
    expect(slideContainers[2]).toHaveAttribute("data-slide-active", "true");
    expect(container.querySelectorAll("img")).toHaveLength(2);

    const status = container.querySelector('[aria-live="polite"]');
    expect(status).toHaveTextContent(
      `Slide 3 of ${HERO_CAROUSEL_SLIDES.length}: ${thirdSlide.themeLabel}`
    );
  });

  it("advances slides automatically every 5000ms, restarts countdown on manual navigation, and cleans up timers on unmount", () => {
    vi.useFakeTimers();
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");

    const { container, unmount } = render(
      <HeroCarousel slides={HERO_CAROUSEL_SLIDES}>
        <p>Hero copy</p>
      </HeroCarousel>
    );

    const slideContainers = container.querySelectorAll("[data-slide-active]");
    const liveStatus = container.querySelector('[aria-live="polite"]');

    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "true");
    expect(liveStatus).toHaveTextContent("");

    // After 5000ms, slide advances cleanly without spamming live status.
    act(() => {
      vi.advanceTimersByTime(HERO_AUTOPLAY_INTERVAL_MS);
    });
    expect(slideContainers[1]).toHaveAttribute("data-slide-active", "true");
    expect(liveStatus).toHaveTextContent("");

    // Wait 4000ms, manually advance to slide 2 -> countdown resets cleanly to full 5000ms.
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Next hero slide" }));
    expect(slideContainers[2]).toHaveAttribute("data-slide-active", "true");

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(slideContainers[2]).toHaveAttribute("data-slide-active", "true");

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(slideContainers[3]).toHaveAttribute("data-slide-active", "true");

    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it("supports Previous/Next controls, wrap-around, Pause/Play toggle, and keyboard ArrowLeft/ArrowRight", () => {
    vi.useFakeTimers();

    const { container } = render(
      <HeroCarousel slides={HERO_CAROUSEL_SLIDES}>
        <p>Hero copy</p>
      </HeroCarousel>
    );

    const slideContainers = container.querySelectorAll("[data-slide-active]");
    const nextButton = screen.getByRole("button", { name: "Next hero slide" });
    const prevButton = screen.getByRole("button", { name: "Previous hero slide" });

    fireEvent.click(nextButton);
    expect(slideContainers[1]).toHaveAttribute("data-slide-active", "true");

    fireEvent.click(prevButton);
    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "true");

    // Wrapping backward from slide 0 goes to last slide.
    fireEvent.click(prevButton);
    expect(slideContainers[HERO_CAROUSEL_SLIDES.length - 1]).toHaveAttribute(
      "data-slide-active",
      "true"
    );

    // Keyboard ArrowRight wraps forward back to slide 0.
    const carousel = screen.getByRole("region", {
      name: "EquiMeal featured photography showcase",
    });
    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "true");

    // Pause prevents scheduled advancement.
    fireEvent.click(screen.getByRole("button", { name: "Pause hero slideshow" }));
    expect(screen.getByRole("button", { name: "Play hero slideshow" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "true");

    // Resuming restores 5000ms advancement.
    fireEvent.click(screen.getByRole("button", { name: "Play hero slideshow" }));
    act(() => {
      vi.advanceTimersByTime(HERO_AUTOPLAY_INTERVAL_MS);
    });
    expect(slideContainers[1]).toHaveAttribute("data-slide-active", "true");
  });

  it("pauses on hover, browser tab hidden, and prefers-reduced-motion while respecting explicit pause", () => {
    vi.useFakeTimers();
    let tabHidden = false;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => tabHidden,
    });

    const { container, rerender } = render(
      <HeroCarousel slides={HERO_CAROUSEL_SLIDES}>
        <p>Hero copy</p>
      </HeroCarousel>
    );

    const carousel = screen.getByRole("region", {
      name: "EquiMeal featured photography showcase",
    });
    const slideContainers = container.querySelectorAll("[data-slide-active]");

    // Hover pause & leave resume
    fireEvent.mouseEnter(carousel);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(slideContainers[0]).toHaveAttribute("data-slide-active", "true");

    fireEvent.mouseLeave(carousel);
    act(() => {
      vi.advanceTimersByTime(HERO_AUTOPLAY_INTERVAL_MS);
    });
    expect(slideContainers[1]).toHaveAttribute("data-slide-active", "true");

    // Tab hidden pause & resume
    tabHidden = true;
    fireEvent(document, new Event("visibilitychange"));
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(slideContainers[1]).toHaveAttribute("data-slide-active", "true");

    tabHidden = false;
    fireEvent(document, new Event("visibilitychange"));
    act(() => {
      vi.advanceTimersByTime(HERO_AUTOPLAY_INTERVAL_MS);
    });
    expect(slideContainers[2]).toHaveAttribute("data-slide-active", "true");

    // Explicit user pause remains paused even after tab visibility returns
    fireEvent.click(screen.getByRole("button", { name: "Pause hero slideshow" }));
    tabHidden = true;
    fireEvent(document, new Event("visibilitychange"));
    tabHidden = false;
    fireEvent(document, new Event("visibilitychange"));
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(slideContainers[2]).toHaveAttribute("data-slide-active", "true");

    // Reduced motion disables autoplay
    mockMatchMedia(true);
    rerender(
      <HeroCarousel slides={HERO_CAROUSEL_SLIDES} key="reduced">
        <p>Hero copy</p>
      </HeroCarousel>
    );

    const reducedSlideContainers = container.querySelectorAll("[data-slide-active]");
    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(reducedSlideContainers[0]).toHaveAttribute("data-slide-active", "true");
  });
});
