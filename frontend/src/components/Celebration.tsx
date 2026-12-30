// A tick that draws itself with a small burst of colour, for applying and for offers.
// Call celebrate("Applied!") from anywhere; <Celebration /> sits once in the layout.
import { useEffect, useState, type CSSProperties } from "react";

import { Overlay } from "@/components/Overlay";

import { CELEBRATE_EVENT } from "./celebrate";

const SHOWN_MS = 1500; // matches .celebrate in index.css
const COLOURS = ["--primary", "--success", "--info", "--warning-foreground"];
const PIECES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * 2 * Math.PI;
  const distance = i % 2 ? 92 : 68;
  return {
    "--x": `${Math.round(Math.cos(angle) * distance)}px`,
    "--y": `${Math.round(Math.sin(angle) * distance)}px`,
    background: `var(${COLOURS[i % COLOURS.length]})`,
  } as CSSProperties;
});

export function Celebration() {
  const [shown, setShown] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => {
    const onCelebrate = (e: Event) =>
      setShown({ text: (e as CustomEvent<string>).detail, id: Date.now() });
    window.addEventListener(CELEBRATE_EVENT, onCelebrate);
    return () => window.removeEventListener(CELEBRATE_EVENT, onCelebrate);
  }, []);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  return (
    <Overlay>
      {/* Decoration only: the toast says the same thing, and clicks go through it. */}
      <div
        key={shown.id}
        aria-hidden
        className="celebrate pointer-events-none fixed inset-0 z-[90] flex items-center justify-center"
      >
        <div className="celebrate-card bg-card shadow-lift relative flex flex-col items-center gap-3 rounded-3xl border px-10 py-8">
          <div className="relative flex size-16 items-center justify-center">
            {PIECES.map((style, i) => (
              <span
                key={i}
                className="celebrate-piece absolute size-2 rounded-full"
                style={style}
              />
            ))}
            <svg viewBox="0 0 52 52" className="text-success size-16" fill="none">
              <circle cx="26" cy="26" r="24" fill="currentColor" opacity="0.15" />
              <path
                className="celebrate-tick"
                d="M15 27l8 8 15-17"
                pathLength={1}
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="text-lg font-bold">{shown.text}</p>
        </div>
      </div>
    </Overlay>
  );
}
