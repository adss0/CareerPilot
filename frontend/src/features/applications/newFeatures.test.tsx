import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Toaster } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { celebrate } from "@/components/celebrate";
import { Celebration } from "@/components/Celebration";
import { StagesTable } from "@/features/tracker/StagesCell";

import { AppliedOn } from "./AppliedOn";
import { toastDeleted } from "./deleteToast";

afterEach(() => vi.restoreAllMocks());

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

describe("Applied on", () => {
  it("saves a date once you leave the box, not a future one, and can be cleared", () => {
    const save = vi.fn();
    const { rerender } = render(<AppliedOn value={null} onSave={save} />);
    expect(screen.getByText("Not recorded")).toBeInTheDocument();
    const box = screen.getByLabelText(/Applied on/);
    fireEvent.change(box, { target: { value: "2025-10-05" } });
    expect(save).not.toHaveBeenCalled();
    fireEvent.blur(box);
    expect(save).toHaveBeenCalledWith("2025-10-05T12:00:00Z");

    fireEvent.change(box, { target: { value: "2999-01-01" } });
    fireEvent.blur(box);
    expect(save).toHaveBeenCalledTimes(1);

    rerender(<AppliedOn value="2025-10-05T12:00:00" onSave={save} />);
    fireEvent.change(box, { target: { value: "" } });
    fireEvent.blur(box);
    expect(save).toHaveBeenLastCalledWith(null);
  });
});

describe("Undo after deleting", () => {
  it("restores that job from the recycle bin", async () => {
    const sent: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      sent.push(`${init?.method ?? "GET"} ${String(input)}`);
      return String(input).endsWith("/bin")
        ? json([
            { id: 8, original_id: 3 },
            { id: 9, original_id: 4 },
          ])
        : json({});
    });
    const refresh = vi.fn();
    render(<Toaster />);
    act(() => toastDeleted(4, "Developer at Acme", refresh));
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(sent).toEqual(["GET /api/bin", "POST /api/bin/9/restore"]);
  });
});

describe("Celebration", () => {
  it("shows, then clears itself away", () => {
    vi.useFakeTimers();
    render(<Celebration />);
    act(() => void celebrate("Applied!"));
    expect(screen.getByText("Applied!")).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.queryByText("Applied!")).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe("A test's time", () => {
  it("can be added beside its due date, and shows in the table", () => {
    const change = vi.fn();
    const test = { kind: "online_test", done_on: null, result: "upcoming", note: "" } as const;
    const dated = { ...test, date: "2099-11-25" };
    const { rerender } = render(<StagesTable stages={[dated]} label="x" onChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Online test" }));
    fireEvent.change(screen.getByLabelText(/Time/), { target: { value: "17:00" } });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    expect(change).toHaveBeenCalledWith([{ ...dated, time: "17:00" }]);
    rerender(<StagesTable stages={[{ ...dated, time: "17:00" }]} label="x" onChange={change} />);
    expect(screen.getByText("17:00")).toBeInTheDocument();
  });
});
