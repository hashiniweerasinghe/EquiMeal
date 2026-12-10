"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type StagePreviewAction =
  | "donate"
  | "find"
  | "login"
  | "get-started"
  | "role-donor"
  | "role-beneficiary"
  | "role-ngo"
  | "role-volunteer";

interface StagePreviewContent {
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  roadmapNote: string;
}

const STAGE_PREVIEW_CONTENT: Record<StagePreviewAction, StagePreviewContent> = {
  donate: {
    badge: "Planned Workflow • Stage 02",
    title: "Food Donation Workflow Preview",
    description:
      "Surplus food listing and donation management will open once user authentication and the donation module are released in Stage 02.",
    highlights: [
      "Hotels, restaurants, supermarkets, farms, caterers, and individuals will list edible surplus using standard units (kg, servings, packs, or liters).",
      "Every donation will capture storage guidance, preparation and expiry windows, allergen disclosures, and a required food safety checklist.",
      "Available listings will connect to verified NGOs, beneficiaries, and admin-approved volunteers across all 25 Sri Lankan districts.",
    ],
    roadmapNote:
      "No personal data is collected here. Account sign-up and live donation forms will be enabled in upcoming phases.",
  },
  find: {
    badge: "Planned Workflow • Stage 02–03",
    title: "Find Food & Request Support Preview",
    description:
      "Food discovery and assistance requests are currently in development and will launch incrementally alongside authentication and smart matching.",
    highlights: [
      "Beneficiaries and verified NGOs will submit requests specifying needed food categories, quantities, urgency, and dietary considerations.",
      "Rule-based matching will pair suitable donations by district, shelf life, and allergen compatibility while preventing duplicate allocation.",
      "Beneficiary identities and exact home coordinates will remain protected from public maps and unauthorized views.",
    ],
    roadmapNote:
      "Public food browsing and district distribution tools will become interactive as core backend modules are completed.",
  },
  login: {
    badge: "Authentication • Planned in Stage 02",
    title: "Sign In Coming Soon",
    description:
      "EquiMeal authentication is not yet enabled. Role-protected login with email verification and secure session management is scheduled for Stage 02.",
    highlights: [
      "Supports Food Donors, Beneficiaries, NGOs, and Volunteers through a centralized sign-in flow.",
      "Protected by short-lived JWT access tokens, rotating HTTP-only refresh sessions, and role-based backend authorization.",
      "Internal diagnostic checks remain restricted to local development and are excluded from public user flows.",
    ],
    roadmapNote:
      "Wait until Stage 02 authentication is complete to sign in or access role-specific dashboards.",
  },
  "get-started": {
    badge: "Onboarding Roadmap • Stage 02",
    title: "Get Started with EquiMeal",
    description:
      "Public account registration will launch in Stage 02. Choose the role that best reflects how you plan to participate across Sri Lanka.",
    highlights: [
      "Food Donors & Beneficiaries: Onboard with email verification (donors may also complete optional organization verification).",
      "NGOs / Community Organizations: Require email verification plus mandatory administrator approval before operational access.",
      "Volunteers: Require email verification plus mandatory administrator approval prior to accepting deliveries or viewing recipient drop-off details.",
    ],
    roadmapNote:
      "Administrator accounts are provisioned internally only and cannot be created via public registration.",
  },
  "role-donor": {
    badge: "Role Preview • DONOR",
    title: "Become a Food Donor (Planned in Stage 02)",
    description:
      "Designed for hotels, restaurants, supermarkets, farms, caterers, and individuals looking to share edible surplus food safely.",
    highlights: [
      "Planned Capabilities: Publish structured surplus listings with expiry windows, storage guidance, allergen info, and partial-allocation tracking.",
      "Verification Policy: Email verification is required during onboarding; organization verification is handled separately.",
      "Current Availability: Live donor registration and donation dashboards are not yet active and do not accept submissions here.",
    ],
    roadmapNote:
      "Registration and live donor dashboards will be enabled once Stage 02 authentication and donation modules are completed.",
  },
  "role-beneficiary": {
    badge: "Role Preview • BENEFICIARY",
    title: "Find Food Support (Planned in Stage 02)",
    description:
      "Designed to give individuals and families a dignified, privacy-protected way to request balanced food assistance.",
    highlights: [
      "Planned Capabilities: Submit requests specifying food categories, quantities, urgency, and dietary needs, with clear delivery status updates.",
      "Verification & Privacy Policy: Email verification is required; personal home addresses and household details remain masked from public maps.",
      "Current Availability: Live beneficiary account creation and request matching are scheduled for upcoming phases.",
    ],
    roadmapNote:
      "No personal or household information is collected on this informational preview page.",
  },
  "role-ngo": {
    badge: "Role Preview • NGO",
    title: "Partner as an NGO (Planned in Stage 02)",
    description:
      "Built for registered charities and community organizations coordinating collection and structured distribution across Sri Lanka.",
    highlights: [
      "Planned Capabilities: Manage community-level requests, coordinate bulk surplus allocations, and collaborate with donors and volunteers.",
      "Verification Policy: Both email verification and mandatory administrator approval are required before operational NGO access is granted.",
      "Current Availability: Live NGO onboarding and verification workflows will launch in Stage 02.",
    ],
    roadmapNote:
      "Organization registration details will only be collected once secure authentication and admin verification endpoints are live.",
  },
  "role-volunteer": {
    badge: "Role Preview • VOLUNTEER",
    title: "Become a Volunteer (Planned in Stage 02–03)",
    description:
      "Supporting safe collection, pickup handoffs, and last-mile delivery coordination within your chosen Sri Lankan districts.",
    highlights: [
      "Planned Capabilities: Select preferred service areas, accept delivery tasks, and log status-based pickup and delivery confirmations.",
      "Verification Policy: Email verification is required, plus mandatory administrator approval before delivery assignments or access to private recipient details.",
      "Current Availability: Live volunteer onboarding and delivery task boards are not yet operational.",
    ],
    roadmapNote:
      "Administrator accounts are internal only and are never available through public volunteer or partner sign-up.",
  },
};

function StagePreviewDialogBody({
  content,
  onCloseAutoFocus,
}: {
  content: StagePreviewContent;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
      <DialogHeader>
        <div className="mb-1">
          <Badge variant="warning">{content.badge}</Badge>
        </div>
        <DialogTitle>{content.title}</DialogTitle>
        <DialogDescription>{content.description}</DialogDescription>
      </DialogHeader>

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
          Role &amp; Roadmap Details
        </p>
        <ul className="space-y-2.5">
          {content.highlights.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--text-primary)]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--info)]" aria-hidden="true" />
        <p>{content.roadmapNote}</p>
      </div>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="default">
            Got It
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  );
}

export interface StagePreviewModalProps {
  action: StagePreviewAction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export function StagePreviewModal({
  action,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: StagePreviewModalProps) {
  const content = STAGE_PREVIEW_CONTENT[action];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <StagePreviewDialogBody content={content} onCloseAutoFocus={onCloseAutoFocus} />
    </Dialog>
  );
}

export interface StagePreviewTriggerButtonProps extends Omit<ButtonProps, "onClick"> {
  action: StagePreviewAction;
}

export function StagePreviewTriggerButton({
  action,
  children,
  ...buttonProps
}: StagePreviewTriggerButtonProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" {...buttonProps}>
          {children}
        </Button>
      </DialogTrigger>
      <StagePreviewDialogBody content={STAGE_PREVIEW_CONTENT[action]} />
    </Dialog>
  );
}
