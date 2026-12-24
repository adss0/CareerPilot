// Coming back to a list with a job still open: scroll its row into view, once.
// Put the ref on the list, and data-job={id} on each row.
import { useEffect, useRef } from "react";

export function useScrollBack<T extends HTMLElement>(openId: string | number | null, rows: number) {
  const listRef = useRef<T>(null);
  const returnTo = useRef(openId);
  useEffect(() => {
    if (returnTo.current === null || rows === 0) return;
    const wanted = String(returnTo.current);
    const all = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-job]") ?? []);
    all.find((row) => row.dataset.job === wanted)?.scrollIntoView({ block: "center" });
    returnTo.current = null;
  }, [rows]);
  return listRef;
}
