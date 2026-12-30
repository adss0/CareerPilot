// ViewModel: a job's details, notes, CV choice, status timeline and deletion.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { listCvs } from "@/features/profile/api";
import { celebrate } from "@/components/celebrate";
import { errorText } from "@/lib/apiClient";
import { useUnsaved } from "@/lib/unsaved";

import {
  deleteApplication,
  getApplication,
  getHistory,
  updateApplication,
  type ApplicationInput,
  type HistoryEntry,
} from "./api";
import { toastDeleted } from "./deleteToast";
import { toJobInput, toJobValues, validateJob, type JobFormValues } from "./jobForm";
import type { Application, Stage } from "./types";

export interface JobDetailsViewModel {
  values: JobFormValues | null;
  problems: Partial<Record<keyof JobFormValues, string>>;
  isDirty: boolean;
  isSaving: boolean;
  cvs: { id: number; label: string; is_default: boolean }[];
  job: Application | null; // as saved, without the form's unsaved changes
  history: HistoryEntry[];
  stages: Stage[];
  saveStages: (stages: Stage[]) => void;
  appliedAt: string | null;
  saveAppliedAt: (applied_at: string | null) => void;
  change: (changes: Partial<JobFormValues>) => void;
  save: () => void;
  discard: () => void;
  remove: () => void;
}

export function useJobDetailsViewModel(applicationId: number): JobDetailsViewModel {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const appQuery = useQuery({
    queryKey: ["applications", "detail", applicationId],
    queryFn: () => getApplication(applicationId),
    retry: false,
  });
  const historyQuery = useQuery({
    queryKey: ["applications", "history", applicationId],
    queryFn: () => getHistory(applicationId),
  });
  const cvsQuery = useQuery({ queryKey: ["cvs"], queryFn: listCvs });

  const [draft, setDraft] = useState<JobFormValues | null>(null);
  const [showProblems, setShowProblems] = useState(false);

  const saved = appQuery.data ? toJobValues(appQuery.data) : null;
  const values = draft ?? saved;
  const problems = values && showProblems ? validateJob(values) : {};
  const isDirty = Boolean(draft && saved && JSON.stringify(draft) !== JSON.stringify(saved));
  useUnsaved(isDirty);

  const saveMutation = useMutation({
    mutationFn: (v: JobFormValues) => updateApplication(applicationId, toJobInput(v)),
    onSuccess: (updated) => {
      if (updated.status === "offer" && appQuery.data?.status !== "offer")
        celebrate("You got an offer!");
      setDraft(null);
      setShowProblems(false);
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
      // The contact email and chosen CV change what the Apply tab will send.
      void queryClient.invalidateQueries({ queryKey: ["email-preview", applicationId] });
      toast.success("Job details saved.");
    },
    onError: (e) => toast.error(errorText(e)),
  });

  // Tests, interviews and the applied date save straight away, apart from the form's "Save details".
  const quickMutation = useMutation({
    mutationFn: (changes: ApplicationInput) => updateApplication(applicationId, changes),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["applications"] }),
    onError: (e) => toast.error(errorText(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteApplication(applicationId),
    onSuccess: () => {
      const refresh = () => void queryClient.invalidateQueries({ queryKey: ["applications"] });
      refresh();
      const job = appQuery.data;
      toastDeleted(applicationId, job ? `${job.role} at ${job.company}` : "The job", refresh);
      navigate("/applications");
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return {
    values,
    problems,
    isDirty,
    isSaving: saveMutation.isPending,
    cvs: cvsQuery.data ?? [],
    job: appQuery.data ?? null,
    history: historyQuery.data ?? [],
    stages: appQuery.data?.stages ?? [],
    saveStages: (stages) => quickMutation.mutate({ stages }),
    appliedAt: appQuery.data?.applied_at ?? null,
    saveAppliedAt: (applied_at) => quickMutation.mutate({ applied_at }),
    change: (changes) => {
      if (values) setDraft({ ...values, ...changes });
    },
    save: () => {
      if (!draft) return;
      if (Object.keys(validateJob(draft)).length) {
        setShowProblems(true);
        return;
      }
      saveMutation.mutate(draft);
    },
    discard: () => {
      setDraft(null);
      setShowProblems(false);
    },
    remove: () => {
      setDraft(null); // nothing left to save
      deleteMutation.mutate();
    },
  };
}
