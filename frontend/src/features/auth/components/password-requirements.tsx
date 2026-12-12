"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  evaluatePasswordPolicy,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/validations/auth";

export interface PasswordRequirementsProps {
  password: string;
  email?: string;
  id?: string;
}

export function PasswordRequirements({ password, email, id }: PasswordRequirementsProps) {
  const feedback = evaluatePasswordPolicy(password, email);

  const barColors: Record<typeof feedback.strengthLabel, string> = {
    "Too short": "bg-[var(--error)] w-1/4",
    Fair: "bg-[image:var(--gradient-golden-amber)] w-2/4",
    Good: "bg-[var(--brand-green)] w-3/4",
    Strong: "bg-[image:var(--gradient-forest)] w-full",
  };

  const criteria = [
    {
      label: `At least ${PASSWORD_MIN_LENGTH} characters (passphrase recommended)`,
      met: feedback.hasMinLength,
    },
    {
      label: `No more than ${PASSWORD_MAX_LENGTH} characters`,
      met: feedback.withinMaxLength,
    },
    {
      label: "Cannot consist solely of spaces",
      met: password.length > 0 && feedback.notWhitespaceOnly,
    },
    {
      label: "Does not include your email or username",
      met: password.length > 0 && feedback.distinctFromEmail,
    },
  ];

  return (
    <div
      id={id}
      className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--green-light)]/20 p-3.5 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[var(--text-primary)]">Passphrase strength</span>
        <span className="font-medium text-[var(--text-secondary)]">
          {password.length === 0 ? "Enter passphrase" : feedback.strengthLabel}
        </span>
      </div>

      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]"
        aria-hidden="true"
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-200",
            password.length === 0 ? "w-0" : barColors[feedback.strengthLabel]
          )}
        />
      </div>

      <ul className="space-y-1.5 text-[var(--text-secondary)]">
        {criteria.map((item) => (
          <li key={item.label} className="flex items-start gap-2">
            {item.met ? (
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                aria-hidden="true"
              />
            )}
            <span className={cn(item.met && "font-medium text-[var(--text-primary)]")}>
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
