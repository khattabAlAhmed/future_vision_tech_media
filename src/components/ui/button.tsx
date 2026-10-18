import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { cn } from "@/lib/cn";
import { getDictionary } from "@/lib/i18n/dictionary";

import {
  buttonStyles,
  type ButtonSize,
  type ButtonVariant,
} from "./button-styles";
import { FacetLayer } from "./facet-layer";
import { Icon } from "./icon";
import { hrefKind, reportInvalidHref } from "./link-href";
import { VisuallyHidden } from "./visually-hidden";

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
