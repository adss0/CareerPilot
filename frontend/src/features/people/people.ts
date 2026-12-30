// What each step means, and small helpers for names and links.
import type { Person, PersonState } from "./api";

export const STATE_LABELS: Record<PersonState, string> = {
  requested: "Request sent",
  accepted: "Accepted",
  messaged: "Messaged",
  replied: "Replied",
  done: "Done",
};

/** The two answers to each reminder: what moves them on, and what asks again later. */
export const ANSWERS: Record<Exclude<PersonState, "done">, { yes: string; later: string }> = {
  requested: { yes: "They accepted", later: "Not yet" },
  accepted: { yes: "I've messaged them", later: "Remind me tomorrow" },
  messaged: { yes: "They replied", later: "Not yet" },
  replied: { yes: "I've answered", later: "Remind me tomorrow" },
};

/** "linkedin.com/in/x" → "https://linkedin.com/in/x". */
export function tidyLink(text: string): string {
  const link = text.trim();
  if (!link || /^https?:\/\//i.test(link)) return link;
  return /^[\w-]+(\.[\w-]+)+(\/|$)/.test(link) ? `https://${link}` : link;
}

export const isLink = (text: string) => /^https?:\/\/\S+$/i.test(tidyLink(text));

/** "https://www.linkedin.com/in/sarah-jones-1a2b3c4d/" → "Sarah Jones" ("" if there's no name). */
export function nameFromLink(text: string): string {
  const slug = /linkedin\.com\/in\/([^/?#]+)/i.exec(text)?.[1];
  if (!slug) return "";
  let words: string[];
  try {
    words = decodeURIComponent(slug).split("-");
  } catch {
    return "";
  }
  return words
    .filter((word) => word && !/\d/.test(word)) // LinkedIn ends many links with a code
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

/** Their profile, or a LinkedIn search for them at that company. */
export function profileLink(person: Person, company: string): string {
  if (/^https?:\/\//i.test(person.link)) return person.link;
  const query = new URLSearchParams({ keywords: `${person.name} ${company}` });
  return `https://www.linkedin.com/search/results/people/?${query}`;
}
