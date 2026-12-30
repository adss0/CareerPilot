// Mirrors backend/app/schemas/application.py and letters.py
import type { Person } from "@/features/people/api";

export type ApplicationStatus =
  | "imported"
  | "drafted"
  | "ready"
  | "sent"
  | "followed_up"
  | "replied"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn";

export type Sponsorship = "yes" | "no" | "unsure";

/** One of the totals above the tracker; each is also a filter. */
export type TrackerGroup =
  | "to_apply"
  | "applied"
  | "in_progress"
  | "assessments_done"
  | "interviews"
  | "offers"
  | "rejected";

export interface Application {
  id: number;
  company: string;
  role: string;
  job_url: string;
  job_description: string;
  contact_name: string;
  contact_email: string;
  location: string;
  salary: string;
  source: string;
  status: ApplicationStatus;
  priority: number;
  notes: string;
  cv_id: number | null;
  interview_at: string | null;
  follow_up_at: string | null;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
  letter_count: number;
  match_score: number | null;
  application_deadline: string;
  stages: Stage[];
  people?: Person[]; // LinkedIn people you've contacted about it
  external_id: string;
  job_summary: Partial<JobSummary>;
  sponsorship: Sponsorship;
  next_step: string;
  due_label: string; // e.g. "Closes in 3 days"
  due_level: "" | "soon" | "overdue";
  quiet_days?: number | null; // days without a word, once that's been a few weeks
}

/** A job already in the tracker that looks like the one being added. */
export interface DuplicateJob {
  id: number;
  company: string;
  role: string;
  status: ApplicationStatus;
  same_link: boolean;
}

export interface DueItem {
  application_id: number;
  company: string;
  role: string;
  kind: "deadline" | "stage";
  date: string;
  days_left: number;
  label: string;
}

export type StageKind =
  "online_test" | "video" | "phone" | "technical" | "assessment_centre" | "final" | "other";
// done: taken, and waiting for the result.
export type StageResult = "upcoming" | "done" | "passed" | "failed";

/** One step of the hiring process (backend/app/schemas/application.py). */
export interface Stage {
  kind: StageKind;
  date: string | null; // yyyy-mm-dd: when it's due (a test) or takes place (an interview)
  time?: string; // "17:00", or "" when only the day is known
  done_on: string | null; // yyyy-mm-dd: the day it was done; null if not done or not known
  result: StageResult;
  note: string; // what it was, e.g. "SHL numerical"; the step's name for "other"
}

export interface BinItem {
  id: number;
  original_id?: number | null; // the job's id before it was deleted
  company: string;
  role: string;
  status: string;
  deleted_at: string;
  expires_at: string;
}

// The AI's plain-English summary of a job (backend/app/schemas/jobs.py).
export interface JobSummary {
  summary: string;
  salary: string;
  location: string;
  work_type: string;
  requirements: string[];
  nice_to_have: string[];
  match_score: number | null;
  strengths: string[];
  gaps: string[];
}

export interface TrackerSummary {
  total: number;
  to_apply: number;
  applied: number;
  in_progress: number;
  assessments_done: number;
  interviews: number;
  offers: number;
  rejected: number;
}

export interface ApplicationPage {
  items: Application[];
  total: number;
  limit: number;
  offset: number;
}

export type Tone = "formal" | "friendly" | "enthusiastic";

export interface Letter {
  id: number;
  application_id: number;
  version: number;
  tone: Tone;
  model_used: string;
  content: string;
  email_subject: string;
  email_body: string;
  match_score: number | null;
  requirements: string[];
  matches: { requirement: string; evidence: string }[];
  flags: string[];
  is_selected: boolean;
  edited: boolean;
  created_at: string;
  updated_at: string | null;
}
