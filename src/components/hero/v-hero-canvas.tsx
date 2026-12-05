"use client";

import { useEffect, useRef, useState } from "react";

import { useLevel } from "@/components/motion/use-motion-level";
import { whenIdleAfterLoad } from "@/components/motion/when-idle";

/**
 * The 3D V over the hero's static poster (spec 0012), at the `full` motion
 * level only. The first render matches the server (nothing); at `light` and
 * `still` no 3D byte loads. Leaving `full` unmounts the canvas, which stops
 * the scene and frees the GPU.
 */
export function VHeroCanvas() {
  const level = useLevel();
  // Remounts after a lost context only through a new visit at full.
  const [failed, setFailed] = useState(false);
  if (level !== "full" || failed) return null;
  return <SceneCanvas onFail={() => setFailed(true)} />;
}

function SceneCanvas({ onFail }: { onFail: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [live, setLive] = useState(false);
  const onFailRef = useRef(onFail);

  useEffect(() => {
    onFailRef.current = onFail;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let stop: (() => void) | null = null;

    // The scene is its own chunk, fetched on idle after load (spec 0005,
    // AC-7), or at once on idle when the visitor switches to Full later.
    const cancelIdle = whenIdleAfterLoad(() => {
      import("./v3d/scene")
        .then(({ startScene }) => {
          if (cancelled) return;
          stop = startScene(canvas, {
            onReady: () => setLive(true),
            onLost: () => {
              stop = null;
              setLive(false);
              onFailRef.current();
            },
          });
          // No WebGL2: the static V stays, and nothing is said.
          if (!stop) onFailRef.current();
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          console.error("[hero] The 3D V failed to load.", error);
          onFailRef.current();
        });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      stop?.();
      stop = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-v3d={live ? "live" : "loading"}
      className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-(--motion-duration-reveal) ease-(--motion-ease-out) data-[v3d=live]:opacity-100"
    />
  );
}
