"use client";

import { useEffect, type ReactElement, type ReactNode } from "react";
import {
  Button,
  Dialog as AriaDialog,
  DialogTrigger,
  Heading,
  Modal,
  ModalOverlay,
} from "react-aria-components";

import { ControlIcon } from "@/components/brand/icons/control-icon";
import { cn } from "@/lib/cn";

import { useUiText } from "./ui-provider";

export interface DialogProps {
  /** A <TriggerButton>: overlays need a React Aria button to open them. */
  trigger?: ReactElement;
  /** Controlled mode, for an owner that opens it itself (the site menu sheet). */
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  title: string;
  /** `sheet` is pinned to the inline end edge (the left edge in RTL). */
  variant?: "modal" | "sheet";
  children: ReactNode;
}

export interface MediaDialogProps {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** While true, Escape is left to the browser (it exits fullscreen first). */
  isKeyboardDismissDisabled?: boolean;
  /** The close button's name; defaults to the shared "Close". */
  closeLabel?: string;
  children: ReactNode;
}

const closeButtonClass =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center border border-line text-ink transition-colors duration-150 hover:border-ink";

/**
 * Focus moves in on open, stays inside, and returns to the trigger. Escape,
 * the close button and a click outside close it.
 */
export function Dialog({
  trigger,
  isOpen,
  onOpenChange,
  title,
  variant = "modal",
  children,
}: DialogProps) {
  const { close: closeLabel } = useUiText();

  const overlay = (
    <ModalOverlay
      {...(trigger ? {} : { isOpen, onOpenChange })}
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
                  className={closeButtonClass}
                >
                  <ControlIcon name="close" />
                </Button>
              </div>
              <div className="text-body text-ink-muted">{children}</div>
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );

  return trigger ? (
    <DialogTrigger>
      {trigger}
      {overlay}
    </DialogTrigger>
  ) : (
    overlay
  );
}

/**
 * The `media` size (spec 0007, AC-11): a wide 16/9 stage for a video,
 * opened by its owner (`isOpen`), with no prose padding or text wrapper. A
 * click outside never closes it, so a stray tap can't end playback; the
 * close button and Escape do.
 */
export function MediaDialog({
  title,
  isOpen,
  onOpenChange,
  isKeyboardDismissDisabled = false,
  closeLabel,
  children,
}: MediaDialogProps) {
  const { close: sharedClose } = useUiText();

  // A click on the backdrop can leave focus on <body>, outside the dialog,
  // where React Aria never sees Escape. Catch that one case here.
  useEffect(() => {
    if (!isOpen || isKeyboardDismissDisabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const active = document.activeElement;
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        (active === null || active === document.body)
      ) {
        onOpenChange(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isKeyboardDismissDisabled, onOpenChange]);

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={false}
      isKeyboardDismissDisabled={isKeyboardDismissDisabled}
      className="ui-overlay fixed inset-0 z-50 flex items-center justify-center bg-(--scrim) p-2 sm:p-4"
    >
      <Modal className="ui-modal w-full max-w-[min(100%,calc((100dvh-9rem)*16/9))] border border-line-subtle bg-surface-raised text-ink outline-none">
        <AriaDialog className="flex flex-col outline-none">
          {({ close }) => (
            <>
              <div className="flex items-center justify-between gap-4 p-3 ps-4">
                <Heading
                  slot="title"
                  className="font-display text-heading-3 text-balance"
                >
                  {title}
                </Heading>
                <Button
                  onPress={close}
                  aria-label={closeLabel ?? sharedClose}
                  className={closeButtonClass}
                >
                  <ControlIcon name="close" />
                </Button>
              </div>
              {children}
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
