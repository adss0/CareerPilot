// Where you were on Find jobs, so leaving the page (to apply, say) and coming back shows the same
// search and listing. Kept until the app closes.
import type { JobsTab, SubmittedSearch } from "./useFindJobsViewModel";

const KEY = "careerpilot.findJobs";

export interface FindJobsPlace {
  submitted: SubmittedSearch | null;
  selectedId: string | null;
  tab: JobsTab;
}

const START: FindJobsPlace = { submitted: null, selectedId: null, tab: "results" };

export function readPlace(): FindJobsPlace {
  try {
    return { ...START, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
  } catch {
    return START; // storage blocked
  }
}

export function savePlace(place: FindJobsPlace): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // not remembered
  }
}
