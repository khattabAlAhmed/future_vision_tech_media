"use client";

import type { ReactElement, ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components";

import { cn } from "@/lib/cn";

import {
  buttonStyles,
  type ButtonSize,
  type ButtonVariant,
} from "./button-styles";
import { FacetLayer } from "./facet-layer";

export interface TriggerButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** An icon element (`<Icon icon={X} />`), never a component. */
  icon?: ReactElement;
  isDisabled?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A Button for opening a Dialog or Menu: overlays need a React Aria button
 * as their trigger. Same look as the server Button.
 */
export function TriggerButton({
  variant = "secondary",
  size = "md",
  icon,
  isDisabled,
  className,
  children,
}: TriggerButtonProps) {
  return (
    <AriaButton
      isDisabled={isDisabled}
      className={cn(buttonStyles({ variant, size }), className)}
    >
      {variant === "ghost" ? null : <FacetLayer />}
      {icon}
      <span>{children}</span>
    </AriaButton>
  );
}
