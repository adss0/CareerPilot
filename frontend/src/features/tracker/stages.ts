// Small rules for hiring stages: names, dates, and what changes when one is marked done.
import { STAGE_LABELS } from "@/features/applications/labels";
import type { Stage, StageKind, StageResult } from "@/features/applications/types";

/** The kind most people have next, given what's already there. */
export function nextKind(stages: Stage[]): StageKind {
  const order: StageKind[] = ["online_test", "video", "assessment_centre", "final"];
  return order.find((kind) => !stages.some((s) => s.kind === kind)) ?? "other";
}

/** "2026-12-14" → "14 Dec" ("" when there's no date). */
export function shortDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** When it's due or takes place, with its time if it has one: "14 Dec, 17:00". */
export const whenDue = (stage: Stage) =>
  [shortDate(stage.date), stage.date && stage.time].filter(Boolean).join(", ");

export function stageName(stage: Stage): string {
  return stage.kind === "other" && stage.note.trim() ? stage.note.trim() : STAGE_LABELS[stage.kind];
}

/** Today in local time, as yyyy-mm-dd. */
export function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** Changes the result. Marking an upcoming stage done also fills in the day it was done: today
 * for a test, or the interview's own date if that has passed. Back to upcoming clears it. */
export function withResult(stage: Stage, result: StageResult): Stage {
  if (result === "upcoming") return { ...stage, result, done_on: null };
  if (stage.result !== "upcoming" || stage.done_on) return { ...stage, result };
  const now = today();
  const tookPlace = stage.kind !== "online_test" && stage.date && stage.date <= now;
  return { ...stage, result, done_on: tookPlace ? stage.date : now };
}

/** How a test's done date compares with its due date, e.g. "2 days early". */
export function timing(stage: Stage): { text: string; late: boolean } | null {
  if (stage.kind !== "online_test" || !stage.date || !stage.done_on) return null;
  const days = Math.round((Date.parse(stage.date) - Date.parse(stage.done_on)) / 86_400_000);
  if (days === 0) return { text: "on the day", late: false };
  const count = Math.abs(days);
  return {
    text: `${count} day${count === 1 ? "" : "s"} ${days > 0 ? "early" : "late"}`,
    late: days < 0,
  };
}

/** Everything about a stage in one line, for a chip's tooltip. */
export function stageTitle(stage: Stage): string {
  return [
    stageName(stage),
    stage.kind !== "other" && stage.note.trim(),
    stage.date && `${stage.kind === "online_test" ? "due " : ""}${whenDue(stage)}`,
    stage.done_on && `done ${shortDate(stage.done_on)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
