// ViewModel: one month of interviews and follow-ups.
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { parseServerDate } from "@/lib/dates";
import { useSessionState } from "@/lib/useSessionState";

import { getCalendar, type CalendarEvent } from "./api";
import { buildDays, monthGrid, type CalendarDay } from "./calendar";

export interface CalendarViewModel {
  month: Date;
  days: CalendarDay[];
  events: CalendarEvent[];
  isLoading: boolean;
  previous: () => void;
  next: () => void;
  today: () => void;
}

export function useCalendarViewModel(): CalendarViewModel {
  // How many months from this one, kept while you open a job and come back.
  const [offset, setOffset] = useSessionState("calendar.month", 0);
  const now = new Date();
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const { start, end } = monthGrid(month);
  const query = useQuery({
    queryKey: ["calendar", start.toISOString()],
    queryFn: () => getCalendar(start, end),
    placeholderData: keepPreviousData,
  });
  const events = query.data ?? [];
  const shift = (by: number) => setOffset((current) => current + by);
  return {
    month,
    days: buildDays(month, events),
    events: events.filter((e) => parseServerDate(e.date).getMonth() === month.getMonth()),
    isLoading: query.isPending,
    previous: () => shift(-1),
    next: () => shift(1),
    today: () => setOffset(0),
  };
}
