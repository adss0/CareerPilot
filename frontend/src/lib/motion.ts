// Small helpers for motion that CSS can't do alone.
import { useEffect, useState } from "react";

/** True for "reduce motion" (and where it can't be asked, so tests don't animate). */
export const reducedMotion = () =>
  typeof window.matchMedia !== "function" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const PANEL_EXIT_MS = 160; // matches .motion-panel-out in index.css

/** Keeps the last value on screen while its exit animation plays. */
export function useLeaving<T>(value: T | null, ms = PANEL_EXIT_MS) {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  const leaving = value === null && last !== null;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLast(null), reducedMotion() ? 0 : ms);
    return () => clearTimeout(timer);
  }, [leaving, ms]);
  return { shown: value ?? last, leaving };
}
