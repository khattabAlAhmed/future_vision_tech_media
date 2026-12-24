"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { ControlIcon } from "@/components/brand/icons/control-icon";
import { useLevel } from "@/components/motion/use-motion-level";
import { whenIdleAfterLoad } from "@/components/motion/when-idle";
import { FacetLayer } from "@/components/ui/facet-layer";
import type { Direction } from "@/lib/i18n/editions";

import { watchDive } from "./dive";
import type { Live } from "./live";
import type { WorldName } from "./pieces";

export interface LandmarkCanvasProps {
  world: WorldName;
  dir: Direction;
  /** Each place's name and region, in the world's own order. */
  places: readonly { key: string; name: string; region: string }[];
  text: { places: string; pause: string; play: string };
  /** What the eye opens onto. Without it, the page itself. */
  film?: ReactNode;
}

/**
 * The live half of the landmark hero (spec 0022), at the `full` motion level
 * only. The first render matches the server (nothing); at `light` and `still`
 * no scene code loads. Leaving `full` unmounts it, which stops the scene,
 * frees the graphics memory and leaves the still picture.
 */
export function LandmarkCanvas(props: LandmarkCanvasProps) {
  return useLevel() === "full" ? <FullHero {...props} /> : null;
}

function FullHero({ world, dir, places, text, film }: LandmarkCanvasProps) {
  const [state, setState] = useState<"loading" | "live" | "failed">("loading");
  const [isPaused, setIsPaused] = useState(false);
  const [isFilmNear, setIsFilmNear] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const live = useRef<Live | null>(null);
  const dive = useRef(0);

  useEffect(() => {
    const hero = endRef.current?.closest<HTMLElement>("[data-landmark-hero]");
    if (!hero) return;
    return watchDive(hero, (look, isLeaving) => {
      dive.current = look.dive;
      live.current?.setDive(look.dive);
      // The clip starts to download only on the way to it.
      if (!isLeaving && look.dive > 0.4) setIsFilmNear(true);
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let isCancelled = false;
    const fail = () => {
      live.current = null;
      setState("failed");
    };
    // Its own chunk, on idle after load (spec 0005, AC-7).
    const cancelIdle = whenIdleAfterLoad(() => {
      import("./live")
        .then(({ startLive }) => {
          if (isCancelled) return;
          live.current = startLive(canvas, {
            world,
            dir,
            labels: () => labels.current,
            onReady: () => setState("live"),
            onEnd: fail,
          });
          live.current?.setDive(dive.current);
          // No WebGL2: the picture stays, and nothing is said.
          if (!live.current) fail();
        })
        .catch((error: unknown) => {
          if (isCancelled) return;
          console.error("[hero] The live scene failed to load.", error);
          fail();
        });
    });
    return () => {
      isCancelled = true;
      cancelIdle();
      live.current?.stop();
      live.current = null;
    };
  }, [world, dir]);

  return (
    <>
      {state === "failed" ? null : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-scene={state}
          className="landmark-canvas"
        />
      )}
      <div ref={endRef} data-hero-end className="landmark-end">
        {film && isFilmNear ? film : null}
      </div>
      {state === "live" ? (
        <>
          <div
            role="group"
            aria-label={text.places}
            className="landmark-labels"
          >
            {places.map(({ key, name, region }, index) => (
              <button
                key={key}
                type="button"
                ref={(button) => {
                  labels.current[index] = button;
                }}
                onClick={() => live.current?.wake(index)}
                onFocus={() => live.current?.point(index)}
                onBlur={() => live.current?.point(-1)}
                className="landmark-label facet facet-sm absolute isolate text-start text-small font-semibold text-ink [--facet-border:var(--line)] [--facet-fill:var(--surface)]"
              >
                <FacetLayer />
                {name}
                <span className="block text-caption font-normal text-ink-muted">
                  <span className="sr-only">, </span>
                  {region}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              live.current?.setPaused(!isPaused);
              setIsPaused(!isPaused);
            }}
            aria-label={isPaused ? text.play : text.pause}
            className="landmark-pause facet facet-sm absolute isolate flex size-11 cursor-pointer items-center justify-center text-ink [--facet-border:var(--line)] [--facet-fill:var(--surface)] hover:[--facet-border:var(--ink)]"
          >
            <FacetLayer />
            <ControlIcon name={isPaused ? "play" : "pause"} />
          </button>
        </>
      ) : null}
    </>
  );
}
