import type { ReactNode } from "react";

import { cn, type TypeLevel } from "@/lib/cn";

export interface TextProps {
  size?: Extract<TypeLevel, "body-lg" | "body" | "small" | "caption">;
  tone?: "default" | "muted";
  as?: "p" | "span" | "div";
  className?: string;
  children: ReactNode;
}

const sizeClass = {
  "body-lg": "text-body-lg",
  body: "text-body",
  small: "text-small",
  caption: "text-caption",
} as const;

export function Text({
  size = "body",
  tone = "default",
  as: Tag = "p",
  className,
  children,
}: TextProps) {
  return (
    <Tag
      className={cn(
        "wrap-break-word",
        sizeClass[size],
        tone === "muted" ? "text-ink-muted" : "text-ink",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
