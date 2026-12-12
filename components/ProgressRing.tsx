"use client";

import { useEffect, useState } from "react";

/** Circular progress meter for use on the gradient hero banner. The arc animates in after mount. */
export default function ProgressRing({ value, label }: { value: number; label: string }) {
  const target = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(target));
    return () => cancelAnimationFrame(id);
  }, [target]);

  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-1" role="img" aria-label={`${label}: ${Math.round(target)} percent`}>
      <div className="relative grid h-24 w-24 place-items-center">
        <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="white"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - shown / 100)}
            style={{ transition: "stroke-dashoffset 1s ease-out" }}
          />
        </svg>
        <span className="absolute font-display text-xl font-bold" aria-hidden>
          {Math.round(target)}%
        </span>
      </div>
      <span className="text-xs text-indigo-100" aria-hidden>
        {label}
      </span>
    </div>
  );
}
