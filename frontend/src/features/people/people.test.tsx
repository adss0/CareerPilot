import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Person } from "./api";
import { nameFromLink, profileLink, tidyLink } from "./people";
import { PeopleSection } from "./PeopleSection";
import { PeopleToMessage } from "./PeopleToMessage";

const sarah: Person = {
  id: "abc",
  name: "Sarah Jones",
  link: "https://www.linkedin.com/in/sarah-jones-1a2b3c",
  note: "Ask about the online test",
  state: "accepted",
  remind_on: "2020-01-01",
};

let sent: { call: string; body: unknown }[];
beforeEach(() => {
  sent = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    sent.push({
      call: `${init?.method ?? "GET"} ${String(input)}`,
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
    const reminder = {
      application_id: 4,
      company: "Accenture",
      role: "Analyst",
      person: sarah,
      text: "Message Sarah Jones",
    };
    const body = String(input).endsWith("/reminders") ? [reminder] : {};
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
  });
});
afterEach(() => vi.restoreAllMocks());

const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );

describe("LinkedIn links", () => {
  it("reads the name from a profile link, without its code", () => {
    expect(nameFromLink("https://www.linkedin.com/in/sarah-jones-1a2b3c4d/?x=1")).toBe(
      "Sarah Jones",
    );
    expect(nameFromLink("linkedin.com/in/jos%C3%A9-diaz")).toBe("José Diaz");
    expect(nameFromLink("https://www.linkedin.com/company/acme")).toBe("");
    expect(nameFromLink("linkedin.com/in/%E0%A4%A")).toBe("");
  });

  it("completes links, and searches LinkedIn when there isn't one", () => {
    expect(tidyLink(" linkedin.com/in/sam ")).toBe("https://linkedin.com/in/sam");
    expect(profileLink(sarah, "Accenture")).toBe(sarah.link);
    expect(profileLink({ ...sarah, link: "" }, "Accenture")).toContain(
      "keywords=Sarah+Jones+Accenture",
    );
  });
});

describe("People on a job", () => {
  it("adds someone from just their link and a note", async () => {
    show(<PeopleSection applicationId={4} company="Accenture" people={[sarah]} />);
    fireEvent.click(screen.getByRole("button", { name: /Add someone/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Add their name");
    fireEvent.change(screen.getByLabelText("LinkedIn link"), {
      target: { value: "linkedin.com/in/sam-lee-99" },
    });
    expect(screen.getByLabelText("Name")).toHaveValue("Sam Lee");
    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Recruiter" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      call: "PATCH /api/applications/4",
      body: {
        people: [
          sarah,
          {
            name: "Sam Lee",
            link: "https://linkedin.com/in/sam-lee-99",
            note: "Recruiter",
            state: "requested",
            remind_on: null,
          },
        ],
      },
    });
  });

  it("lets the app pick a new reminder when you change the step", async () => {
    show(<PeopleSection applicationId={4} company="Accenture" people={[sarah]} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit Sarah Jones" }));
    fireEvent.change(screen.getByLabelText("Where you are"), { target: { value: "messaged" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ people: [{ ...sarah, state: "messaged", remind_on: null }] });
  });
});

describe("The Dashboard's reminders", () => {
  it("shows your note, opens their profile and takes your answer", async () => {
    show(<PeopleToMessage />);
    expect(await screen.findByText("Message Sarah Jones")).toBeInTheDocument();
    expect(screen.getByText("Ask about the online test")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Message on LinkedIn/ })).toHaveAttribute(
      "href",
      sarah.link,
    );
    fireEvent.click(screen.getByRole("button", { name: /I've messaged them/ }));
    await waitFor(() =>
      expect(sent.map((s) => s.call)).toContain("POST /api/applications/4/people/abc/yes"),
    );
  });
});
