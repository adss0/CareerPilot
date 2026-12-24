import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FindJobsPage } from "./FindJobsPage";

const JOB = {
  id: "reed:1",
  source: "reed",
  title: "Java Developer",
  company: "Acme Ltd",
  location: "Leeds",
  salary: "",
  posted: "",
  closes: "",
  snippet: "",
  url: "",
  application_id: null,
  shortlisted: false,
};

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

const scrollIntoView = vi.fn();

beforeEach(() => {
  sessionStorage.clear();
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    if (url.includes("/jobs/search"))
      return json({ jobs: [JOB], boards: ["Reed"], problems: [], needs_setup: false });
    if (url.includes("/jobs/details"))
      return json({ ...JOB, description: "Build things", work_type: "", summary: null });
    if (url.includes("/jobs/save")) return json({ id: 7, company: "Acme Ltd", role: JOB.title });
    if (url.includes("/jobs/shortlist")) return json([]);
    return json({ status: "ok", ai_configured: false });
  });
});
afterEach(() => vi.restoreAllMocks());

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/jobs"]}>
        <Routes>
          <Route path="/jobs" element={<FindJobsPage />} />
          <Route path="/applications/:id/apply" element={<Link to="/jobs">Find jobs</Link>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function searchAndOpen() {
  fireEvent.change(screen.getByLabelText("Job title or keywords"), { target: { value: "java" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.click(await screen.findByRole("button", { name: /^Java Developer/ }));
  await screen.findByText("Build things");
}

describe("Find jobs", () => {
  it("keeps the search and the open listing after applying and coming back", async () => {
    renderApp();
    await searchAndOpen();
    expect(scrollIntoView).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    fireEvent.click(await screen.findByRole("link", { name: "Find jobs" }));

    // Straight away, from memory: no waiting for the job board again.
    expect(screen.getByRole("button", { name: /^Java Developer/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByText("Build things")).toBeInTheDocument();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    // It's in the tracker now, so there's nothing left to add.
    expect(screen.queryByRole("button", { name: "Add to tracker" })).not.toBeInTheDocument();
  });

  it("keeps them through a reload, and a closed listing stays closed", async () => {
    const first = renderApp();
    await searchAndOpen();
    first.unmount();

    const second = renderApp(); // a new page: nothing in memory
    expect(await screen.findByText("Build things")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    second.unmount();

    renderApp();
    expect(await screen.findByRole("button", { name: /^Java Developer/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Build things")).not.toBeInTheDocument());
  });
});
