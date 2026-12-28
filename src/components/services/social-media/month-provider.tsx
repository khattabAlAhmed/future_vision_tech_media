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
  monthReducer,
  newMonth,
  type MonthAction,
  type MonthState,
} from "./month-state";

// The stage and the report show one month. A provider and not one shared
// store: a module's store would live on the server between visitors, and in
// the browser between pages.
const MonthContext = createContext<
  readonly [MonthState, Dispatch<MonthAction>] | null
>(null);

export function MonthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(monthReducer, newMonth);
  // Next.js keeps a page it leaves, hidden, with its state. Coming back is a
  // new page view, so the month starts again.
  useLayoutEffect(() => () => dispatch({ type: "restart" }), []);
  return <MonthContext value={[state, dispatch]}>{children}</MonthContext>;
}

export function useMonth() {
  const month = useContext(MonthContext);
  if (!month) throw new Error("MonthProvider is missing above this part.");
  return month;
}
