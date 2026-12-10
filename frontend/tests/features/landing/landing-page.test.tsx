import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { metadata as designSystemMetadata } from "@/app/design-system/page";
import { metadata as devStatusMetadata } from "@/app/dev-status/page";
import { metadata as homeMetadata } from "@/app/page";
import { PublicHeader } from "@/components/layout/public-header";
import { LandingPage } from "@/features/landing/components/landing-page";

describe("LandingPage (Phase 05.2 Navigation and Hero)", () => {
  it("renders accessible landmarks, single H1, hero copy, and local hero image", () => {
    render(<LandingPage />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Good Food. Equal Access. Healthier Communities.");

    expect(
      screen.getByText(/EquiMeal is designed to connect surplus food with communities in need/i)
    ).toBeInTheDocument();

    const heroImg = screen.getByRole("img", {
      name: /Two volunteers in a sunlit Sri Lankan kitchen/i,
    });
    expect(heroImg).toBeInTheDocument();
    expect(heroImg.getAttribute("src")).toContain("hero-community-sharing.webp");
  });

  it("renders all five primary navigation anchor links and updated footer section links", () => {
    render(<LandingPage />);

    const primaryNav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(within(primaryNav).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/#home"
    );
    expect(within(primaryNav).getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/#about"
    );
    expect(within(primaryNav).getByRole("link", { name: "How It Works" })).toHaveAttribute(
      "href",
      "/#how-it-works"
    );
    expect(within(primaryNav).getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "/#features"
    );
    expect(within(primaryNav).getByRole("link", { name: "Nutrition" })).toHaveAttribute(
      "href",
      "/#nutrition"
    );

    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "Food Donors" })).toHaveAttribute(
      "href",
      "/#role-donor"
    );
    expect(within(footer).getByRole("link", { name: "Food Safety" })).toHaveAttribute(
      "href",
      "/#food-safety"
    );
    expect(within(footer).getByRole("link", { name: "Nutrition Awareness" })).toHaveAttribute(
      "href",
      "/#nutrition"
    );
    expect(within(footer).getByRole("link", { name: "Get Started" })).toHaveAttribute(
      "href",
      "/#get-started"
    );
  });

  it("renders AboutSection with three mission pillars and HowItWorksSection with five ordered steps", () => {
    render(<LandingPage />);

    const aboutSection = document.getElementById("about");
    expect(aboutSection).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Bridging the Gap Between Food Surplus and Food Need",
      })
    ).toBeInTheDocument();

    for (const pillar of ["Reduce Food Waste", "Equitable Food Access", "Better Nutrition"]) {
      expect(screen.getByRole("heading", { level: 3, name: pillar })).toBeInTheDocument();
    }

    const howItWorksSection = document.getElementById("how-it-works");
    expect(howItWorksSection).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "How EquiMeal Works" })
    ).toBeInTheDocument();

    const stepList = screen.getByRole("list", {
      name: "Intended five-step food redistribution workflow",
    });
    const listItems = within(stepList).getAllByRole("listitem");
    expect(listItems).toHaveLength(5);

    const expectedSteps = [
      ["01", "List Surplus Food"],
      ["02", "Submit Food Requests"],
      ["03", "Smart Food Matching"],
      ["04", "Coordinate Delivery"],
      ["05", "Support Communities"],
    ] as const;

    expectedSteps.forEach(([num, title], idx) => {
      const item = listItems[idx];
      expect(item).toBeDefined();
      expect(within(item!).getByText(num)).toBeInTheDocument();
      expect(within(item!).getByRole("heading", { level: 3, name: title })).toBeInTheDocument();
    });

    expect(screen.getByText(/Intended Platform Workflow:/i)).toBeInTheDocument();
    expect(
      screen.getByText(/verified via email and mandatory administrator approval/i)
    ).toBeInTheDocument();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("opens and closes Donate Food and Find Food preview dialogs with Escape and focus restoration", async () => {
    const user = userEvent.setup();
    render(<LandingPage />);

    const donateButton = screen.getByRole("button", { name: "Donate Food" });
    await user.click(donateButton);

    const donateDialog = screen.getByRole("dialog");
    expect(donateDialog).toBeInTheDocument();
    expect(
      within(donateDialog).getByRole("heading", { name: "Food Donation Workflow Preview" })
    ).toBeInTheDocument();
    expect(within(donateDialog).queryByLabelText(/password|email/i)).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(donateButton).toHaveFocus();

    const findButton = screen.getByRole("button", { name: "Find Food" });
    await user.click(findButton);
    const findDialog = screen.getByRole("dialog");
    expect(
      within(findDialog).getByRole("heading", { name: "Find Food & Request Support Preview" })
    ).toBeInTheDocument();

    await user.click(within(findDialog).getByRole("button", { name: "Got It" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(findButton).toHaveFocus();
  });

  it("opens Login and Get Started preview dialogs from PublicHeader without fake auth forms", async () => {
    const user = userEvent.setup();
    render(<PublicHeader />);

    const loginButton = screen.getByRole("button", { name: "Login" });
    await user.click(loginButton);

    const loginDialog = screen.getByRole("dialog");
    expect(
      within(loginDialog).getByRole("heading", { name: "Sign In Coming Soon" })
    ).toBeInTheDocument();
    expect(within(loginDialog).queryByLabelText(/password/i)).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(loginButton).toHaveFocus();

    const getStartedButton = screen.getByRole("button", { name: "Get Started" });
    await user.click(getStartedButton);

    const onboardingDialog = screen.getByRole("dialog");
    expect(
      within(onboardingDialog).getByRole("heading", { name: "Get Started with EquiMeal" })
    ).toBeInTheDocument();
    expect(
      within(onboardingDialog).getByText(/Administrator accounts are provisioned internally/i)
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(getStartedButton).toHaveFocus();
  });

  it("closes MobileNav when selecting enabled section links and restores focus on Escape", async () => {
    const user = userEvent.setup();
    render(<PublicHeader />);

    const menuButton = screen.getByRole("button", { name: "Open navigation menu" });
    await user.click(menuButton);

    const mobileDialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    expect(within(mobileDialog).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/#home"
    );
    expect(within(mobileDialog).getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/#about"
    );
    const mobileHowItWorks = within(mobileDialog).getByRole("link", { name: "How It Works" });
    expect(mobileHowItWorks).toHaveAttribute("href", "/#how-it-works");
    await user.click(mobileHowItWorks);

    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();

    await user.click(menuButton);
    expect(screen.getByRole("dialog", { name: "Mobile navigation" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(menuButton).toHaveFocus();
    });
  });

  it("renders FeaturesSection with all 10 planned features and keyboard-navigable category Tabs", async () => {
    const user = userEvent.setup();
    render(<LandingPage />);

    const featuresSection = document.getElementById("features");
    expect(featuresSection).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Smarter Food Distribution. Stronger Communities.",
      })
    ).toBeInTheDocument();

    const section = within(featuresSection!);
    const expectedFeatures = [
      "Smart Food Matching",
      "Location-Based Food Discovery",
      "Food Donation Management",
      "Food Request Management",
      "Delivery Tracking",
      "Volunteer Coordination",
      "Food Safety and Quality Awareness",
      "Notifications",
      "Nutrition Support",
      "AI-Powered Assistance",
    ];

    for (const title of expectedFeatures) {
      expect(section.getByRole("heading", { level: 3, name: title })).toBeInTheDocument();
    }
    expect(section.getByText("Future Capability • Stage 04")).toBeInTheDocument();
    expect(section.getByText(/Planned Platform Roadmap:/i)).toBeInTheDocument();

    const allTab = section.getByRole("tab", { name: "All Features" });
    const coreTab = section.getByRole("tab", { name: "Core Distribution" });
    const nutritionTab = section.getByRole("tab", { name: "Nutrition and Intelligent Support" });

    allTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(coreTab).toHaveFocus();
    expect(coreTab).toHaveAttribute("aria-selected", "true");
    expect(
      section.queryByRole("heading", { level: 3, name: "AI-Powered Assistance" })
    ).not.toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(nutritionTab).toHaveFocus();
    expect(nutritionTab).toHaveAttribute("aria-selected", "true");
    expect(
      section.getByRole("heading", { level: 3, name: "Nutrition Support" })
    ).toBeInTheDocument();
    expect(
      section.getByRole("heading", { level: 3, name: "AI-Powered Assistance" })
    ).toBeInTheDocument();
    expect(
      section.queryByRole("heading", { level: 3, name: "Smart Food Matching" })
    ).not.toBeInTheDocument();
  });

  it("renders UserRolesSection with 4 public roles, policy requirements, no ADMIN option, and working role CTA dialogs", async () => {
    const user = userEvent.setup();
    render(<LandingPage />);

    const rolesSection = document.getElementById("roles");
    expect(rolesSection).toBeInTheDocument();
    const section = within(rolesSection!);

    expect(
      section.getByRole("heading", { level: 2, name: "One Platform. A Shared Purpose." })
    ).toBeInTheDocument();

    for (const roleTitle of [
      "Food Donors",
      "Beneficiaries",
      "NGOs and Community Organizations",
      "Volunteers",
    ]) {
      expect(section.getByRole("heading", { level: 3, name: roleTitle })).toBeInTheDocument();
    }

    expect(section.queryByText("ADMIN")).not.toBeInTheDocument();
    expect(section.queryByRole("heading", { name: /Administrator/i })).not.toBeInTheDocument();

    expect(
      section.getByText(/Email verification and mandatory administrator approval required/i)
    ).toBeInTheDocument();
    expect(
      section.getByText(
        /mandatory administrator approval required before delivery assignments or recipient PII access/i
      )
    ).toBeInTheDocument();

    const roleCtas = [
      ["Become a Donor", "Become a Food Donor (Planned in Stage 02)"],
      ["Find Food Support", "Find Food Support (Planned in Stage 02)"],
      ["Partner With Us", "Partner as an NGO (Planned in Stage 02)"],
      ["Become a Volunteer", "Become a Volunteer (Planned in Stage 02–03)"],
    ] as const;

    for (const [buttonName, dialogHeading] of roleCtas) {
      const btn = section.getByRole("button", { name: buttonName });
      await user.click(btn);

      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: dialogHeading })).toBeInTheDocument();
      expect(within(dialog).queryByLabelText(/password|email/i)).not.toBeInTheDocument();

      await user.keyboard("{Escape}");
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(btn).toHaveFocus();
    }
  });

  it("renders FoodSafetySection with all five principles, allergen transparency, safeguards disclaimer, and local image", () => {
    render(<LandingPage />);

    const safetySection = document.getElementById("food-safety");
    expect(safetySection).toBeInTheDocument();
    const section = within(safetySection!);

    expect(
      section.getByRole("heading", { level: 2, name: "Food Safety Comes First." })
    ).toBeInTheDocument();

    for (const principle of [
      "Expiry Awareness",
      "Proper Food Storage",
      "Responsible Food Handling",
      "Allergen Awareness",
      "Quality and Incident Reporting",
    ]) {
      expect(section.getByRole("heading", { level: 3, name: principle })).toBeInTheDocument();
    }

    for (const storage of ["Ambient", "Refrigerated", "Frozen"]) {
      expect(section.getByText(storage)).toBeInTheDocument();
    }

    expect(
      section.getByText(
        /Missing or undeclared allergen information must always be treated as unknown/i
      )
    ).toBeInTheDocument();
    expect(
      section.getByText(/does not guarantee food safety, regulatory certification/i)
    ).toBeInTheDocument();

    const safetyImg = section.getByRole("img", {
      name: /Illustrative Sri Lankan community kitchen countertop showing sealed food-grade containers/i,
    });
    expect(safetyImg.getAttribute("src")).toContain("food-safety-storage.webp");
  });

  it("renders NutritionSection with four awareness pillars, future capabilities transparency, educational disclaimer, and local image", () => {
    render(<LandingPage />);

    const nutritionSection = document.getElementById("nutrition");
    expect(nutritionSection).toBeInTheDocument();
    const section = within(nutritionSection!);

    expect(
      section.getByRole("heading", { level: 2, name: "More Than Food. Better Nutrition." })
    ).toBeInTheDocument();

    for (const pillar of [
      "Energy and Staple Foods",
      "Protein Sources",
      "Fruits and Vegetables",
      "Dietary Diversity",
      "Future Nutrition Support",
    ]) {
      expect(section.getByRole("heading", { level: 3, name: pillar })).toBeInTheDocument();
    }

    expect(section.getByText("Planned • Stage 04")).toBeInTheDocument();
    for (const capability of [
      "Food nutrition information",
      "Estimated nutritional values",
      "Dietary diversity awareness",
      "Nutritional gap indicators",
      "Nutrition-aware food distribution support",
      "Future AI-assisted general nutrition guidance",
    ]) {
      expect(section.getByText(capability)).toBeInTheDocument();
    }

    expect(
      section.getByText(/never a substitute for professional medical or dietary advice/i)
    ).toBeInTheDocument();

    const nutritionImg = section.getByRole("img", {
      name: /Illustrative balanced Sri Lankan home meal with steamed red rice/i,
    });
    expect(nutritionImg.getAttribute("src")).toContain("nutrition-balanced-meals.webp");

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders CTASection with mission indicators, Explore How It Works anchor, and Get Started preview dialog", async () => {
    const user = userEvent.setup();
    render(<LandingPage />);

    const ctaSection = document.getElementById("get-started");
    expect(ctaSection).toBeInTheDocument();
    const section = within(ctaSection!);

    expect(
      section.getByRole("heading", {
        level: 2,
        name: "Together, We Can Build a Future Where Good Food Reaches Everyone.",
      })
    ).toBeInTheDocument();

    for (const indicator of [
      "Reduce Food Waste",
      "Share Food Responsibly",
      "Support Better Nutrition",
    ]) {
      expect(section.getByText(indicator)).toBeInTheDocument();
    }

    const exploreLink = section.getByRole("link", { name: "Explore How It Works" });
    expect(exploreLink).toHaveAttribute("href", "/#how-it-works");

    const getStartedButton = section.getByRole("button", { name: "Get Started" });
    await user.click(getStartedButton);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Get Started with EquiMeal" })
    ).toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/password|email/i)).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(getStartedButton).toHaveFocus();
  });

  it("renders redesigned PublicFooter, valid internal anchors, unique section IDs, and single landmark layout", () => {
    render(<LandingPage />);

    const requiredIds = [
      "home",
      "about",
      "how-it-works",
      "features",
      "roles",
      "food-safety",
      "nutrition",
      "get-started",
    ];
    for (const id of requiredIds) {
      expect(document.querySelectorAll(`#${id}`)).toHaveLength(1);
    }

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    const mains = screen.getAllByRole("main");
    expect(mains).toHaveLength(1);
    expect(mains[0]).toHaveAttribute("id", "main-content");
    const footers = screen.getAllByRole("contentinfo");
    expect(footers).toHaveLength(1);
    expect(mains[0]?.contains(footers[0] ?? null)).toBe(false);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const footer = within(footers[0]!);
    expect(
      footer.getByRole("link", { name: /EquiMeal.*Equal Access\. Better Nutrition\./i })
    ).toHaveAttribute("href", "/#home");
    expect(
      footer.getByText(/support responsible food redistribution, equitable food access/i)
    ).toBeInTheDocument();

    const expectedFooterLinks = [
      ["Footer quick links", "Home", "/#home"],
      ["Footer quick links", "About EquiMeal", "/#about"],
      ["Footer quick links", "How It Works", "/#how-it-works"],
      ["Footer quick links", "Platform Features", "/#features"],
      ["Footer community roles", "Food Donors", "/#role-donor"],
      ["Footer community roles", "Beneficiaries", "/#role-beneficiary"],
      ["Footer community roles", "NGOs and Community Organizations", "/#role-ngo"],
      ["Footer community roles", "Volunteers", "/#role-volunteer"],
      ["Footer resources", "Food Safety", "/#food-safety"],
      ["Footer resources", "Nutrition Awareness", "/#nutrition"],
      ["Footer resources", "Get Started", "/#get-started"],
    ] as const;

    for (const [navLabel, linkLabel, href] of expectedFooterLinks) {
      const nav = footer.getByRole("navigation", { name: navLabel });
      expect(within(nav).getByRole("link", { name: linkLabel })).toHaveAttribute("href", href);
    }

    expect(footer.queryByText(/ADMIN|Administrator/i)).not.toBeInTheDocument();
    expect(
      footer.getByText(/Pre-launch public preview — transactional features roll out/i)
    ).toBeInTheDocument();
    expect(footer.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();

    const allLinks = screen.getAllByRole("link");
    for (const link of allLinks) {
      const href = link.getAttribute("href");
      expect(href).toBeTruthy();
      expect(href).not.toBe("#");
      if (href && href.startsWith("/#")) {
        const targetId = href.slice(2);
        expect(document.getElementById(targetId)).toBeInTheDocument();
      }
    }
  });

  it("provides clean accessible brand naming on PublicHeader and traps Tab focus inside MobileNav", async () => {
    const user = userEvent.setup();
    render(<PublicHeader />);

    const banner = screen.getByRole("banner");
    const brandLink = within(banner).getByRole("link", {
      name: "EquiMeal — Equal Access. Better Nutrition.",
    });
    expect(brandLink).toHaveAttribute("href", "/#home");

    const menuButton = screen.getByRole("button", { name: "Open navigation menu" });
    await user.click(menuButton);

    const mobileDialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    const closeBtn = within(mobileDialog).getByRole("button", { name: "Close navigation menu" });
    const getStartedBtn = within(mobileDialog).getByRole("button", { name: "Get Started" });

    expect(closeBtn).toHaveFocus();

    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(getStartedBtn).toHaveFocus();

    await user.keyboard("{Tab}");
    expect(closeBtn).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();
    });
    expect(menuButton).toHaveFocus();
  });

  it("configures pre-launch SEO, Open Graph, Twitter, and diagnostic route noindex metadata safely", () => {
    expect(homeMetadata.title).toBe("EquiMeal | Equal Access. Better Nutrition.");
    expect(String(homeMetadata.description)).toMatch(/Sri Lanka/i);
    expect(homeMetadata.robots).toEqual({ index: false, follow: false });

    expect(homeMetadata.openGraph?.title).toBe("EquiMeal | Equal Access. Better Nutrition.");
    expect(homeMetadata.openGraph?.locale).toBe("en_LK");
    expect(homeMetadata.twitter).toMatchObject({
      title: "EquiMeal | Equal Access. Better Nutrition.",
    });

    expect(JSON.stringify(homeMetadata)).not.toMatch(/localhost|127\.0\.0\.1/i);
    expect(devStatusMetadata.robots).toEqual({ index: false, follow: false });
    expect(designSystemMetadata.robots).toEqual({ index: false, follow: false });
  });
});
