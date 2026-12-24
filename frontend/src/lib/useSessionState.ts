// useState that survives leaving the page: kept until the app closes. For where you were
// (filters, the open job), so going to another page and back doesn't lose your place.
import { useEffect, useState } from "react";

function read<T>(key: string, initial: T): T {
  try {
    const saved = sessionStorage.getItem(key);
    return saved === null ? initial : (JSON.parse(saved) as T);
  } catch {
    return initial; // storage blocked, or unreadable
  }
}

export function useSessionState<T>(name: string, initial: T) {
  const key = `careerpilot.${name}`;
  const [value, setValue] = useState<T>(() => read(key, initial));
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // not remembered
    }
  }, [key, value]);
  return [value, setValue] as const;
}
