// Asks before a click on another page throws away unsaved edits.
import { useEffect } from "react";
import { useBlocker } from "react-router-dom";

import { confirmLeave, hasUnsaved } from "@/lib/unsaved";

export function UnsavedGuard() {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname && hasUnsaved(),
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (confirmLeave()) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  return null;
}
