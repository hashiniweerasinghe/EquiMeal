import * as React from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface FormFieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

export interface FormFieldProps {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children:
    | React.ReactElement<Record<string, unknown>>
    | ((props: FormFieldControlProps) => React.ReactNode);
}

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  const generatedId = React.useId();
  const fieldId = id ?? `field-${generatedId}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const controlProps: FormFieldControlProps = {
    id: fieldId,
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : undefined,
  };

  let renderedControl: React.ReactNode;
  if (typeof children === "function") {
    renderedControl = children(controlProps);
  } else if (React.isValidElement(children)) {
    const existingDescribedBy =
      typeof children.props["aria-describedby"] === "string"
        ? children.props["aria-describedby"]
        : undefined;
    const mergedDescribedBy =
      [existingDescribedBy, describedBy].filter(Boolean).join(" ") || undefined;

    renderedControl = React.cloneElement(children, {
      id: (children.props.id as string | undefined) ?? fieldId,
      "aria-describedby": mergedDescribedBy,
      "aria-invalid": error ? true : (children.props["aria-invalid"] as boolean | undefined),
    });
  } else {
    renderedControl = children;
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={fieldId} required={required}>
        {label}
      </Label>
      {renderedControl}
      {hint ? (
        <p id={hintId} className="text-xs text-[var(--text-secondary)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--error)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
