// Model: LinkedIn people on each job (backend/app/schemas/people.py).
import type { Application } from "@/features/applications/types";
import { apiGet, apiSend } from "@/lib/apiClient";

export type PersonState = "requested" | "accepted" | "messaged" | "replied" | "done";

export interface Person {
  id?: string; // given by the backend when they're first saved
  name: string;
  link: string;
  note: string;
  state: PersonState;
  remind_on: string | null; // yyyy-mm-dd; null = the app works it out from the state
}

export interface PersonReminder {
  application_id: number;
  company: string;
  role: string;
  person: Person;
  text: string; // e.g. "Message Sarah Jones"
}

export const getPeopleReminders = () => apiGet<PersonReminder[]>("/applications/people/reminders");

/** Answers a reminder: "yes" moves them on a step, "later" asks again in a few days. */
export const answerPerson = (applicationId: number, personId: string, answer: "yes" | "later") =>
  apiSend<Application>("POST", `/applications/${applicationId}/people/${personId}/${answer}`);

export const savePeople = (applicationId: number, people: Person[]) =>
  apiSend<Application>("PATCH", `/applications/${applicationId}`, { people });
