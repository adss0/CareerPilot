// Which forms have unsaved edits, so leaving the page can ask first (see app/UnsavedGuard).
import { useEffect } from "react";

const unsaved = new Set<symbol>();

export function useUnsaved(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const form = Symbol();
    unsaved.add(form);
    // Closing the window or reloading asks too.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      unsaved.delete(form);
      window.removeEventListener("beforeunload", warn);
    };
  }, [isDirty]);
}

export const hasUnsaved = () => unsaved.size > 0;

export const confirmLeave = () =>
  window.confirm("You have unsaved changes on this page. Leave without saving them?");
