export const CELEBRATE_EVENT = "careerpilot:celebrate";

/** Plays the tick and burst (see Celebration.tsx), e.g. celebrate("Applied!"). */
export const celebrate = (text: string) =>
  window.dispatchEvent(new CustomEvent(CELEBRATE_EVENT, { detail: text }));
