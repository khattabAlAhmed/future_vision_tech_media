import {
  BehanceLogoIcon,
  FacebookLogoIcon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
  TiktokLogoIcon,
  XLogoIcon,
  YoutubeLogoIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";

import { Icon } from "@/components/ui/icon";
import { textLinkStyles } from "@/components/ui/text-link";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { cn } from "@/lib/cn";

// The platforms the `socialLink` schema allows, each with its glyph and its
// own name (brand names are not translated).
const platforms: Record<string, { icon: PhosphorIcon; name: string }> = {
  instagram: { icon: InstagramLogoIcon, name: "Instagram" },
  x: { icon: XLogoIcon, name: "X" },
  linkedin: { icon: LinkedinLogoIcon, name: "LinkedIn" },
  youtube: { icon: YoutubeLogoIcon, name: "YouTube" },
  tiktok: { icon: TiktokLogoIcon, name: "TikTok" },
  facebook: { icon: FacebookLogoIcon, name: "Facebook" },
  behance: { icon: BehanceLogoIcon, name: "Behance" },
};

/**
 * The footer's social links (spec 0009, AC-13): `https` only, a known
 * platform only, each opening in a new tab. Renders nothing when none fit.
 */
export function SocialLinks({
  links,
  newTabLabel,
}: {
  links:
    | readonly { platform: string | null; url: string | null }[]
    | null
    | undefined;
  newTabLabel: string;
}) {
  const shown = (links ?? []).flatMap(({ platform, url }) => {
    const known = platform ? platforms[platform] : undefined;
    return known && url?.startsWith("https://") ? [{ ...known, url }] : [];
  });
  if (shown.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2">
      {shown.map(({ icon, name, url }) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              textLinkStyles({ tone: "ink", size: "small" }),
              "inline-flex min-h-11 items-center gap-2",
            )}
          >
            <Icon icon={icon} />
            {name}
            <VisuallyHidden>{` ${newTabLabel}`}</VisuallyHidden>
          </a>
        </li>
      ))}
    </ul>
  );
}
