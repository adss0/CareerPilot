// View: the buttons that answer a person's reminder.
import { Check, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Person } from "./api";
import { ANSWERS, profileLink } from "./people";
import { usePeople } from "./usePeople";

export function PersonAnswers({
  applicationId,
  company,
  person,
  due,
}: {
  applicationId: number;
  company: string;
  person: Person;
  due: boolean; // the reminder is showing, so it can be put off
}) {
  const vm = usePeople(applicationId);
  if (person.state === "done") return null;
  const answers = ANSWERS[person.state];
  const yours = person.state === "accepted" || person.state === "replied";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button size="sm" variant={due && yours ? "default" : "outline"} asChild>
        <a href={profileLink(person, company)} target="_blank" rel="noreferrer noopener">
          <ExternalLink /> {yours ? "Message on LinkedIn" : "LinkedIn"}
        </a>
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={vm.isBusy}
        aria-label={`${answers.yes}: ${person.name}`}
        onClick={() => vm.answer(person, "yes")}
      >
        <Check /> {answers.yes}
      </Button>
      {due && (
        <Button
          size="sm"
          variant="ghost"
          disabled={vm.isBusy}
          aria-label={`${answers.later}: ${person.name}`}
          onClick={() => vm.answer(person, "later")}
        >
          {answers.later}
        </Button>
      )}
    </div>
  );
}
