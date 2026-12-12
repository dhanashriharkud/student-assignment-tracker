import { CheckCircle2, Clock } from "lucide-react";

const BARS = [42, 58, 51, 74, 66, 88, 92];
const STATS = [
  { label: "Assigned", value: "12", tone: "text-primary" },
  { label: "Submitted", value: "9", tone: "text-accent" },
  { label: "Average", value: "86%", tone: "text-success" },
];

/** Decorative, static miniature of the student dashboard for the landing and sign-in pages. */
export default function PreviewCard({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative ${className}`}>
      <div className="rounded-2xl border border-line bg-card p-4 text-fg shadow-2xl shadow-indigo-950/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <span className="text-[11px] font-medium text-muted">My performance</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-xl bg-bg p-3">
              <p className="text-[10px] text-muted">{s.label}</p>
              <p className={`font-display text-lg font-bold ${s.tone}`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex h-24 items-end gap-2 rounded-xl bg-bg p-3">
          {BARS.map((h, i) => (
            <span key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary to-accent" style={{ height: `${h}%` }} />
          ))}
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between rounded-xl bg-bg px-3 py-2">
            <span className="text-xs font-medium">Quadratic Word Problems</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-medium text-warning">
              <Clock className="h-3 w-3" /> Due in 1d 4h
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-bg px-3 py-2">
            <span className="text-xs font-medium">Newton&apos;s Laws Lab Report</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
              <CheckCircle2 className="h-3 w-3" /> 27 / 30
            </span>
          </div>
        </div>
      </div>

      <div className="absolute -right-3 -top-4 animate-float rounded-xl border border-line bg-card px-3 py-2 text-xs font-medium text-fg shadow-lift">
        <span className="text-success">Graded</span> · 92 / 100
      </div>
    </div>
  );
}
