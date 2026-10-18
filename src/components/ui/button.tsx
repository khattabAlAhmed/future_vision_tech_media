import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { cn } from "@/lib/cn";
import { getDictionary } from "@/lib/i18n/dictionary";

import { FacetLayer } from "./facet-layer";
import { Icon } from "./icon";
import { hrefKind, reportInvalidHref } from "./link-href";
import { VisuallyHidden } from "./visually-hidden";

/**
 * The button look, exported so client components can style a React Aria
 * Button the same way. Pair it with a <FacetLayer /> child unless ghost.
 * The fill and border are the facet layer's custom properties; they read
 * the tone variables (`--accent`, not `--color-accent`), which follow a
 * light section, while the `--color-*` aliases resolve once at the root.
 */
export const buttonStyles = cva(
  [
    "relative isolate inline-flex items-center justify-center gap-2 font-sans font-semibold whitespace-nowrap select-none",
    "transition-colors duration-150",
    "disabled:cursor-not-allowed data-disabled:cursor-not-allowed",
    "disabled:text-ink-muted data-disabled:text-ink-muted",
  ],
  {
    variants: {
      variant: {
        primary: [
          "facet text-on-accent [--facet-border:var(--accent-edge)] [--facet-fill:var(--accent)]",
          "hover:text-surface hover:[--facet-border:var(--ink)] hover:[--facet-fill:var(--ink)]",
          "disabled:[--facet-border:var(--line-subtle)] disabled:[--facet-fill:transparent]",
          "data-disabled:[--facet-border:var(--line-subtle)] data-disabled:[--facet-fill:transparent]",
        ],
        secondary: [
          "facet text-ink [--facet-border:var(--line)]",
          "hover:[--facet-border:var(--ink)] hover:[--facet-fill:var(--surface-raised)]",
          "disabled:[--facet-border:var(--line-subtle)] disabled:[--facet-fill:transparent]",
          "data-disabled:[--facet-border:var(--line-subtle)] data-disabled:[--facet-fill:transparent]",
        ],
        ghost: [
          "text-ink decoration-1 underline-offset-[0.2em]",
          "hover:underline disabled:no-underline data-disabled:no-underline",
        ],
      },
      size: {
        sm: "min-h-11 px-4 text-small",
        md: "min-h-12 px-6 text-small",
        lg: "min-h-14 px-8 text-body",
      },
    },
    compoundVariants: [{ variant: "ghost", className: "px-2" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonVariant = NonNullable<
  VariantProps<typeof buttonStyles>["variant"]
>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonStyles>["size"]>;

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** An <Icon /> element. With `iconPosition="end"` and no icon, an arrow. */
  icon?: ReactElement;
  iconPosition?: "start" | "end";
  className?: string;
  children: ReactNode;
}

interface LinkButtonProps extends BaseProps {
  href: string;
  /** Opens in a new tab and says so to screen readers. Never automatic. */
  external?: boolean;
  type?: never;
  disabled?: never;
}

interface NativeButtonProps extends BaseProps {
  href?: undefined;
  external?: never;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export type ButtonProps = LinkButtonProps | NativeButtonProps;

export async function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    icon,
    iconPosition,
    className,
    children,
  } = props;

  const glyph =
    icon ??
    (iconPosition === "end" ? (
      <Icon icon={ArrowRightIcon} directional size="sm" />
    ) : null);
  const content = (
    <>
      {variant === "ghost" ? null : <FacetLayer />}
      {glyph && iconPosition !== "end" ? glyph : null}
      <span>{children}</span>
      {glyph && iconPosition === "end" ? glyph : null}
    </>
  );
  const classes = cn(buttonStyles({ variant, size }), className);

  if (props.href === undefined) {
    return (
      <button
        type={props.type ?? "button"}
        disabled={props.disabled}
        className={classes}
      >
        {content}
      </button>
    );
  }

  const kind = hrefKind(props.href);
  if (kind === "invalid") {
    reportInvalidHref("Button", props.href);
    return <span>{children}</span>;
  }

  if (props.external) {
    const { ui } = await getDictionary();
    return (
      <a
        href={props.href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {content}
        <VisuallyHidden>{ui.opensInNewTab}</VisuallyHidden>
      </a>
    );
  }

  return kind === "internal" ? (
    <Link href={props.href} className={classes}>
      {content}
    </Link>
  ) : (
    <a href={props.href} className={classes}>
      {content}
    </a>
  );
}
