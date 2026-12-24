// "Moved to the recycle bin" with an Undo button.
import { toast } from "sonner";

import { errorText } from "@/lib/apiClient";

import { listBin, restoreFromBin } from "./api";

export function toastDeleted(applicationId: number, name: string, refresh: () => void) {
  toast.success(`${name} moved to the recycle bin.`, {
    description: "It stays there for 30 days.",
    duration: 8000,
    action: {
      label: "Undo",
      onClick: () => {
        void (async () => {
          try {
            const item = (await listBin()).find((b) => b.original_id === applicationId);
            if (!item) throw new Error("It's no longer in the recycle bin.");
            await restoreFromBin(item.id);
            refresh();
            toast.success("Restored.");
          } catch (e) {
            toast.error(errorText(e));
          }
        })();
      },
    },
  });
}
