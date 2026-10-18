"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { FieldError, Label, Text } from "react-aria-components";

import { cn } from "@/lib/cn";

import { useUiText } from "./ui-provider";

// Shared pieces of the form fields (spec 0004): a visible label with the
// required marker, a description and the error, both tied to the control
// by React Aria through aria-describedby.

/** The control's own look: a 1px `line` border, `danger` when invalid. */
export const controlClass = cn(
  "w-full min-w-0 min-h-12 border border-line bg-surface px-4 py-3 text-body text-ink",
  "transition-colors duration-150 hover:border-ink",
  "data-invalid:border-danger",
  "data-disabled:cursor-not-allowed data-disabled:border-line-subtle data-disabled:text-ink-muted",
);

/** The visible label; a required field adds `*` plus `ui.required` for screen readers. */
export function FieldLabel({
  children,
  isRequired,
}: {
  children: ReactNode;
  isRequired?: boolean;
}) {
  const { required } = useUiText();
  return (
    <Label className="text-small font-semibold text-ink">
      {children}
      {isRequired ? (
        <>
          <span aria-hidden="true" className="ms-1 text-danger">
            *
          </span>
          <span className="sr-only"> ({required})</span>
        </>
      ) : null}
    </Label>
  );
}

export function FieldDescription({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <Text slot="description" className="text-small text-ink-muted">
      {children}
    </Text>
  );
}

export function FieldErrorText({ children }: { children?: ReactNode }) {
  return (
    <FieldError className="flex items-start gap-2 text-small text-danger">
      <WarningCircleIcon
        size={16}
        aria-hidden="true"
        className="mt-[0.2em] shrink-0"
      />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </FieldError>
  );
}
