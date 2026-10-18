"use client";

import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import {
  Button,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
  type Key,
  type SelectProps,
} from "react-aria-components";

import { cn } from "@/lib/cn";

import {
  controlClass,
  FieldDescription,
  FieldErrorText,
  FieldLabel,
} from "./field-parts";
import { useTone } from "./use-tone";

export interface SelectFieldProps extends Omit<
  SelectProps<{ id: string; label: string }>,
  "children" | "className" | "validationBehavior" | "items"
> {
  label: string;
  items: { id: string; label: string }[];
  description?: string;
  errorMessage?: string;
  placeholder?: string;
  className?: string;
  onSelectionChange?: (key: Key | null) => void;
}

/**
 * React Aria Select. The list opens below the trigger, at least as wide,
 * aligned to its inline start edge; up and down arrows move in both
 * directions.
 */
export function SelectField({
  label,
  items,
  description,
  errorMessage,
  isRequired,
  isInvalid,
  className,
  onOpenChange,
  ...props
}: SelectFieldProps) {
  const { ref, tone, update } = useTone<HTMLDivElement>();

  return (
    <Select
      {...props}
      ref={ref}
      isRequired={isRequired}
      isInvalid={isInvalid || Boolean(errorMessage)}
      validationBehavior="aria"
      onOpenChange={(isOpen) => {
        update(isOpen);
        onOpenChange?.(isOpen);
      }}
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      <Button
        className={cn(
          controlClass,
          "flex cursor-pointer items-center justify-between gap-4 text-start",
        )}
      >
        <SelectValue className="truncate data-placeholder:text-ink-muted" />
        <CaretDownIcon
          size={20}
          aria-hidden="true"
          className="shrink-0 text-ink-muted"
        />
      </Button>
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{errorMessage}</FieldErrorText>
      <Popover
        placement="bottom start"
        offset={4}
        data-tone={tone}
        className="min-w-(--trigger-width) border border-line bg-surface-raised text-ink"
      >
        <ListBox
          items={items}
          className="max-h-72 overflow-y-auto py-2 outline-none"
        >
          {(item) => (
            <ListBoxItem
              id={item.id}
              textValue={item.label}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-4 py-2 text-body outline-none data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-focus data-focus-visible:outline-solid data-focused:bg-surface data-selected:font-semibold"
            >
              {({ isSelected }) => (
                <>
                  <span>{item.label}</span>
                  {isSelected ? (
                    <CheckIcon
                      size={16}
                      aria-hidden="true"
                      className="text-highlight"
                    />
                  ) : null}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  );
}
