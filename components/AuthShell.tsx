import Link from "next/link";
import { BarChart3, BookOpenCheck, ClipboardCheck, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import PreviewCard from "./PreviewCard";
import ThemeToggle from "./ThemeToggle";

const POINTS = [
  { icon: ClipboardCheck, text: "Create, submit and evaluate assignments in one place" },
  { icon: BarChart3, text: "Track marks and progress with live charts" },
  { icon: ShieldCheck, text: "Separate, secure workspaces for every role" },
];

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#312E81] to-[#6D28D9] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-violet-500/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          aria-hidden
        />

        <Link href="/" className="relative flex w-fit items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 backdrop-blur">
            <BookOpenCheck className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-display text-xl font-bold">EduTrack</span>
        </Link>

        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-bold leading-tight">
            Assignments and performance, <span className="text-indigo-200">beautifully organised.</span>
          </h2>
          <ul className="mt-6 space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-indigo-100">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <PreviewCard className="mt-10 max-w-sm" />
        </div>

        <p className="relative text-sm text-indigo-200/80">Student Assignment & Performance Tracker</p>
      </aside>

      <main id="main" className="relative grid place-items-center p-6 sm:p-10">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md animate-fade-up">
          <Link href="/" className="mb-8 flex w-fit items-center gap-2 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white">
              <BookOpenCheck className="h-5 w-5" aria-hidden />
            </span>
            <span className="font-display text-lg font-bold">EduTrack</span>
          </Link>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mb-8 mt-2 text-sm text-muted">{subtitle}</p>
          <div className="rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
