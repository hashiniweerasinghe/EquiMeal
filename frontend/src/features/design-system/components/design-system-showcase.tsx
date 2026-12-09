"use client";

import * as React from "react";
import { Bell, Check, HelpCircle, MoreVertical, Plus, Search, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";
import { Spinner } from "@/components/feedback/spinner";
import { toast } from "@/components/feedback/toaster";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageContainer } from "@/components/layout/page-container";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { SectionContainer } from "@/components/layout/section-container";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ROLE_DISPLAY_NAMES, type EquiMealRole } from "@/config/navigation";

const COLOR_SWATCHES = [
  { name: "Brand Primary", token: "--brand-primary", hex: "#14532D", textClass: "text-white" },
  { name: "Primary Green", token: "--brand-green", hex: "#16A34A", textClass: "text-white" },
  { name: "Accent Green", token: "--brand-accent", hex: "#86EFAC", textClass: "text-[#172B23]" },
  {
    name: "Secondary Amber",
    token: "--brand-secondary",
    hex: "#F59E0B",
    textClass: "text-[#172B23]",
  },
  { name: "Primary Button", token: "--button-primary", hex: "#15803D", textClass: "text-white" },
  { name: "Button Hover", token: "--button-hover", hex: "#166534", textClass: "text-white" },
  { name: "Light Green", token: "--green-light", hex: "#DCFCE7", textClass: "text-[#14532D]" },
  { name: "Background", token: "--background", hex: "#F8FAF7", textClass: "text-[#172B23]" },
  { name: "Surface", token: "--surface", hex: "#FFFFFF", textClass: "text-[#172B23]" },
  { name: "Muted Surface", token: "--surface-muted", hex: "#F1F5F3", textClass: "text-[#172B23]" },
  { name: "Border", token: "--border", hex: "#E2E8E4", textClass: "text-[#172B23]" },
  { name: "Primary Text", token: "--text-primary", hex: "#172B23", textClass: "text-white" },
  { name: "Secondary Text", token: "--text-secondary", hex: "#475569", textClass: "text-white" },
  { name: "Muted Text", token: "--text-muted", hex: "#64748B", textClass: "text-white" },
  { name: "Success", token: "--success", hex: "#15803D", textClass: "text-white" },
  { name: "Warning", token: "--warning", hex: "#D97706", textClass: "text-[#172B23]" },
  { name: "Error", token: "--error", hex: "#DC2626", textClass: "text-white" },
  { name: "Information", token: "--info", hex: "#2563EB", textClass: "text-white" },
];

const DEMO_TABLE_ROWS = [
  {
    id: "DEMO-01",
    item: "Dry Rice & Lentil Packs (Demo)",
    district: "Colombo",
    quantity: "45 PACKS",
    status: "Available",
  },
  {
    id: "DEMO-02",
    item: "Fresh Vegetable Harvest (Demo)",
    district: "Kandy",
    quantity: "120 KG",
    status: "Matched",
  },
  {
    id: "DEMO-03",
    item: "Prepared Lunch Parcels (Demo)",
    district: "Galle",
    quantity: "80 SERVINGS",
    status: "Expiring Soon",
  },
  {
    id: "DEMO-04",
    item: "Fortified Nutrition Packs (Demo)",
    district: "Jaffna",
    quantity: "60 PACKS",
    status: "Available",
  },
];

const ALL_ROLES: EquiMealRole[] = ["DONOR", "BENEFICIARY", "NGO", "VOLUNTEER", "ADMIN"];

