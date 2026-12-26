import { useRef, type PointerEvent } from "react";

import { useMounted } from "@/components/motion/use-motion-level";

import { PictureFiles } from "../shared/picture-files";
import { keyAngle, nearestRole, pointAngle } from "./key";
import { roles, type Machine, type Role } from "./machine-state";
import { withVars } from "./parts";
import { consolePictures } from "./pictures";
import type { MachineWords } from "./words";

/** A press that moves less than this is a press, and turns the key by one. */
const steady = 5;

/**
 * The desk of the machine (spec 0023.5): the big button, the lock with its
 * three names, and the slot the sheet comes out of. The lock can be turned by
 * hand; the names around it are the same choice as buttons.
 */
export function Console({
  machine,
  isRtl,
  words,
  onEnter,
  onRole,
  onPrint,
}: {
  machine: Machine;
  isRtl: boolean;
  words: MachineWords;
  onEnter: () => void;
  onRole: (role: Role) => void;
  onPrint: () => void;
}) {
  const isMounted = useMounted();
  const hold = useRef<{ x: number; y: number; angle: number | null } | null>(
    null,
  );
  const { role, isPaperOut } = machine;
  const own = words.fields[machine.field];
  const { lock, key, button, slot } = consolePictures;

  /** Follows the hand without React, and rests where React has it. */
  function turn(target: HTMLElement, angle: number, isHeld: boolean) {
    const held = target.querySelector<HTMLElement>(".cs-key");
    held?.style.setProperty("--a", angle.toFixed(1));
    held?.toggleAttribute("data-held", isHeld);
  }
  function onDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    hold.current = { x: event.clientX, y: event.clientY, angle: null };
  }
  function onMove(event: PointerEvent<HTMLDivElement>) {
    const from = hold.current;
    if (!from) return;
    const { clientX: x, clientY: y, currentTarget } = event;
    if (from.angle === null && Math.hypot(x - from.x, y - from.y) < steady)
      return;
    from.angle = pointAngle(currentTarget.getBoundingClientRect(), x, y);
    turn(currentTarget, from.angle, true);
  }
  function onUp({ type, currentTarget }: PointerEvent<HTMLDivElement>) {
    const from = hold.current;
    if (!from) return;
    hold.current = null;
    const next =
      type === "pointercancel"
        ? role
        : from.angle === null
          ? (roles[(role + 1) % roles.length] ?? role)
          : nearestRole(from.angle, isRtl);
    turn(currentTarget, keyAngle(next, isRtl), false);
    if (next !== role) onRole(next);
  }

  return (
    <div className="cs-con">
      <button type="button" className="cs-go" onClick={onEnter}>
        <i>
          <PictureFiles picture={button.up} alt="" when="now" />
          <PictureFiles picture={button.down} alt="" when="now" />
        </i>
        <span>{own.event}</span>
      </button>
      <fieldset className="cs-roles">
        <legend className="sr-only">{words.role}</legend>
        <div
          className="cs-lock"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <PictureFiles picture={lock} alt="" when="now" />
          <span
            className="cs-key"
            style={withVars({ "--a": keyAngle(role, isRtl) })}
          >
            <PictureFiles picture={key} alt="" when="now" />
          </span>
        </div>
        {roles.map((one) => (
          <label key={one}>
            <input
              type="radio"
              name="cs-role"
              autoComplete="off"
              checked={one === role}
              onChange={() => onRole(one)}
            />
            <span>{own.roles[one]}</span>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="cs-print"
        aria-haspopup="dialog"
        aria-expanded={isMounted ? isPaperOut : undefined}
        onClick={onPrint}
      >
        <span>{words.print}</span>
        <PictureFiles picture={slot} alt="" when="now" />
      </button>
    </div>
  );
}
