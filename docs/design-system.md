# EquiMeal — Official UI/UX Design System

**Design Theme:** Modern Sustainable Green  
**Brand Personality:** Trustworthy, Sustainable, Professional, Compassionate, Accessible, Innovative  
**Visual Direction:** Clean modern SaaS clarity paired with warm, human-centered social impact storytelling. No generic AI gradients, no visual clutter, no inconsistent styles.

---

## 1. Mandatory Color Palette (Exact Design Tokens)

These exact CSS custom properties must be used across `frontend/src/styles/globals.css` and mapped cleanly into Tailwind CSS theme tokens. **Do not introduce unrelated brand colors.**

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

### Color Usage & Contrast Rules (WCAG 2.2 AA)
| Token | Hex | Intended Usage | Accessibility Note |
| :--- | :--- | :--- | :--- |
| `--brand-primary` | `#14532D` | Primary navigation bar, dashboard sidebar, footer, primary brand headers | Use `#FFFFFF` or `#F8FAF7` text on `#14532D` (high contrast > 9:1). |
| `--brand-green` | `#16A34A` | Icons, active nav indicators, chart primary series, subtle brand graphics | Do not use light text on `#16A34A` for small body text; pair with dark text or use `#15803D` for white-text buttons. |
| `--brand-accent` | `#86EFAC` | Soft highlights, badges, decorative accents | **Always** pair with dark text (`#172B23` or `#14532D`). |
| `--brand-secondary` | `#F59E0B` | Urgency indicators (`HIGH` / `CRITICAL`), secondary highlights | **Always** pair with dark text (`#172B23`) for readable contrast. |
| `--button-primary` | `#15803D` | Primary action buttons (`Submit`, `Donate Food`, `Accept Match`) | Pair with `#FFFFFF` text (~5.0:1 contrast). Hover uses `--button-hover` (`#166534`). |
| `--green-light` | `#DCFCE7` | Success/verified pill backgrounds, active subtle row tints | Pair with `#14532D` or `#172B23` text. |
| `--background` | `#F8FAF7` | Page canvas (Organic White) | Pair with `--text-primary` (`#172B23`). |
| `--surface` | `#FFFFFF` | Cards, modals, tables, form containers | Use `--border` (`#E2E8E4`) `1px solid` borders for crisp separation. |
| `--surface-muted` | `#F1F5F3` | Table headers, secondary panels, skeleton bases, input disabled backgrounds | Keep subtle hierarchy against `#FFFFFF`. |

---

## 2. Typography

Load via `next/font/google` (with `display: 'swap'` and CSS variables) so performance and script rendering stay optimal:

| Purpose | Font Family | Weights | Usage |
| :--- | :--- | :--- | :--- |
| **Headings** | `Plus Jakarta Sans` | 600, 700, 800 | Hero titles, section headings, card titles, KPI numbers |
| **Body & UI** | `Inter` | 400, 500, 600 | Paragraphs, form labels, table cells, navigation links |
| **Sinhala** | `Noto Sans Sinhala` | 400, 500, 600, 700 | Fallback/active font when locale is `si` |
| **Tamil** | `Noto Sans Tamil` | 400, 500, 600, 700 | Fallback/active font when locale is `ta` |

### Multilingual Typography Guidance
- Sinhala and Tamil scripts often have taller ascenders/descenders and longer word lengths than English.
- Apply `leading-relaxed` (`line-height: 1.6–1.7`) on localized body text and avoid fixed-width/height buttons that clip translated labels.

---

## 3. Shape, Spacing, Elevation & Motion

- **Button Radius:** `8px` – `12px` (`rounded-lg` to `rounded-xl`).
- **Card / Panel Radius:** `12px` – `16px` (`rounded-xl` to `rounded-2xl`).
- **Shadows:** Subtle, clean borders (`1px solid var(--border)`) paired with soft elevation (`0 1px 3px rgba(23, 43, 35, 0.06)`). Avoid heavy drop shadows.
- **Spacing Scale:** Consistent `4px` base grid (`4, 8, 12, 16, 24, 32, 48, 64px`) with generous whitespace around forms and cards.
- **Animations:** Purposeful micro-interactions only (150–200ms ease transitions on hover, focus, drawer slide, toast entry). Respect `prefers-reduced-motion`.

---

## 4. Standard UI Components & States

Built on **shadcn/ui** + **Tailwind CSS** + **Lucide React**:

1. **Navigation:**
   - Public top bar: Brand mark (`EquiMeal`), concise links, locale switcher (`EN | සිං | தமிழ்`), Login / Register CTAs, mobile slide-over drawer.
   - Dashboard shell: Collapsible Forest Green (`#14532D`) sidebar on desktop, bottom/drawer nav on mobile, top utility bar with breadcrumbs, notifications bell, and role badge.
2. **Forms & Validation:** React Hook Form + Zod; inline field error text (`--error`), clear required markers, `aria-describedby` links, disabled submit state with spinner during API calls.
3. **Data Tables:** Responsive tables (card fallback on small screens), clear status badges, server-side pagination, search/filter bar, sortable columns.
4. **System Feedback States (Mandatory on every async view):**
   - **Loading:** Skeleton loaders matching card/table geometry (`--surface-muted`).
   - **Empty State:** Friendly illustration/icon, clear explanation, and primary CTA (e.g., *"No donations match your filters — Clear filters"*).
   - **Error State:** Accessible alert with retry button (`--error`).
   - **Notifications & Confirmation:** Toast alerts for async outcomes; confirmation dialogs for destructive actions (cancel donation, recall food, suspend user).
5. **Accessibility Baseline:** Full keyboard tab order, visible focus outlines (`2px solid var(--brand-green)`), skip-to-content link, `alt` text on all food/community images.
