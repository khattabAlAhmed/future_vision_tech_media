import type { CSSProperties } from "react";

import { cn } from "@/lib/cn";

import { ICON_GRID } from "./shapes";
import {
  stateShapes,
  type StateIconName,
  type StatePart,
} from "./state-shapes";

// The state icons (spec 0021.2, AC-I8), beside the old state art until the
// rollout swaps them in. They keep what spec 0020.4 asks of them (AC-Y3 to
// AC-Y5): each still drawing says its state by itself, the motion follows
// the visitor's level (state-icons.css), and `ArtTrigger` starts and pauses
// it through `data-art-state`, as it does for the pictures.

const fills: Record<StatePart["tone"], string | undefined> = {
  face: undefined,
  shade: undefined,
  accent: "var(--icon-accent, currentColor)",
};

interface StateProps {
  className?: string;
}

function StateIcon({
  name,
  label,
  className,
}: StateProps & { name: StateIconName; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${ICON_GRID} ${ICON_GRID}`}
      width={48}
      height={48}
      fill="currentColor"
      data-art={`icon-${name}`}
      data-art-state="rest"
      data-state-icon={name}
      className={cn("state-icon shrink-0", className)}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true, focusable: false })}
    >
      {stateShapes[name].map(({ part, tone, d, order }, i) => (
        <path
          key={i}
          d={d}
          fill={fills[tone]}
          fillOpacity={tone === "shade" ? 0.55 : undefined}
          data-part={part}
          style={
            order === undefined
              ? undefined
              : ({ "--i": order } as CSSProperties)
          }
        />
      ))}
    </svg>
  );
}

/** Beside the submit button while the form is on its way. Decoration. */
export const SendingIcon = ({ className }: StateProps) => (
  <StateIcon name="sending" className={cn("size-12", className)} />
);

/** The confirmation's picture: it says the request was sent, so it is named. */
export const SentIcon = ({
  className,
  label,
}: StateProps & { label: string }) => (
  <StateIcon name="sent" label={label} className={cn("size-28", className)} />
);

/** Beside the error text when sending failed. Decoration. */
export const FailedIcon = ({ className }: StateProps) => (
  <StateIcon name="failed" className={cn("size-14", className)} />
);

/** While something loads, beside the loading text its caller shows. */
export const LoaderIcon = ({ className }: StateProps) => (
  <StateIcon name="loader" className={cn("size-12", className)} />
);

export const assistantStates = [
  "idle",
  "listening",
  "thinking",
  "speaking",
] as const;
export type AssistantState = (typeof assistantStates)[number];

/** The assistant's face, for feature 23. Decoration unless its caller names it. */
export const AssistantIcon = ({
  state,
  label,
  className,
}: StateProps & { state: AssistantState; label?: string }) => (
  <StateIcon
    name={`assistant-${state}`}
    label={label}
    className={cn("size-24", className)}
  />
);
