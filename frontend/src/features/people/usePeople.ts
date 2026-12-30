// ViewModel: saves changes to people, and answers to their reminders.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorText } from "@/lib/apiClient";

import { answerPerson, savePeople, type Person } from "./api";

export function usePeople(applicationId: number) {
  const queryClient = useQueryClient();
  const options = {
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (e: unknown) => void toast.error(errorText(e)),
  };
  const saving = useMutation({
    mutationFn: (people: Person[]) => savePeople(applicationId, people),
    ...options,
  });
  const answering = useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: "yes" | "later" }) =>
      answerPerson(applicationId, id, answer),
    ...options,
  });
  return {
    save: (people: Person[], onSaved?: () => void) => saving.mutate(people, { onSuccess: onSaved }),
    answer: (person: Person, answer: "yes" | "later") => {
      if (person.id) answering.mutate({ id: person.id, answer });
    },
    isBusy: saving.isPending || answering.isPending,
  };
}
