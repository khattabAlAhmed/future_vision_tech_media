import {
  CaretDownIcon,
  ListIcon,
  MoonIcon,
  SunIcon,
  WhatsappLogoIcon,
} from "@phosphor-icons/react/ssr";

import { Glyph } from "@/components/brand/glyph";
import { LogoMark } from "@/components/brand/logo-mark";
import { spriteId } from "@/components/ui/sprite";

/**
 * The shell's logo and icons, drawn once and shown with `SpriteIcon` (spec 0010,
 * R-5). First in the header, so an icon is never waiting for its drawing.
 * Every drawing sits at the size it is used at.
 *
 * It also holds the filter that blurs the door previews' placeholder, the
 * same one next/image writes into each image (`.blur-preview`, globals.css).
 */
export function ShellSprite({ whatsapp = false }: { whatsapp?: boolean }) {
  return (
    <svg aria-hidden="true" data-sprite="" className="absolute size-0">
      <defs>
        <LogoMark svgId={spriteId("logo")} />
        <Glyph id={spriteId("built")} name="built" />
        <Glyph id={spriteId("seen")} name="seen" />
        {whatsapp ? (
          <WhatsappLogoIcon id={spriteId("whatsapp")} size={20} />
        ) : (
          <Glyph id={spriteId("chat")} name="chat" />
        )}
        {/* Mirrored in RTL where it is used, not here. */}
        <Glyph id={spriteId("arrow-out")} name="arrow-out" mirror={false} />
        <CaretDownIcon id={spriteId("caret")} size={16} />
        <ListIcon id={spriteId("list")} size={24} />
        <SunIcon id={spriteId("sun")} size={20} />
        <MoonIcon id={spriteId("moon")} size={20} />
        <filter
          id="fv-blur"
          x="0"
          y="0"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="20" />
          <feColorMatrix
            values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 100 -1"
            result="s"
          />
          <feFlood />
          <feComposite operator="out" in="s" />
          <feComposite in2="SourceGraphic" />
          <feGaussianBlur stdDeviation="20" />
        </filter>
      </defs>
    </svg>
  );
}
