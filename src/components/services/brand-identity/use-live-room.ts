import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

import { readLevel } from "@/components/motion/motion-store";
import { useLevel } from "@/components/motion/use-motion-level";
import { whenIdleAfterLoad } from "@/components/motion/when-idle";
import type { Locale } from "@/lib/i18n/editions";

import type { Group, Identity } from "./glass";
import type { WindowName } from "./pictures";
import { openRoom, type Room } from "./room-engine";
import { phoneScreen, watchAwake } from "./screen";

/** The canvas is never finer than this: the light has no small detail. */
const finest = 1.5;
/** The light comes in only for a visitor who has just come in themselves. */
const entrance = 1700;
/** A lost picture mostly comes back at once. After this it is given up. */
const givenUp = 2000;

const subscribePhone = (listener: () => void) => {
  const query = matchMedia(phoneScreen);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const useIsPhone = () =>
  useSyncExternalStore(
    subscribePhone,
    () => matchMedia(phoneScreen).matches,
    () => false,
  );

/**
 * Opens the live picture over the still one, and closes it again (AC-B5). At
 * `full` it opens by itself, once the page has nothing better to do. On a weak
 * device or a slow line it waits for `open`, the first touch of the window.
 */
export function useLiveRoom(
  box: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  identity: Identity,
  locale: Locale,
  trade: string,
) {
  const room = useRef<Room | null>(null);
  const [isWanted, setIsWanted] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [isStill, setIsStill] = useState(false);
  const [restored, setRestored] = useState(0);
  const isFull = useLevel() === "full";
  const isPhone = useIsPhone();
  const open = useCallback(() => setIsWanted(true), []);
  const light = useCallback(
    (group: Group | null) => room.current?.light(group),
    [],
  );
  const lean = useCallback(
    (x: number, y: number) => room.current?.lean(x, y),
    [],
  );
  const prepare = useCallback(
    (shape: WindowName) => room.current?.prepare(shape),
    [],
  );

  // The room asks for these when it opens, which may be later.
  const latest = useRef(identity);
  useLayoutEffect(() => {
    latest.current = identity;
    room.current?.show(identity);
  }, [identity]);

  useEffect(() => {
    if (!isFull || !box.current) return;
    let cancel = () => {};
    const unwatch = watchAwake(box.current, (isAwake) => {
      cancel();
      if (isAwake) cancel = whenIdleAfterLoad(open);
    });
    return () => {
      unwatch();
      cancel();
    };
  }, [isFull, box, open]);

  useEffect(() => {
    const [frame, surface] = [box.current, canvas.current];
    if (!isWanted || !frame || !surface) return;
    const closing = new AbortController();
    const size = () => {
      const fine = Math.min(devicePixelRatio || 1, finest);
      return [
        Math.round(frame.clientWidth * fine),
        Math.round(frame.clientHeight * fine),
      ] as const;
    };
    const resized = new ResizeObserver(() => room.current?.resize());
    let unwatch = () => {};
    let waiting: ReturnType<typeof setTimeout> | undefined;

    openRoom({
      canvas: surface,
      view: isPhone ? "phone" : "wide",
      identity: latest.current,
      words: {
        language: locale,
        trade,
        font: getComputedStyle(surface).fontFamily,
      },
      level: readLevel,
      size,
      onLost: () => {
        setIsLive(false);
        waiting = setTimeout(() => setIsStill(true), givenUp);
      },
      // A canvas keeps its lost program, so a new one takes its place.
      onRestored: () => setRestored((count) => count + 1),
      signal: closing.signal,
    }).then(
      (opened) => {
        if (closing.signal.aborted) return opened?.close();
        if (!opened) return setIsStill(true);
        room.current = opened;
        opened.show(latest.current);
        unwatch = watchAwake(frame, opened.setAwake);
        resized.observe(frame);
        if (readLevel() === "full" && performance.now() < entrance)
          opened.rise();
        setIsLive(true);
      },
      (error: unknown) => {
        if (closing.signal.aborted) return;
        setIsStill(true);
        console.warn("The still picture of the room stays.", error);
      },
    );
    return () => {
      closing.abort();
      clearTimeout(waiting);
      unwatch();
      resized.disconnect();
      room.current?.close();
      room.current = null;
      setIsLive(false);
      setIsStill(false);
    };
  }, [isWanted, isPhone, restored, locale, trade, box, canvas]);

  // Next.js keeps a page it leaves, hidden, with its state.
  useLayoutEffect(() => () => setIsWanted(false), []);

  return {
    isLive,
    /** The picture cannot open here, or was lost and did not come back. */
    isStill,
    open,
    light,
    lean,
    prepare,
    /** A new canvas for every opening. */
    canvasKey: `${isPhone}-${restored}`,
  };
}
