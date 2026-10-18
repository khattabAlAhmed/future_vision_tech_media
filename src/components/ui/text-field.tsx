"use client";

import {
  Input,
  TextArea,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";

import { cn } from "@/lib/cn";

import {
  controlClass,
  FieldDescription,
  FieldErrorText,
  FieldLabel,
} from "./field-parts";

export interface TextFieldProps extends Omit<
  AriaTextFieldProps,
  "children" | "className" | "validationBehavior"
> {
  label: string;
  description?: string;
  /** From the calling feature's dictionary. Set means invalid. */
  errorMessage?: string;
  /** A 5 row textarea that resizes vertically. */
  multiline?: boolean;
  className?: string;
}

export function TextField({
  label,
  description,
  errorMessage,
  multiline = false,
  isRequired,
  isInvalid,
  className,
  ...props
}: TextFieldProps) {
  return (
    <AriaTextField
      {...props}
      isRequired={isRequired}
      isInvalid={isInvalid || Boolean(errorMessage)}
      validationBehavior="aria"
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      {multiline ? (
        <TextArea rows={5} className={cn(controlClass, "resize-y")} />
      ) : (
        <Input
          // Emails, phone numbers and URLs read left to right in Arabic too.
          dir={
            props.type && ["email", "tel", "url"].includes(props.type)
              ? "ltr"
              : undefined
          }
          className={cn(controlClass, "rtl:[&[dir=ltr]]:text-end")}
        />
      )}
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{errorMessage}</FieldErrorText>
    </AriaTextField>
  );
}
