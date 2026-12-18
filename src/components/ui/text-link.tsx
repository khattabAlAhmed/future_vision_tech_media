import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ReactNode } from "react";

import { Glyph } from "@/components/brand/glyph";
import { cn } from "@/lib/cn";
import { getDictionary } from "@/lib/i18n/dictionary";

import { hrefKind, reportInvalidHref } from "./link-href";
import { VisuallyHidden } from "./visually-hidden";

/**
 * The inline link look. Exported for links that are not a TextLink, such as
 * the language and market switches (plain <a>, a full page load).
 */
export const textLinkStyles = cva(
  "wrap-break-word underline decoration-1 underline-offset-[0.2em] transition-[text-decoration-thickness] duration-150 hover:decoration-2",
  {
    variants: {
      tone: {
        link: "text-link",
        ink: "text-ink",
      },
      size: {
        inherit: "",
        small: "text-small",
      },
    },
    defaultVariants: { tone: "link", size: "inherit" },
  },
);

export type TextLinkProps = VariantProps<typeof textLinkStyles> & {
  href: string;
  /** Opens in a new tab and says so to screen readers. Never automatic. */
  external?: boolean;
  className?: string;
  children: ReactNode;
};

export async function TextLink({
  href,
  external = false,
  tone,
  size,
  className,
  children,
}: TextLinkProps) {
  const kind = hrefKind(href);
  if (kind === "invalid") {
    reportInvalidHref("TextLink", href);
    return <span className={className}>{children}</span>;
  }

  const classes = cn(textLinkStyles({ tone, size }), className);

  if (external) {
    const { ui } = await getDictionary();
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {children}
        <Glyph
          name="arrow-out"
          size="sm"
          className="ms-1 inline-block align-[-0.125em]"
        />
        <VisuallyHidden>{ui.opensInNewTab}</VisuallyHidden>
      </a>
    );
  }

  return kind === "internal" ? (
    <Link href={href} className={classes}>
      {children}
    </Link>
  ) : (
    <a href={href} className={classes}>
      {children}
    </a>
  );
}
