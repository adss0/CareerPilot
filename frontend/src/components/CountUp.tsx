// A number that counts up from 0, e.g. "27" or "45%". Anything else shows as it is.
import { useEffect, useState } from "react";

import { reducedMotion } from "@/lib/motion";

const DURATION_MS = 700;

export function CountUp({ value, play }: { value: string; play: boolean }) {
  const match = /^(\d+)(\D*)$/.exec(value);
  const target = match ? Number(match[1]) : 0;
  const [animate] = useState(() => play && target > 0 && !reducedMotion());
  const [progress, setProgress] = useState(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
      setProgress(1 - (1 - t) ** 4); // fast, then settles
      if (t < 1) frame = requestAnimationFrame(step);
    });
    // Frames stop while the window is hidden: never leave a wrong number behind.
    const finish = setTimeout(() => setProgress(1), DURATION_MS + 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(finish);
    };
  }, [animate]);

  if (!match || progress >= 1) return <>{value}</>;
  return (
    <>
      <span aria-hidden>
        {Math.round(target * progress)}
        {match[2]}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}
