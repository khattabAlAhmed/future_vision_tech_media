"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type { Locale } from "@/lib/i18n/editions";

import {
  createPageState,
  type PageSnapshot,
  type PageState,
} from "./page-state";

// A provider and not one shared store: a module's store would live on the
// server between visitors, and in the browser between pages.
const PageStateContext = createContext<PageState | null>(null);

interface PageStateProviderProps {
  /** The service's title in both languages, clean of stega. */
  titles: Readonly<Record<Locale, string>>;
  children: ReactNode;
}

export function PageStateProvider({
  titles: { ar, en },
  children,
}: PageStateProviderProps) {
  const [held, setHeld] = useState(() => ({
    ar,
    en,
    state: createPageState({ ar, en }),
  }));
  let { state } = held;
  // An editor changed the real title while the page is open (draft mode).
  if (held.ar !== ar || held.en !== en) {
    state = createPageState({ ar, en });
    setHeld({ ar, en, state });
  }

  // Next.js keeps a page it leaves, hidden, with its state. Coming back is a
  // new page view, so it starts from the real text again.
  useLayoutEffect(() => () => state.reset(), [state]);

  return <PageStateContext value={state}>{children}</PageStateContext>;
}

/** The store itself. Its functions never change, so they are safe to pass on. */
export function usePageActions(): PageState {
  const state = useContext(PageStateContext);
  if (!state) throw new Error("PageStateProvider is missing above this part.");
  return state;
}

/** What the page shows now. On the server and in hydration, the real text. */
export function usePageState(): PageSnapshot {
  const { subscribe, getSnapshot, getServerSnapshot } = usePageActions();
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
