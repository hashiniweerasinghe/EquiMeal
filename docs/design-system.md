# EquiMeal — Official UI/UX Design System

- **Last Updated:** 2026-12-10 (Phase 05.8 — Public Landing Page Implemented & QA Audited)
- **Design Theme:** Modern Sustainable Green
- **Brand Personality:** Trustworthy, Sustainable, Professional, Compassionate, Accessible, Innovative
- **Visual Direction:** Clean modern SaaS clarity paired with warm, human-centered social impact storytelling. No generic AI gradients, no visual clutter, no inconsistent styles.

---

## 1. Mandatory Color Palette & Derived Semantic Tokens

All 18 mandatory EquiMeal tokens are defined in `frontend/src/styles/globals.css` and mapped via Tailwind CSS v4 `@theme inline`. **Do not introduce unrelated brand colors.**

```css
:root {
  /* Brand Colors */
  --brand-primary: #14532D;
  --brand-green: #16A34A;
  --brand-accent: #86EFAC;
  --brand-secondary: #F59E0B;

  /* Interactive Colors */
  --button-primary: #15803D;
  --button-hover: #166534;
  --green-light: #DCFCE7;

  /* Background Colors */
  --background: #F8FAF7;
  --surface: #FFFFFF;
  --surface-muted: #F1F5F3;
  --border: #E2E8E4;

  /* Typography */
  --text-primary: #172B23;
  --text-secondary: #475569;
  --text-muted: #64748B;

  /* Semantic Colors */
  --success: #15803D;
  --warning: #D97706;
  --error: #DC2626;
  --info: #2563EB;
}
```

### Derived Tokens (Implemented in `globals.css`)
- **Semantic Alert Surfaces & Foregrounds:** `--success-light` (`#DCFCE7`), `--success-border` (`#86EFAC`), `--success-foreground` (`#14532D`), `--warning-light` (`#FEF3C7`), `--warning-border` (`#FDE68A`), `--warning-foreground` (`#78350F`), `--error-light` (`#FEF2F2`), `--error-border` (`#FCA5A5`), `--error-foreground` (`#991B1B`), `--info-light` (`#EFF6FF`), `--info-border` (`#BFDBFE`), `--info-foreground` (`#1E40AF`).
- **Accessible Form Control Border:** `--control-border` (`#6B7D74`) provides `>= 3:1` non-text contrast against `#FFFFFF` and `#F8FAF7` (WCAG 2.2 SC 1.4.11).
- **Elevation & Radius Scale:** `--radius-sm` (`0.5rem`), `--radius-md` (`0.625rem`), `--radius-lg` (`0.75rem`), `--radius-xl` (`1rem`); `--shadow-xs`, `--shadow-sm`, `--shadow-md`.

### Color Usage & Contrast Rules (WCAG 2.2 AA)
- Pair `#FFFFFF` only with `--brand-primary` (`9.11:1`), `--button-primary` (`5.02:1`), `--button-hover` (`7.13:1`), `--error` (`4.83:1`), and `--info` (`5.17:1`).
- Never place normal white text on `--brand-green` (`3.30:1`), `--brand-secondary` (`2.15:1`), or `--warning` (`3.19:1`). Pair `--brand-accent` (`10.64:1`), `--brand-secondary` (`6.95:1`), and `--green-light` (`8.30:1`) with `#172B23` or `#14532D`.
- On `--surface-muted` (`#F1F5F3`), use `--text-secondary` (`#475569`) instead of `--text-muted` (`#64748B`, which measures `4.33:1` on `#F1F5F3`).

---

## 2. Typography & Multilingual Support

Loaded via `next/font/google` in `frontend/src/app/layout.tsx` (`display: "swap"`):

| Purpose | Font Family | Weights | CSS Variable |
| :--- | :--- | :--- | :--- |
| **Headings** | `Plus Jakarta Sans` | 600, 700, 800 | `--font-plus-jakarta` |
| **Body & UI** | `Inter` | 400, 500, 600 | `--font-inter` |
| **Sinhala** | `Noto Sans Sinhala` | 400, 500, 600, 700 | `--font-noto-sinhala` |
| **Tamil** | `Noto Sans Tamil` | 400, 500, 600, 700 | `--font-noto-tamil` |

- Body defaults to `16px` (`line-height: 1.6`); localized Sinhala/Tamil text uses `leading-[1.7]` and flexible container widths (`min-h-*`, avoiding fixed-width buttons) to prevent label clipping.
- Numeric table cells and KPIs use `tabular-nums`.

