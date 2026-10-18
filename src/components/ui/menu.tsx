"use client";

import type { ReactElement } from "react";
import {
  Menu as AriaMenu,
  MenuItem,
  MenuTrigger,
  Popover,
} from "react-aria-components";

import { useTone } from "./use-tone";

export interface MenuProps {
  /** A <TriggerButton>. Enter, Space or the down arrow opens the menu. */
  trigger: ReactElement;
  /** The menu's accessible name. */
  label: string;
  /** Items with `href` navigate through the RouterProvider in UiProvider. */
  items: { id: string; label: string; href?: string }[];
}

export function Menu({ trigger, label, items }: MenuProps) {
  const { ref, tone, update } = useTone<HTMLSpanElement>();

  return (
    <span ref={ref} className="contents">
      <MenuTrigger onOpenChange={update}>
        {trigger}
        <Popover
          placement="bottom start"
          offset={4}
          data-tone={tone}
          className="min-w-(--trigger-width) border border-line bg-surface-raised text-ink"
        >
          <AriaMenu
            aria-label={label}
            items={items}
            className="py-2 outline-none"
          >
            {(item) => (
              <MenuItem
                id={item.id}
                href={item.href}
                textValue={item.label}
                className="flex min-h-11 cursor-pointer items-center px-4 py-2 text-body text-ink outline-none data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-focus data-focus-visible:outline-solid data-focused:bg-surface"
              >
                {item.label}
              </MenuItem>
            )}
          </AriaMenu>
        </Popover>
      </MenuTrigger>
    </span>
  );
}
