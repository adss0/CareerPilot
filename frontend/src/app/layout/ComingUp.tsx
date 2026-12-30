// "Coming up" banner: tests, interviews and assessment centres today or in the next 3 days,
// and people on LinkedIn to message or get back to.
// Shown on every page until dismissed for the day; also a Windows notification if allowed.
import { CalendarClock, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { DueItem } from "@/features/applications/types";
import type { PersonReminder } from "@/features/people/api";
import { notificationsSupported } from "@/features/tracking/useDesktopNotifications";

const DISMISS_KEY = "careerpilot.comingUpDismissed";
const ANNOUNCED_KEY = "careerpilot.comingUpAnnounced";

const today = () => new Date().toISOString().slice(0, 10);

interface Line {
  key: string;
  to: string;
  label: string;
  company: string;
  role: string;
}

const NOBODY: PersonReminder[] = [];

const linesOf = (items: DueItem[], people: PersonReminder[]): Line[] => [
  ...items.map((i) => ({
    key: `${i.application_id}-${i.date}`,
    to: `/applications/${i.application_id}`,
    label: i.label,
    company: i.company,
    role: i.role,
  })),
  ...people.map((p) => ({
    key: `${p.application_id}-${p.person.id}-${p.person.state}`,
    to: `/applications/${p.application_id}?tab=details`,
    label: p.text,
    company: p.company,
    role: p.role,
  })),
];

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // not remembered: the banner just shows again
  }
}

export function ComingUp({
  items,
  people = NOBODY,
}: {
  items: DueItem[];
  people?: PersonReminder[];
}) {
  const [dismissed, setDismissed] = useState(() => read(DISMISS_KEY) === today());

  // One Windows notification per stage or person per day.
  useEffect(() => {
    const lines = linesOf(items, people);
    if (!lines.length || !notificationsSupported() || Notification.permission !== "granted") return;
    const announced = new Set(read(ANNOUNCED_KEY).split(",").filter(Boolean));
    const fresh = lines.filter((i) => !announced.has(`${today()}:${i.key}`));
    if (!fresh.length) return;
    new Notification("CareerPilot: coming up", {
      body: fresh.map((i) => `${i.label}: ${i.company}`).join("\n"),
      tag: "careerpilot-coming-up",
    });
    fresh.forEach((i) => announced.add(`${today()}:${i.key}`));
    write(ANNOUNCED_KEY, [...announced].filter((k) => k.startsWith(today())).join(","));
  }, [items, people]);

  const lines = linesOf(items, people);
  if (!lines.length || dismissed) return null;
  return (
    <div
      role="status"
      className="border-warning-border bg-warning text-warning-foreground mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm"
    >
      <CalendarClock className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Coming up</p>
        <ul className="mt-0.5 space-y-0.5">
          {lines.map((item) => (
            <li key={item.key}>
              <Link to={item.to} className="hover:underline">
                <span className="font-semibold">{item.label}</span> · {item.company}, {item.role}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        aria-label="Hide until tomorrow"
        title="Hide until tomorrow"
        className="rounded-md p-1 hover:bg-black/5"
        onClick={() => {
          write(DISMISS_KEY, today());
          setDismissed(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
