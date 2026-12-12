import type { ReactNode } from "react";

/** Gradient welcome banner shared by all three dashboards. `aside` sits on the right (for example a progress ring). */
export default function Hero({
  eyebrow,
  title,
  children,
  aside,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#312E81] via-[#4338CA] to-[#6D28D9] p-6 text-white shadow-lift sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-3xl" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_right,transparent,black_70%)]"
        aria-hidden
      />
      <div className="relative min-w-0">
        <p className="text-sm text-indigo-200">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{title}</h2>
        {children && <div className="mt-3 max-w-2xl text-sm text-indigo-100">{children}</div>}
      </div>
      {aside && <div className="relative shrink-0">{aside}</div>}
    </section>
  );
}
