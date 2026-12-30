// View: the day you applied, which you can fill in or correct. Saves when you leave the box.
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { parseServerDate } from "@/lib/dates";

const pad = (n: number) => String(n).padStart(2, "0");
const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function AppliedOn({
  value,
  onSave,
}: {
  value: string | null;
  onSave: (applied_at: string | null) => void;
}) {
  const saved = value ? toDay(parseServerDate(value)) : "";
  // Typing a date passes through half-finished ones, so only the finished one is saved.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== saved && draft <= toDay(new Date())) {
      // Midday, so no time zone can move it to the day before or after.
      onSave(draft ? `${draft}T12:00:00Z` : null);
    }
    setDraft(null);
  };
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">Applied on</span>
      <Input
        type="date"
        className="h-8 w-40"
        max={toDay(new Date())}
        value={draft ?? saved}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
      {!saved && draft === null && (
        <span className="text-muted-foreground text-xs">Not recorded</span>
      )}
    </label>
  );
}
