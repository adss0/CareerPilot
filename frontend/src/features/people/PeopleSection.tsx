// View: the LinkedIn people on one job, each with a note and the next thing to do. Adding or
// changing someone happens in a small form in place.
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { shortDate, today } from "@/features/tracker/stages";

import type { Person, PersonState } from "./api";
import { isLink, nameFromLink, STATE_LABELS, tidyLink } from "./people";
import { PersonAnswers } from "./PersonAnswers";
import { usePeople } from "./usePeople";

const NEW: Person = { name: "", link: "", note: "", state: "requested", remind_on: null };

const VARIANT = {
  requested: "outline",
  accepted: "warning",
  messaged: "outline",
  replied: "warning",
  done: "success",
} as const;

function PersonForm({
  person,
  isBusy,
  onSave,
  onCancel,
  onRemove,
}: {
  person: Person;
  isBusy: boolean;
  onSave: (person: Person) => void;
  onCancel: () => void;
  onRemove?: () => void;
}) {
  const [value, setValue] = useState(person);
  const [problem, setProblem] = useState("");
  const set = (changes: Partial<Person>) => {
    setValue({ ...value, ...changes });
    setProblem("");
  };
  const setLink = (link: string) => {
    // Fill in the name from the link, unless you typed one yourself.
    const guessed = !value.name || value.name === nameFromLink(value.link);
    set({ link, ...(guessed && nameFromLink(link) ? { name: nameFromLink(link) } : {}) });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.name.trim()) return setProblem("Add their name, or paste their LinkedIn link.");
    if (value.link.trim() && !isLink(value.link))
      return setProblem("That link doesn't look right.");
    onSave({ ...value, name: value.name.trim(), link: tidyLink(value.link) });
  };
  const label = "text-muted-foreground space-y-1 text-xs font-medium";
  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border p-3">
      <label className={`${label} block`}>
        LinkedIn link
        <Input
          autoFocus
          className="text-foreground"
          placeholder="linkedin.com/in/…"
          maxLength={490}
          value={value.link}
          onChange={(e) => setLink(e.target.value)}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          Name
          <Input
            className="text-foreground"
            maxLength={100}
            value={value.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </label>
        <label className={label}>
          Where you are
          <NativeSelect
            className="text-foreground"
            value={value.state}
            // A new step has its own reminder, so the old date goes.
            onChange={(e) => set({ state: e.target.value as PersonState, remind_on: null })}
          >
            {Object.entries(STATE_LABELS).map(([state, text]) => (
              <option key={state} value={state}>
                {text}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>
      <label className={`${label} block`}>
        Note
        <Textarea
          className="text-foreground min-h-16"
          placeholder="Who they are, and what to say or ask"
          maxLength={1000}
          value={value.note}
          onChange={(e) => set({ note: e.target.value })}
        />
      </label>
      {value.state !== "done" && (
        <label className={`${label} block`}>
          Remind me on (leave empty and CareerPilot picks)
          <Input
            type="date"
            className="text-foreground w-44"
            value={value.remind_on ?? ""}
            onChange={(e) => set({ remind_on: e.target.value || null })}
          />
        </label>
      )}
      {problem && (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <div className="flex items-center gap-2">
        <Button size="sm" type="submit" disabled={isBusy}>
          Save
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {onRemove && (
          <Button
            size="sm"
            type="button"
            variant="ghost"
            className="text-destructive ml-auto"
            disabled={isBusy}
            onClick={onRemove}
          >
            <Trash2 /> Remove
          </Button>
        )}
      </div>
    </form>
  );
}

export function PeopleSection({
  applicationId,
  company,
  people,
}: {
  applicationId: number;
  company: string;
  people: Person[];
}) {
  const vm = usePeople(applicationId);
  const [editing, setEditing] = useState<string | null>(null); // a person's id, or "new"
  const close = () => setEditing(null);
  return (
    <div className="space-y-2">
      {people.length > 0 && (
        <ul className="divide-y text-sm">
          {people.map((person) => {
            if (editing === person.id)
              return (
                <li key={person.id} className="py-2">
                  <PersonForm
                    person={person}
                    isBusy={vm.isBusy}
                    onCancel={close}
                    onSave={(changed) =>
                      vm.save(
                        people.map((p) => (p.id === person.id ? changed : p)),
                        close,
                      )
                    }
                    onRemove={() =>
                      vm.save(
                        people.filter((p) => p.id !== person.id),
                        close,
                      )
                    }
                  />
                </li>
              );
            const due = person.remind_on !== null && person.remind_on <= today();
            return (
              <li key={person.id} className="space-y-1.5 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{person.name}</span>
                  <Badge variant={VARIANT[person.state]}>{STATE_LABELS[person.state]}</Badge>
                  {person.remind_on && !due && (
                    <span className="text-muted-foreground text-xs">
                      Reminder {shortDate(person.remind_on)}
                    </span>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="ml-auto size-7"
                    aria-label={`Edit ${person.name}`}
                    onClick={() => setEditing(person.id ?? null)}
                  >
                    <Pencil />
                  </Button>
                </div>
                {person.note && (
                  <p className="text-muted-foreground whitespace-pre-wrap">{person.note}</p>
                )}
                <PersonAnswers
                  applicationId={applicationId}
                  company={company}
                  person={person}
                  due={due}
                />
              </li>
            );
          })}
        </ul>
      )}
      {editing === "new" ? (
        <PersonForm
          person={NEW}
          isBusy={vm.isBusy}
          onCancel={close}
          onSave={(person) => vm.save([...people, person], close)}
        />
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setEditing("new")}>
          <Plus /> Add someone you've contacted
        </Button>
      )}
    </div>
  );
}
