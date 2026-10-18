import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

import { cn } from "@/lib/cn";

import { Icon } from "./icon";

export interface DisclosureProps {
  title: ReactNode;
  defaultOpen?: boolean;
  /** Items sharing a name form an exclusive group (one open at a time). */
  name?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Open and close with the browser's own <details>: no script, the panel is
 * always in the HTML (find in page opens it), Enter and Space toggle it.
 */
export function Disclosure({
  title,
  defaultOpen = false,
  name,
  className,
  children,
}: DisclosureProps) {
  return (
    <details
      name={name}
      open={defaultOpen}
      className={cn("group border-b border-line-subtle", className)}
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-heading-4 text-ink [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 wrap-break-word">{title}</span>
        <Icon
          icon={CaretDownIcon}
          className="text-ink-muted transition-transform duration-200 group-open:rotate-180"
        />
      </summary>
      <div className="max-w-(--container-prose) pb-6 text-body text-ink-muted">
        {children}
      </div>
    </details>
  );
}

export interface DisclosureGroupProps {
  id: string;
  /** Only one item open at a time, through the shared `name` (no script). */
  exclusive?: boolean;
  className?: string;
  children: ReactNode;
}

export function DisclosureGroup({
  id,
  exclusive = false,
  className,
  children,
}: DisclosureGroupProps) {
  return (
    <div id={id} className={cn("border-t border-line-subtle", className)}>
      {exclusive
        ? Children.map(children, (child) =>
            isValidElement(child)
              ? cloneElement(child as ReactElement<DisclosureProps>, {
                  name: id,
                })
              : child,
          )
        : children}
    </div>
  );
}
