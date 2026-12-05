import { WarningCircleIcon } from "@phosphor-icons/react";
import { useId, type InputHTMLAttributes } from "react";

import { controlClass } from "@/components/ui/field-parts";
import { cn } from "@/lib/cn";

// A plain input or textarea with the design system's field look (spec 0004)
// for the contact form: it works before hydration and without JavaScript,
// and never overwrites what the visitor typed early (React Aria's fields
// keep their own state, so they would).

export interface NativeFieldProps {
  label: string;
  /** The words after the label for screen readers, e.g. "required". */
  requiredLabel?: string;
  name: string;
  description?: string;
  errorMessage?: string;
  isRequired?: boolean;
  multiline?: boolean;
  type?: "text" | "email" | "tel";
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  defaultValue?: string;
  onChange?: () => void;
}

export function NativeField({
  label,
  requiredLabel,
  name,
  description,
  errorMessage,
  isRequired = false,
  multiline = false,
  type = "text",
  inputMode,
  autoComplete,
  defaultValue,
  onChange,
}: NativeFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy =
    [description ? descriptionId : null, errorMessage ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const shared = {
    id,
    name,
    defaultValue,
    onChange,
    required: isRequired,
    "aria-invalid": errorMessage ? true : undefined,
    "aria-describedby": describedBy,
    "data-invalid": errorMessage ? "" : undefined,
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-small font-semibold text-ink">
        {label}
        {isRequired ? (
          <>
            <span aria-hidden="true" className="ms-1 text-danger">
              *
            </span>
            {requiredLabel ? (
              <span className="sr-only"> ({requiredLabel})</span>
            ) : null}
          </>
        ) : null}
      </label>
      {multiline ? (
        <textarea
          {...shared}
          rows={5}
          className={cn(controlClass, "resize-y")}
        />
      ) : (
        <input
          {...shared}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          // Emails and phone numbers read left to right in Arabic too.
          dir={type === "text" ? undefined : "ltr"}
          className={cn(controlClass, "rtl:[&[dir=ltr]]:text-end")}
        />
      )}
      {description ? (
        <p id={descriptionId} className="text-small text-ink-muted">
          {description}
        </p>
      ) : null}
      {errorMessage ? (
        <p
          id={errorId}
          className="flex items-start gap-2 text-small text-danger"
        >
          <WarningCircleIcon
            size={16}
            aria-hidden="true"
            className="mt-[0.2em] shrink-0"
          />
          <span className="min-w-0 wrap-anywhere">{errorMessage}</span>
        </p>
      ) : null}
    </div>
  );
}