export function DesignSystemShowcase() {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [buttonLoading, setButtonLoading] = React.useState(false);
  const [checkedSafety, setCheckedSafety] = React.useState(true);
  const [storageChoice, setStorageChoice] = React.useState("REFRIGERATED");
  const [alertsEnabled, setAlertsEnabled] = React.useState(true);
  const [selectedDistrict, setSelectedDistrict] = React.useState("colombo");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [previewRole, setPreviewRole] = React.useState<EquiMealRole>("DONOR");

  const pageSize = 2;
  const totalPages = Math.ceil(DEMO_TABLE_ROWS.length / pageSize);
  const pagedRows = DEMO_TABLE_ROWS.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function triggerLoadingPreview() {
    setButtonLoading(true);
    setTimeout(() => {
      setButtonLoading(false);
      toast.success("Sample action completed cleanly.");
    }, 600);
  }

  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
        <PublicHeader />

        <main id="main-content" className="flex-1">
          <SectionContainer spacing="sm">
            <PageContainer className="space-y-8">
              <Alert variant="info">
                <AlertTitle>Development-Only Design System Showcase</AlertTitle>
                <AlertDescription>
                  Accessible exclusively in development mode (blocked in production). All records
                  and role dashboards shown below use synthetic demonstration data.
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                <Breadcrumbs
                  items={[
                    { label: "Home", href: "/" },
                    { label: "Development", href: "/design-system" },
                    { label: "Design System Showcase" },
                  ]}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success">EquiMeal Design System</Badge>
                  <Badge variant="accent">Modern Sustainable Green</Badge>
                  <Badge variant="neutral">WCAG 2.2 AA Target</Badge>
                </div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  EquiMeal UI Foundations &amp; Component Library
                </h1>
                <p className="max-w-3xl text-base text-[var(--text-secondary)]">
                  Equal Access. Better Nutrition. Reusable, accessible, mobile-first primitives
                  built with Tailwind CSS v4 tokens, Radix UI, and React 19.
                </p>
              </div>

              {/* 1. Color Palette */}
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">1. Approved Color Palette (18 Tokens)</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                  {COLOR_SWATCHES.map((swatch) => (
                    <div
                      key={swatch.token}
                      className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-xs)]"
                    >
                      <div
                        className={`flex h-16 items-end p-2.5 text-xs font-semibold ${swatch.textClass}`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {swatch.hex}
                      </div>
                      <div className="p-2.5">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {swatch.name}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                          {swatch.token}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 2. Typography */}
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">2. Typography &amp; Multilingual Samples</h2>
                <Card>
                  <CardContent className="space-y-4 pt-6">
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
                        Display / Hero (Plus Jakarta Sans)
                      </p>
                      <p className="text-3xl font-[var(--font-heading)] font-bold tracking-tight sm:text-4xl">
                        Connecting Surplus Food to Communities
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
                        Body Copy (Inter)
                      </p>
                      <p className="max-w-2xl text-base text-[var(--text-secondary)]">
                        EquiMeal coordinates food donors, beneficiaries, NGOs, and volunteers across
                        all 25 Sri Lankan districts with nutrition-aware matching.
                      </p>
                    </div>
                    <div className="grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
                          Sinhala Script (Noto Sans Sinhala)
                        </p>
                        <p className="mt-1 text-base leading-[1.7] text-[var(--text-primary)]">
                          සමාන ප්‍රවේශය. වඩා හොඳ පෝෂණය.
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
                          Tamil Script (Noto Sans Tamil)
                        </p>
                        <p className="mt-1 text-base leading-[1.7] text-[var(--text-primary)]">
                          சமமான அணுகல். சிறந்த ஊட்டச்சத்து.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* 3. Buttons, Badges & Avatars */}
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">3. Actions, Badges &amp; Avatars</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Button &amp; IconButton Variants</CardTitle>
                      <CardDescription>
                        Includes loading prevention and accessible icon labels.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2.5">
                      <Button variant="default">Primary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="ghost">Ghost</Button>
                      <Button variant="destructive">Destructive</Button>
                      <Button variant="link">Link</Button>
                      <Button disabled>Disabled</Button>
                      <Button
                        isLoading={buttonLoading}
                        loadingText="Saving..."
                        onClick={triggerLoadingPreview}
                      >
                        Test Loading
                      </Button>
                      <IconButton aria-label="Add new donation" variant="default">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton aria-label="Search donations" variant="outline">
                        <Search className="h-4 w-4" aria-hidden="true" />
                      </IconButton>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Badges &amp; Avatars</CardTitle>
                      <CardDescription>
                        High-contrast status badges and size-variant avatars.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="success">Verified Donor</Badge>
                        <Badge variant="warning">Expiring Soon</Badge>
                        <Badge variant="error">Recalled</Badge>
                        <Badge variant="info">Scheduled</Badge>
                        <Badge variant="accent">Nutritious Match</Badge>
                        <Badge variant="amber">Urgent Request</Badge>
                        <Badge variant="neutral">Draft</Badge>
                        <Badge variant="outline">Colombo</Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <Avatar alt="Donor Avatar Small" fallback="GK" size="sm" />
                        <Avatar alt="NGO Coordinator Medium" fallback="LF" size="md" />
                        <Avatar alt="Volunteer Large" fallback="AK" size="lg" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </section>

              {/* 4. Form Controls */}
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">4. Accessible Form Controls</h2>
                <Card>
                  <CardContent className="grid gap-5 pt-6 md:grid-cols-2">
                    <FormField
                      label="Donation Title"
                      required
                      hint="Use a clear descriptive title (e.g., Fresh Rice & Curry Packs)."
                    >
                      <Input placeholder="Enter food item title" />
                    </FormField>

                    <FormField
                      label="Quantity (Error State Preview)"
                      required
                      error="Quantity must be greater than zero."
                    >
                      <Input defaultValue="0" />
                    </FormField>

                    <FormField label="District (Demo Select)" required>
                      <Select value={selectedDistrict} onValueChange={setSelectedDistrict}>
                        <SelectTrigger aria-label="District (Demo Select)">
                          <SelectValue placeholder="Choose a district" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="colombo">Colombo</SelectItem>
                          <SelectItem value="kandy">Kandy</SelectItem>
                          <SelectItem value="galle">Galle</SelectItem>
                          <SelectItem value="jaffna">Jaffna</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormField>

                    <FormField
                      label="Handling Notes"
                      hint="Optional pickup or storage instructions."
                    >
                      <Textarea placeholder="Provide safe pickup notes..." />
                    </FormField>

                    <div className="space-y-3">
                      <p className="text-sm font-medium">Storage Requirement (RadioGroup)</p>
                      <RadioGroup
                        value={storageChoice}
                        onValueChange={setStorageChoice}
                        aria-label="Storage requirement"
                      >
                        <label className="flex items-center gap-2.5 text-sm">
                          <RadioGroupItem value="AMBIENT" id="storage-ambient" />
                          <span>Ambient (Room Temperature)</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-sm">
                          <RadioGroupItem value="REFRIGERATED" id="storage-refrigerated" />
                          <span>Refrigerated (0°C – 4°C)</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-sm">
                          <RadioGroupItem value="FROZEN" id="storage-frozen" />
                          <span>Frozen (-18°C or below)</span>
                        </label>
                      </RadioGroup>
                    </div>

                    <div className="space-y-4">
                      <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
                        <Checkbox
                          checked={checkedSafety}
                          onCheckedChange={(checked) => setCheckedSafety(Boolean(checked))}
                        />
                        <span>Food safety checklist confirmed</span>
                      </label>

                      <div className="flex min-h-10 items-center justify-between rounded-xl border border-[var(--border)] px-3.5 py-2">
                        <span className="text-sm font-medium">Urgent match notifications</span>
                        <Switch
                          checked={alertsEnabled}
                          onCheckedChange={setAlertsEnabled}
                          aria-label="Urgent match notifications"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* 5. Overlays, Tabs, Tooltips, Alerts & Toasts */}
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">
                  5. Overlays, Tabs, Alerts &amp; Notifications
                </h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Dialogs, Dropdowns, Tooltips &amp; Toasts</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2.5">
                      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline">Open Dialog</Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Sample Donation Summary</DialogTitle>
                            <DialogDescription>
                              Accessible modal with focus trapping, backdrop dismiss, and Escape key
                              support.
                            </DialogDescription>
                          </DialogHeader>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setDialogOpen(false)}>
                              Close
                            </Button>
                            <Button
                              onClick={() => {
                                setDialogOpen(false);
                                toast.success("Modal action confirmed.");
                              }}
                            >
                              Save Preview
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Confirm Action
                      </Button>
                      <ConfirmDialog
                        open={confirmOpen}
                        onOpenChange={setConfirmOpen}
                        title="Cancel Sample Donation?"
                        description="This preview demonstrates a destructive confirmation dialog."
                        confirmLabel="Yes, Cancel"
                        variant="destructive"
                        onConfirm={() => {
                          setConfirmOpen(false);
                          toast.info("Sample confirmation dialog confirmed.");
                        }}
                      />

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline">
                            Actions Menu
                            <MoreVertical className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuLabel>Demo Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => toast.success("Marked as reviewed.")}>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Mark Reviewed
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => toast.warning("Safety reminder triggered.")}
                          >
                            <Bell className="h-4 w-4" aria-hidden="true" />
                            Trigger Reminder
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <IconButton
                            aria-label="Food storage guidance tooltip"
                            variant="secondary"
                          >
                            <HelpCircle className="h-4 w-4" aria-hidden="true" />
                          </IconButton>
                        </TooltipTrigger>
                        <TooltipContent>Store cooked meals below 4°C before pickup.</TooltipContent>
                      </Tooltip>

                      <Button
                        variant="secondary"
                        onClick={() => toast.success("EquiMeal toast notification works.")}
                      >
                        Show Toast
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Tabs &amp; Semantic Alerts</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Tabs defaultValue="guidelines">
                        <TabsList>
                          <TabsTrigger value="guidelines">Safety</TabsTrigger>
                          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
                          <TabsTrigger value="delivery">Delivery</TabsTrigger>
                        </TabsList>
                        <TabsContent value="guidelines">
                          <Alert variant="success">
                            <AlertTitle>Food Safety Verified (Demo)</AlertTitle>
                            <AlertDescription>
                              Storage temperature and preparation timestamps follow platform rules.
                            </AlertDescription>
                          </Alert>
                        </TabsContent>
                        <TabsContent value="nutrition">
                          <Alert variant="info">
                            <AlertTitle>Balanced Meal Estimate (Demo)</AlertTitle>
                            <AlertDescription>
                              Includes protein, carbohydrates, and fiber sources per serving.
                            </AlertDescription>
                          </Alert>
                        </TabsContent>
                        <TabsContent value="delivery">
                          <Alert variant="warning">
                            <AlertTitle>Pickup Window Reminder (Demo)</AlertTitle>
                            <AlertDescription>
                              Coordinate pickup before the declared expiry threshold.
                            </AlertDescription>
                          </Alert>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                </div>
              </section>

              {/* 6. Table, Pagination & States */}
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">
                  6. Data Table, Pagination &amp; Async Feedback States
                </h2>
                <Card>
                  <CardContent className="space-y-4 pt-6">
                    <Table>
                      <TableCaption>Synthetic demonstration inventory rows.</TableCaption>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Ref</TableHead>
                          <TableHead>Food Item</TableHead>
                          <TableHead>District</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedRows.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-mono text-xs">{row.id}</TableCell>
                            <TableCell className="font-medium">{row.item}</TableCell>
                            <TableCell>{row.district}</TableCell>
                            <TableCell>{row.quantity}</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  row.status === "Available"
                                    ? "success"
                                    : row.status === "Matched"
                                      ? "info"
                                      : "warning"
                                }
                              >
                                {row.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                    />
                  </CardContent>
                </Card>

                <div className="grid gap-4 lg:grid-cols-3">
                  <Card>
                    <CardHeader>
                      <CardTitle>Loading &amp; Skeletons</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <Spinner size="sm" label="Loading sample rows" />
                        <span>Loading records...</span>
                      </div>
                      <Skeleton className="h-5 w-2/3" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-4/5" />
                    </CardContent>
                  </Card>

                  <EmptyState
                    title="No matching donations (Demo)"
                    description="Adjust district or category filters to explore other available food donations."
                    action={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toast.info("Filters cleared (demo).")}
                      >
                        Reset Filters
                      </Button>
                    }
                  />

                  <ErrorState
                    title="Sample Error State"
                    description="Demonstrates accessible inline error recovery with a retry button."
                    onRetry={() => toast.info("Retry action invoked (demo).")}
                  />
                </div>
              </section>

              {/* 7. Role-Based Dashboard Shell Previews */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-semibold">
                      7. Role-Based Dashboard Shell Previews
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)]">
                      Preview navigation shells for all 5 EquiMeal user roles (no auth or business
                      logic enabled).
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_ROLES.map((role) => (
                      <Button
                        key={role}
                        size="sm"
                        variant={previewRole === role ? "default" : "outline"}
                        onClick={() => setPreviewRole(role)}
                      >
                        {ROLE_DISPLAY_NAMES[role]}
                      </Button>
                    ))}
                  </div>
                </div>

                <DashboardShell
                  role={previewRole}
                  title={`${ROLE_DISPLAY_NAMES[previewRole]} Workspace Preview`}
                  breadcrumbs={[
                    { label: "EquiMeal" },
                    { label: ROLE_DISPLAY_NAMES[previewRole] },
                    { label: "Overview (Preview)" },
                  ]}
                >
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Role Shell Ready</CardTitle>
                        <CardDescription>Synthetic KPI Card Placeholder</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold tabular-nums">--</p>
                      </CardContent>
                      <CardFooter>
                        <Badge variant="neutral">Implemented in Stage 02+</Badge>
                      </CardFooter>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Navigation Config</CardTitle>
                        <CardDescription>Typed Role Menu Items</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-[var(--text-secondary)]">
                          Sidebar links for {ROLE_DISPLAY_NAMES[previewRole]} are marked as preview
                          until their feature module is built.
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </DashboardShell>
              </section>
            </PageContainer>
          </SectionContainer>
        </main>

        <PublicFooter />
      </div>
    </TooltipProvider>
  );
}
