// View: the "Stages" cell of the sheet. Each hiring stage is a small chip
// (amber upcoming with its date, blue done and waiting for the result, green ✓ passed,
// red ✗ failed); + adds one. StagesTable shows the same stages as rows (Step, Due, Done,
// Result) where there's room: the side panel and the job's own page.
// Clicking a chip or a row opens a small editor: kind, what it was, both dates and the result.
import { Check, Plus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { STAGE_LABELS, STAGE_SHORT } from "@/features/applications/labels";
import type { Stage, StageKind, StageResult } from "@/features/applications/types";
import { Overlay } from "@/components/Overlay";
import { cn } from "@/lib/utils";

import { nextKind, shortDate, stageName, stageTitle, timing, whenDue, withResult } from "./stages";

const RESULTS: [StageResult, string][] = [
  ["upcoming", "Upcoming"],
  ["done", "Done"],
  ["passed", "Passed"],
  ["failed", "Didn't pass"],
];

const RESULT_NAMES = Object.fromEntries(RESULTS) as Record<StageResult, string>;

function chipTone(result: StageResult): string {
  if (result === "passed") return "border-success/30 bg-success/12 text-success";
  if (result === "failed") return "border-destructive/30 bg-destructive/10 text-destructive";
  if (result === "done") return "border-info/30 bg-info/10 text-info";
  return "border-warning-border bg-warning text-warning-foreground";
}

const EDITOR_WIDTH = 320; // w-80
const EDITOR_HEIGHT = 340;

/** Where to show the editor: under the cell, or above it near the bottom of the window. It's
 * positioned on the window, so the sheet's horizontal scrolling can't cut it off. */
function editorPosition(anchor: DOMRect): CSSProperties {
  const below = window.innerHeight - anchor.bottom > EDITOR_HEIGHT + 8;
  return {
    top: below ? anchor.bottom + 4 : Math.max(8, anchor.top - EDITOR_HEIGHT - 4),
    left: Math.max(8, Math.min(anchor.left, window.innerWidth - EDITOR_WIDTH - 8)),
    // It grows out of the chip that opened it.
    transformOrigin: below ? "top left" : "bottom left",
  };
}

function StageEditor({
  initial,
  isNew,
  label,
  anchor,
  trigger,
  onSave,
  onRemove,
  onClose,
}: {
  initial: Stage;
  isNew: boolean;
  label: string;
  anchor: DOMRect | null;
  trigger: HTMLElement | null; // the chip that opened it
  onSave: (stage: Stage) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [stage, setStage] = useState(initial);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    // It's fixed to the window: if the chip scrolls away, close rather than drift. Only if it
    // really moved: scrolling that brought the chip into view can arrive just after opening.
    const onScroll = () => {
      if (!anchor || !trigger) return;
      const now = trigger.getBoundingClientRect();
      if (Math.abs(now.top - anchor.top) > 2 || Math.abs(now.left - anchor.left) > 2) onClose();
    };
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [onClose, anchor, trigger]);

  const editor = (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      style={anchor ? editorPosition(anchor) : undefined}
      className={cn(
        "motion-pop bg-card shadow-lift z-50 w-80 space-y-2 rounded-xl border p-3 text-sm",
        anchor ? "fixed" : "absolute top-full left-0 mt-1 origin-top-left",
      )}
    >
      <NativeSelect
        aria-label="Stage"
        value={stage.kind}
        onChange={(e) => setStage({ ...stage, kind: e.target.value as StageKind })}
      >
        {Object.entries(STAGE_LABELS).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </NativeSelect>
      <Input
        aria-label={stage.kind === "other" ? "Stage name" : "What was it?"}
        placeholder={
          stage.kind === "other" ? "Name, e.g. Case study" : "What was it? e.g. SHL numerical"
        }
        maxLength={100}
        value={stage.note}
        onChange={(e) => setStage({ ...stage, note: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-muted-foreground space-y-1 text-xs font-medium">
          {stage.kind === "online_test" ? "Due date" : "Date"}
          <Input
            type="date"
            className="text-foreground px-2"
            value={stage.date ?? ""}
            onChange={(e) => setStage({ ...stage, date: e.target.value || null })}
          />
        </label>
        <label className="text-muted-foreground space-y-1 text-xs font-medium">
          Time (optional)
          <Input
            type="time"
            className="text-foreground px-2"
            disabled={!stage.date}
            value={stage.time ?? ""}
            onChange={(e) => setStage({ ...stage, time: e.target.value })}
          />
        </label>
        <label className="text-muted-foreground space-y-1 text-xs font-medium">
          Done on
          <Input
            type="date"
            className="text-foreground px-2"
            value={stage.done_on ?? ""}
            onChange={(e) =>
              setStage({
                ...stage,
                done_on: e.target.value || null,
                // A day it was done means it's done.
                result: e.target.value && stage.result === "upcoming" ? "done" : stage.result,
              })
            }
          />
        </label>
      </div>
      <div role="radiogroup" aria-label="Result" className="bg-muted flex rounded-lg p-0.5">
        {RESULTS.map(([value, text]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={stage.result === value}
            onClick={() => setStage(withResult(stage, value))}
            className={cn(
              "flex-1 rounded-md px-1 py-1 text-xs font-semibold whitespace-nowrap",
              stage.result === value ? "bg-card shadow-xs" : "text-muted-foreground",
            )}
          >
            {text}
          </button>
        ))}
      </div>
      <div className="flex gap-2 pt-1">
        <Button size="sm" onClick={() => onSave(stage)}>
          <Check /> {isNew ? "Add" : "Save"}
        </Button>
        {!isNew && (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={onRemove}>
            <Trash2 /> Remove
          </Button>
        )}
        <Button size="sm" variant="ghost" className="ml-auto" onClick={onClose} aria-label="Cancel">
          <X />
        </Button>
      </div>
    </div>
  );
  // Positioned on the window, so it's drawn outside the page (see Overlay).
  return anchor ? <Overlay>{editor}</Overlay> : editor;
}

interface StagesProps {
  stages: Stage[];
  label: string; // "Acme Ltd – Developer", for screen readers
  onChange: (stages: Stage[]) => void;
}

/** Opening, saving and removing a stage, shared by the chips and the table. */
function useStageEditor({ stages, label, onChange }: StagesProps) {
  // null = closed, -1 = adding a new stage, otherwise the index being edited
  const [editing, setEditing] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setEditing(null), []);
  const open = (index: number, target: HTMLElement) => {
    setAnchor(target.getBoundingClientRect());
    setTrigger(target);
    setEditing(index);
  };
  const isNew = editing === -1;
  const initial: Stage | undefined =
    editing === null
      ? undefined
      : isNew
        ? { kind: nextKind(stages), date: null, done_on: null, result: "upcoming", note: "" }
        : stages[editing];

  const editor = editing !== null && initial && (
    <StageEditor
      key={editing}
      isNew={isNew}
      anchor={anchor}
      trigger={trigger}
      label={isNew ? `Add a stage for ${label}` : `Edit stage for ${label}`}
      initial={initial}
      onClose={close}
      onSave={(stage) => {
        onChange(isNew ? [...stages, stage] : stages.map((s, i) => (i === editing ? stage : s)));
        close();
      }}
      onRemove={() => {
        onChange(stages.filter((_, i) => i !== editing));
        close();
      }}
    />
  );
  return { open, editor };
}

export function StagesCell(props: StagesProps) {
  const { stages, label } = props;
  const { open, editor } = useStageEditor(props);
  return (
    <div className="relative flex flex-wrap items-center gap-1">
      {stages.map((stage, index) => {
        const day = stage.result === "upcoming" ? whenDue(stage) : shortDate(stage.done_on);
        return (
          <button
            key={`${stage.kind}-${index}`}
            type="button"
            onClick={(e) => open(index, e.currentTarget)}
            title={stageTitle(stage)}
            aria-label={`${stageName(stage)}, ${RESULT_NAMES[stage.result]}${day && `, ${day}`}. Edit`}
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
              chipTone(stage.result),
            )}
          >
            {stage.kind === "other" && stage.note.trim()
              ? stage.note.trim().slice(0, 12)
              : STAGE_SHORT[stage.kind]}
            {stage.result === "passed" && " ✓"}
            {stage.result === "failed" && " ✗"}
            {stage.result === "done" && " done"}
            {day && ` ${day}`}
          </button>
        );
      })}
      <button
        type="button"
        onClick={(e) => open(-1, e.currentTarget)}
        aria-label={`Add a stage for ${label}`}
        title="Add a stage"
        className="text-muted-foreground hover:border-primary hover:text-primary inline-flex size-6 items-center justify-center rounded-full border border-dashed"
      >
        <Plus className="size-3.5" />
      </button>
      {editor}
    </div>
  );
}

/** One row per stage: what it was, when it was due, when it was done, and how it went. */
export function StagesTable(props: StagesProps) {
  const { stages, label, onChange } = props;
  const { open, editor } = useStageEditor(props);
  return (
    <div className="relative space-y-2">
      {stages.length > 0 && (
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left text-xs">
            <tr>
              <th className="py-1 pr-2 font-medium">Step</th>
              <th className="py-1 pr-2 font-medium">Due</th>
              <th className="py-1 pr-2 font-medium">Done</th>
              <th className="py-1 text-right font-medium">Result</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((stage, index) => {
              const when = timing(stage);
              return (
                <tr
                  key={`${stage.kind}-${index}`}
                  onClick={(e) => open(index, e.currentTarget)}
                  className="hover:bg-accent/50 cursor-pointer border-t align-top"
                >
                  <td className="py-1.5 pr-2">
                    {/* The row opens the editor; the button makes that work from the keyboard. */}
                    <button type="button" className="text-left font-medium hover:underline">
                      {stageName(stage)}
                    </button>
                    {stage.kind !== "other" && stage.note.trim() && (
                      <span className="text-muted-foreground block text-xs break-words">
                        {stage.note}
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 pr-2 whitespace-nowrap">
                    {shortDate(stage.date) || "–"}
                    {stage.date && stage.time && (
                      <span className="text-muted-foreground block text-xs">{stage.time}</span>
                    )}
                  </td>
                  <td className="py-1.5 pr-2 whitespace-nowrap">
                    {shortDate(stage.done_on) || "–"}
                    {when && (
                      <span
                        className={cn(
                          "block text-xs",
                          when.late ? "text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {when.text}
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 text-right">
                    {stage.result === "upcoming" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        aria-label={`Mark ${stageName(stage)} done`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onChange(stages.map((s, i) => (i === index ? withResult(s, "done") : s)));
                        }}
                      >
                        <Check /> Mark done
                      </Button>
                    ) : (
                      <span
                        className={cn(
                          "inline-block rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
                          chipTone(stage.result),
                        )}
                      >
                        {stage.result === "done" ? "Waiting" : RESULT_NAMES[stage.result]}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <Button
        size="sm"
        variant="ghost"
        className="text-muted-foreground"
        aria-label={`Add a test or interview for ${label}`}
        onClick={(e) => open(-1, e.currentTarget)}
      >
        <Plus /> Add a test or interview
      </Button>
      {editor}
    </div>
  );
}
