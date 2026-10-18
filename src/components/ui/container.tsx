import type { ElementType, ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Centers content at the site or reading width, with the fluid gutter.
 * Reading width is `max-w-(--container-prose)`: Tailwind's own `max-w-prose`
 * (65ch) would win over the token.
 */
export function Container({
  width = "site",
  as: Tag = "div",
  className,
  children,
}: {
  width?: "site" | "prose";
  as?: ElementType;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      className={cn(
        "mx-auto w-full px-gutter",
        width === "site" ? "max-w-site" : "max-w-(--container-prose)",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
