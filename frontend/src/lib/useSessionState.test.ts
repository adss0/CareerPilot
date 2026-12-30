import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { useSessionState } from "./useSessionState";

it("remembers the value after leaving the page, and survives unreadable storage", () => {
  const first = renderHook(() => useSessionState("tracker.search", ""));
  act(() => first.result.current[1]("acme"));
  first.unmount();
  expect(renderHook(() => useSessionState("tracker.search", "")).result.current[0]).toBe("acme");

  sessionStorage.setItem("careerpilot.tracker.search", "{broken");
  expect(renderHook(() => useSessionState("tracker.search", "")).result.current[0]).toBe("");
});
