import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Eyebrow } from "./heading";
import { hrefKind, reportInvalidHref } from "./link-href";

export interface CardProps {
  /** Makes the whole card clickable through its title link. */
  href?: string;
  /** Usually a <MediaFrame facet />. */
  media?: ReactElement;
  title: ReactNode;
  eyebrow?: string;
  headingLevel?: 2 | 3 | 4;
  className?: string;
  children?: ReactNode;
}

/**
 * A work or service teaser. The title is the one real link, stretched over
 * the card by a pseudo element, so the rest stays readable text. The card
 * shows the focus ring when its link has it, and never clips it.
 */
export function Card({
  href,
  media,
  title,
  eyebrow,
  headingLevel = 3,
  className,
  children,
}: CardProps) {
  const Title = `h${headingLevel}` as const;
  const kind = href === undefined ? null : hrefKind(href);
  if (href !== undefined && kind === "invalid") reportInvalidHref("Card", href);
  const linked = href !== undefined && kind !== "invalid";

  const linkClass =
    "outline-none after:absolute after:inset-0 after:content-[''] group-hover:underline decoration-1 underline-offset-[0.2em]";

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-5",
        linked &&
          "outline-offset-4 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus has-[a:focus-visible]:outline-solid",
        className,
      )}
    >
      {media}
      <div className="flex flex-col gap-3">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <Title className="font-sans text-heading-3 text-balance text-ink">
          {linked && kind === "internal" ? (
            <Link href={href} className={linkClass}>
              {title}
            </Link>
          ) : linked ? (
            <a href={href} className={linkClass}>
              {title}
            </a>
          ) : (
            title
          )}
        </Title>
        {children ? (
          <div className="text-body text-ink-muted">{children}</div>
        ) : null}
      </div>
    </article>
  );
}
