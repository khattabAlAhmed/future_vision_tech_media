"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useMounted } from "@/components/motion/use-motion-level";
import type { WorldStep } from "@/components/worlds/types";

import { startGate } from "./gate-engine";

/** The stages, and the gate beside them. A press goes to a stage. */
export function StepsLive({
  steps,
  children,
}: {
  steps: readonly WorldStep[];
  /** The film gate. */
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const gate = useRef<ReturnType<typeof startGate> | null>(null);
  const [now, setNow] = useState(0);
  const isReady = useMounted();

  useEffect(() => {
    if (!root.current) return;
    const own = startGate(root.current, setNow);
    gate.current = own;
    return () => {
      own.stop();
      gate.current = null;
      setNow(0);
    };
  }, [steps.length]);

  return (
    <div ref={root} className="vp-stages">
      <div className="vp-hold">{children}</div>
      <ol className="vp-list">
        {steps.map(({ key, title, text }, i) => (
          <li
            key={key}
            data-on={i === now || undefined}
            aria-current={(isReady && i === now && "step") || undefined}
            onClick={() => gate.current?.show(i)}
          >
            <b aria-hidden="true">{i + 1}</b>
            <div>
              {/* Without code there is nothing to press. */}
              <h3>
                {isReady ? <button type="button">{title}</button> : title}
              </h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
