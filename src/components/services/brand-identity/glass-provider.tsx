"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";

import {
  firstGlass,
  glassReducer,
  type GlassAction,
  type GlassState,
} from "./glass-state";

// The room, the band under it and the files read one identity. A provider and
// not one shared store: a module's store would live on the server between
// visitors, and in the browser between pages.
const GlassContext = createContext<
  readonly [GlassState, Dispatch<GlassAction>] | null
>(null);

export function GlassProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(glassReducer, firstGlass);
  // Next.js keeps a page it leaves, hidden, with its state. Coming back is a
  // new page view, so it starts from the first window again.
  useLayoutEffect(() => () => dispatch({ type: "reset" }), []);
  return <GlassContext value={[state, dispatch]}>{children}</GlassContext>;
}

export function useGlass() {
  const glass = useContext(GlassContext);
  if (!glass) throw new Error("GlassProvider is missing above this part.");
  return glass;
}
