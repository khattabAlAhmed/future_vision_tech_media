"use client";

import {
  BrandIcon,
  iconSizes,
  type IconName,
} from "@/components/brand/icons/brand-icon";
import {
  interfaceIcons,
  type InterfaceIcon,
} from "@/components/brand/icons/shapes";

// Client components for the same reason as piece-preview.tsx: the sheet
// shows each icon many times, and this way only its name travels beside the
// HTML, not every drawing again.

const isInterface = (name: IconName): name is InterfaceIcon =>
  interfaceIcons.some((icon) => icon === name);

const sizes = Object.keys(iconSizes) as (keyof typeof iconSizes)[];

/** One icon at each size it may be used at. */
export function IconSizes({ name }: { name: IconName }) {
  return sizes.map((size) =>
    isInterface(name) ? (
      <BrandIcon key={size} name={name} size={size} />
    ) : size === "xs" ? null : (
      <BrandIcon key={size} name={name} size={size} />
    ),
  );
}
