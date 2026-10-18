import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface SectionProps {
  /** The page is dark; a light section remaps every token inside it. */
  tone?: "dark" | "light";
  /** Which door this section belongs to: sets the `highlight` token. */
  door?: "built" | "seen";
  spacing?: "none" | "default";
  id?: string;
  "aria-labelledby"?: string;
  className?: string;
  children: ReactNode;
}

export function Section({
  tone,
  door,
  spacing = "default",
  id,
  "aria-labelledby": labelledBy,
  className,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-tone={tone === "light" ? "light" : undefined}
      data-door={door}
      className={cn(
        "bg-surface text-ink",
        spacing === "default" && "py-section",
        className,
      )}
    >
      {children}
    </section>
  );
}
