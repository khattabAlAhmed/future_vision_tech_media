"use client";

import { XIcon } from "@phosphor-icons/react";
import type { ReactElement, ReactNode } from "react";
import {
  Button,
  Dialog as AriaDialog,
  DialogTrigger,
  Heading,
  Modal,
  ModalOverlay,
} from "react-aria-components";

import { cn } from "@/lib/cn";

import { useUiText } from "./ui-provider";

export interface DialogProps {
  /** A <TriggerButton>: overlays need a React Aria button to open them. */
  trigger: ReactElement;
  title: string;
  /** `sheet` is pinned to the inline end edge (the left edge in RTL). */
  variant?: "modal" | "sheet";
  children: ReactNode;
}

/**
 * Focus moves in on open, stays inside, and returns to the trigger. Escape,
 * the close button and a click outside close it.
 */
export function Dialog({
  trigger,
  title,
  variant = "modal",
  children,
}: DialogProps) {
  const { close: closeLabel } = useUiText();

  return (
    <DialogTrigger>
      {trigger}
      <ModalOverlay
        isDismissable
        className={cn(
          "ui-overlay fixed inset-0 z-50 bg-(--scrim)",
          variant === "modal" && "flex items-center justify-center p-4",
        )}
      >
        <Modal
          className={cn(
            "border-line-subtle bg-surface-raised text-ink outline-none",
            variant === "modal"
              ? "ui-modal max-h-[calc(100dvh-2rem)] w-full max-w-(--container-prose) overflow-y-auto border"
              : "ui-sheet fixed inset-y-0 end-0 h-dvh w-[min(24rem,100vw)] overflow-y-auto border-s max-[480px]:w-full",
          )}
        >
          <AriaDialog className="flex flex-col gap-6 p-6 outline-none md:p-8">
            {({ close }) => (
              <>
                <div className="flex items-start justify-between gap-6">
                  <Heading
                    slot="title"
                    className="font-display text-heading-2 text-balance"
                  >
                    {title}
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label={closeLabel}
                    className="flex size-11 shrink-0 cursor-pointer items-center justify-center border border-line text-ink transition-colors duration-150 hover:border-ink"
                  >
                    <XIcon size={20} aria-hidden="true" />
                  </Button>
                </div>
                <div className="text-body text-ink-muted">{children}</div>
              </>
            )}
          </AriaDialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