---

## 3. Component Architecture & Usage Examples

Components use `class-variance-authority`, `cn()` (`clsx` + `tailwind-merge`), React 19, and unified `radix-ui` primitives. Server Components are the default; `"use client"` is scoped strictly to interactive leaves.

### Implemented Component Inventory
- **Actions (`src/components/ui/`):** `Button` (`default`, `outline`, `secondary`, `ghost`, `destructive`, `link`, `isLoading`, `asChild`), `IconButton` (requires `aria-label`).
- **Form Controls (`src/components/ui/`):** `Label`, `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `FormField` (links `htmlFor`, `aria-describedby`, `aria-invalid`, and `role="alert"` error text).
- **Data & Surfaces (`src/components/ui/`):** `Card` (+ `CardFooter`), `Badge`, `Avatar`, `Table` (responsive scroll wrapper), `Pagination`.
- **Overlays & Navigation (`src/components/ui/`, `src/components/layout/`):** `Dialog`, `ConfirmDialog`, `DropdownMenu`, `Tooltip`, `Tabs`, `Breadcrumbs`.
- **Feedback (`src/components/feedback/`):** `Alert`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState`, `Toaster` (`sonner`).
- **Global Layout Shells (`src/components/layout/`, `src/config/navigation.ts`):** `PageContainer`, `SectionContainer`, `PublicHeader`, `MobileNav`, `PublicFooter`, `DashboardShell`, `DashboardSidebar` (typed preview navigation for `DONOR`, `BENEFICIARY`, `NGO`, `VOLUNTEER`, `ADMIN`).

### Example Usage (`FormField` + `Button`)
```tsx
<FormField label="Donation Title" required error={errors.title?.message}>
  <Input placeholder="Enter food item title" />
</FormField>

<Button isLoading={isSubmitting} loadingText="Saving...">
  Publish Donation
</Button>
```

---

## 4. Responsive & Accessibility Conventions

- **Breakpoints:** Mobile-first across `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), `xl` (`1280px`), and `2xl` (`1536px`).
- **Accessibility:**
  - Skip-to-content link (`.skip-link` in `globals.css`) targeting `<main id="main-content">` (no nested `<main>` landmarks).
  - Global `:focus-visible` `2px` `--brand-green` outline with `2px` offset.
  - `@media (prefers-reduced-motion: reduce)` disables animations/transitions.
  - Radix UI primitives enforce modal focus trapping, focus restoration, Escape-to-close, and arrow-key navigation.
  - *Note:* Automated tests and contrast calculations support accessibility readiness, but full WCAG 2.2 AA compliance still requires manual screen-reader and keyboard testing across future feature pages.

---

## 5. Installed Design System & Testing Dependencies

- **Runtime:** `radix-ui` (`1.8.4`), `sonner` (`2.0.8`), `lucide-react` (`^0.511.0`), `class-variance-authority` (`^0.7.1`), `clsx` (`^2.1.1`), `tailwind-merge` (`^3.2.0`).
- **Testing (`devDependencies`):** `vitest` (`4.1.12`), `@vitejs/plugin-react` (`6.3.1`), `@testing-library/react` (`16.3.3`), `@testing-library/jest-dom` (`7.0.1`), `@testing-library/user-event` (`14.6.14`), `jsdom` (`31.0.1`).

---

## 6. Development Showcase & Verification Results

- **Development Routes:** `http://localhost:3000/design-system` and `http://localhost:3000/dev-status` are protected via dynamic Server Component `process.env.NODE_ENV !== "development"` `notFound()` guards plus `robots: { index: false, follow: false }` metadata (verified returning `HTTP 200` in dev and `HTTP 404` under `next start` production mode).
- **Automated Checks:** `npm.cmd run format:check`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test` (`5` test files, `29/29` tests passing), `npm.cmd run build` (`next build --webpack`), and isolated headless Chromium CDP responsive/interaction verification across `320px`–`1920px` (`0px` overflow) all passed.
- **Deferred Scope & Limitations:** Auth/role dashboards (Stage 02+), transactional flows, and full Sinhala/Tamil switching (Stage 04) remain deferred. Automated browser and keyboard checks succeeded in isolated headless Chromium, while manual Windows Narrator/NVDA screen-reader audio review and `200%` manual browser zoom confirmation remain open before full accessibility sign-off.
