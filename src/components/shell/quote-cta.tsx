import { WhatsappLogoIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Glyph } from "@/components/brand/glyph";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Icon } from "@/components/ui/icon";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { cn } from "@/lib/cn";
import type { CtaTarget } from "@/lib/nav/nav";

/** The header's "request a quote" button (spec 0009, AC-7). Never a price. */
export function QuoteButton({
  target,
  label,
  className,
}: {
  target: CtaTarget;
  label: string;
  className?: string;
}) {
  return (
    <Button
      href={target.href}
      external={target.kind === "whatsapp"}
      size="sm"
      className={className}
    >
      {label}
    </Button>
  );
}

/** The same action as an icon button, for the compact header below `lg`. */
export function QuoteIconButton({
  target,
  label,
  newTabLabel,
  className,
}: {
  target: CtaTarget;
  label: string;
  newTabLabel: string;
  className?: string;
}) {
  const classes = cn(buttonStyles({ size: "sm" }), "size-11 px-0", className);
  const content = (
    <>
      <FacetLayer />
      {target.kind === "whatsapp" ? (
        <Icon icon={WhatsappLogoIcon} />
      ) : (
        <Glyph name="chat" />
      )}
      <VisuallyHidden>{label}</VisuallyHidden>
    </>
  );

  return target.kind === "whatsapp" ? (
    <a
      href={target.href}
      target="_blank"
      rel="noopener noreferrer"
      className={classes}
    >
      {content}
      <VisuallyHidden>{` ${newTabLabel}`}</VisuallyHidden>
    </a>
  ) : (
    <Link href={target.href} className={classes}>
      {content}
    </Link>
  );
}
