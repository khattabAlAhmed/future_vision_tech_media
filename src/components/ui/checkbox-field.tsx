"use client";

import { CheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useId, type ReactNode } from "react";
import { Checkbox, type CheckboxProps } from "react-aria-components";

import { cn } from "@/lib/cn";

import { useUiText } from "./ui-provider";

export interface CheckboxFieldProps extends Omit<
  CheckboxProps,
  "children" | "className" | "validationBehavior"
> {
  /** The label. */
  children: ReactNode;
  errorMessage?: string;
  className?: string;
}

/** A 24px box with a Check icon; the error sits below the label. */
export function CheckboxField({
  children,
  errorMessage,
  isRequired,
  isInvalid,
  className,
  ...props
}: CheckboxFieldProps) {
  const { required } = useUiText();
  const errorId = useId();
  const invalid = isInvalid || Boolean(errorMessage);

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <Checkbox
        {...props}
        isRequired={isRequired}
        isInvalid={invalid}
        validationBehavior="aria"
        aria-describedby={errorMessage ? errorId : undefined}
        className="group flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-body text-ink data-disabled:cursor-not-allowed data-disabled:text-ink-muted"
      >
        {({ isSelected }) => (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center border border-line transition-colors duration-150",
                "group-hover:border-ink group-data-disabled:border-line-subtle group-data-invalid:border-danger",
                "group-data-focus-visible:outline-2 group-data-focus-visible:outline-offset-2 group-data-focus-visible:outline-focus group-data-focus-visible:outline-solid",
                isSelected && "border-ink bg-ink text-surface",
              )}
            >
              {isSelected ? <CheckIcon size={16} weight="bold" /> : null}
            </span>
            <span>
              {children}
              {isRequired ? (
                <>
                  <span aria-hidden="true" className="ms-1 text-danger">
                    *
                  </span>
                  <span className="sr-only"> ({required})</span>
                </>
              ) : null}
            </span>
          </>
        )}
      </Checkbox>
      {errorMessage ? (
        <p
          id={errorId}
          className="flex items-start gap-2 ps-9 text-small text-danger"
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
