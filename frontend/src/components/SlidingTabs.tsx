// Tabs with an underline that slides to the one you pick.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const BASE = 100; // the underline is this wide, then scaled (a transform, so it stays smooth)

export function SlidingTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly (readonly [T, ReactNode])[];
  value: T;
  onChange: (value: T) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const active = list.querySelector<HTMLElement>("[aria-selected=true]");
      if (active) setLine({ left: active.offsetLeft, width: active.offsetWidth });
    };
    measure();
    // Tab widths change with the font loading, the window, or a count in a label.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    list.querySelectorAll("[role=tab]").forEach((tab) => observer.observe(tab));
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={listRef} role="tablist" aria-label={label} className="relative flex gap-1 border-b">
      {tabs.map(([tab, text]) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={value === tab}
          onClick={() => onChange(tab)}
          className={cn(
            "px-3 py-2 text-sm font-semibold transition-colors",
            value === tab ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {text}
        </button>
      ))}
      {line && (
        <span
          aria-hidden
          className="tab-line bg-primary absolute -bottom-px left-0 h-0.5 origin-left"
          style={{
            width: BASE,
            transform: `translateX(${line.left}px) scaleX(${line.width / BASE})`,
          }}
        />
      )}
    </div>
  );
}
