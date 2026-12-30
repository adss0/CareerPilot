// View + data: the Dashboard's LinkedIn reminders. Hidden when there's nobody to message.
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { getPeopleReminders } from "./api";
import { PersonAnswers } from "./PersonAnswers";

export function PeopleToMessage() {
  const { data } = useQuery({
    queryKey: ["applications", "people-reminders"],
    queryFn: getPeopleReminders,
  });
  if (!data?.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="text-primary size-4" /> People on LinkedIn
        </CardTitle>
        <CardDescription>Who to message, get back to, or check on today.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {data.map((r) => (
            <li
              key={`${r.application_id}-${r.person.id}`}
              className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3"
            >
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-semibold">{r.text}</p>
                <Link
                  to={`/applications/${r.application_id}?tab=details`}
                  className="text-muted-foreground hover:underline"
                >
                  {r.company} · {r.role}
                </Link>
                {r.person.note && <p className="mt-1 whitespace-pre-wrap">{r.person.note}</p>}
              </div>
              <PersonAnswers
                applicationId={r.application_id}
                company={r.company}
                person={r.person}
                due
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
