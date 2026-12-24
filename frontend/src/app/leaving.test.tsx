import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { createMemoryRouter, Link, Outlet, RouterProvider } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUnsaved } from "@/lib/unsaved";
import { useEscape } from "@/lib/useEscape";

import { ErrorPage } from "./ErrorPage";
import { UnsavedGuard } from "./UnsavedGuard";

afterEach(() => vi.restoreAllMocks());

function Form() {
  const [value, setValue] = useState("");
  useUnsaved(value !== "");
  return (
    <>
      <input aria-label="Phone" value={value} onChange={(e) => setValue(e.target.value)} />
      <Link to="/other">Other page</Link>
    </>
  );
}

function Crash(): never {
  throw new Error("Boom");
}

function open(path: string) {
  const router = createMemoryRouter(
    [
      {
        element: (
          <>
            <UnsavedGuard />
            <Outlet />
          </>
        ),
        errorElement: <ErrorPage />,
        children: [
          { path: "/", element: <Form /> },
          { path: "/other", element: <p>The other page</p> },
          { path: "/crash", element: <Crash /> },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
}

const click = (name: string) =>
  act(async () => void fireEvent.click(screen.getByRole("link", { name })));

describe("Leaving a page with unsaved edits", () => {
  it("asks first, and stays with the edit when you say no", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    open("/");
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "0770" } });
    await click("Other page");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Phone")).toHaveValue("0770");

    confirm.mockReturnValue(true);
    await click("Other page");
    expect(screen.getByText("The other page")).toBeInTheDocument();
  });

  it("doesn't ask when nothing changed", async () => {
    const confirm = vi.spyOn(window, "confirm");
    open("/");
    await click("Other page");
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByText("The other page")).toBeInTheDocument();
  });
});

describe("When a page can't be shown", () => {
  it("a missing page offers a way back", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    open("/nope");
    expect(screen.getByRole("heading")).toHaveTextContent("This page doesn't exist");
    expect(screen.getByRole("button", { name: "Go to the dashboard" })).toBeInTheDocument();
  });

  it("a crash says the jobs are safe and offers another try", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    open("/crash");
    expect(screen.getByText(/Your saved jobs are safe/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("Esc", () => {
  it("closes the panel, but not while typing or with a pop-up open", () => {
    const close = vi.fn();
    function Panel({ popup }: { popup: boolean }) {
      useEscape(true, close);
      return (
        <>
          <input aria-label="Notes" />
          {popup && <div role="dialog" />}
        </>
      );
    }
    const { rerender } = render(<Panel popup />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    rerender(<Panel popup={false} />);
    fireEvent.keyDown(screen.getByLabelText("Notes"), { key: "Escape" });
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(close).toHaveBeenCalledTimes(1);
  });
});
