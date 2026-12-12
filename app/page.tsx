import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Presentation,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import PreviewCard from "@/components/PreviewCard";
import ThemeToggle from "@/components/ThemeToggle";
import { getSession, homeFor } from "@/lib/auth";

const FEATURES = [
  { icon: ClipboardCheck, title: "Assignments made simple", text: "Create assignments with a class, subject, deadline and total marks in under a minute." },
  { icon: BarChart3, title: "Live performance charts", text: "Students see progress by subject and over time. Teachers see class averages at a glance." },
  { icon: ShieldCheck, title: "Secure by design", text: "Hashed passwords, role-based access and students can only ever see their own work." },
  { icon: Layers, title: "Evaluate with feedback", text: "Review answers, award marks and leave feedback, then jump straight to the next submission." },
  { icon: Smartphone, title: "Works on every screen", text: "A responsive layout with a mobile menu, so it feels right on a phone, tablet or desktop." },
  { icon: Sparkles, title: "Light and dark themes", text: "A clean, modern interface that follows your preference and never strains the eyes." },
];

const ROLES = [
  {
    icon: ShieldCheck,
    name: "Admin",
    text: "Runs the school workspace.",
    items: ["Manage students and teachers", "Create classes and sections", "Activate or deactivate accounts", "See school-wide analytics"],
  },
  {
    icon: Presentation,
    name: "Teacher",
    text: "Sets work and gives feedback.",
    items: ["Create and edit assignments", "Track who has submitted", "Award marks with feedback", "Watch class averages"],
  },
  {
    icon: GraduationCap,
    name: "Student",
    text: "Submits work and grows.",
    items: ["See assignments for your class", "Submit and edit answers", "View marks and feedback", "Track your progress"],
  },
];

export default async function Home() {
  // A missing or unreachable database must not break the public page.
  const session = await getSession().catch(() => null);
  if (session) redirect(homeFor(session.role));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-card/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-lift">
              <BookOpenCheck className="h-5 w-5" aria-hidden />
            </span>
            <span className="font-display text-lg font-bold">EduTrack</span>
          </Link>
          <nav aria-label="Page sections" className="ml-6 hidden items-center gap-6 text-sm text-muted md:flex">
            <a href="#features" className="hover:text-fg">Features</a>
            <a href="#roles" className="hover:text-fg">For everyone</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="hidden rounded-xl px-3 py-2 text-sm font-medium hover:bg-line/50 sm:block">
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-primary to-accent px-4 text-sm font-medium text-white shadow-sm transition-all hover:shadow-lift hover:brightness-110"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-24 top-0 h-96 w-96 rounded-full bg-primary/15 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -right-24 top-24 h-96 w-96 rounded-full bg-accent/15 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-24">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-muted shadow-soft">
                <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden /> Built for schools and colleges
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">
                Assignments, submissions and marks in <span className="text-gradient">one calm workspace.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
                EduTrack helps teachers set and evaluate work, students stay on top of deadlines, and admins keep every class organised.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-6 text-sm font-semibold text-white shadow-lift transition-all hover:brightness-110"
                >
                  Create an account <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center rounded-xl border border-line bg-card px-6 text-sm font-semibold transition-colors hover:bg-bg"
                >
                  Sign in
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {["Free to try", "Role-based access", "Light and dark themes"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-success" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-full max-w-md lg:max-w-none">
              <PreviewCard className="mx-auto max-w-md" />
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Everything you need, nothing you do not</h2>
            <p className="mt-3 text-muted">A focused toolkit for the whole assignment cycle, from creating work to reviewing results.</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="group rounded-2xl border border-line bg-card p-6 shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lift"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-base font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="roles" className="scroll-mt-20 bg-card/50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">A workspace for every role</h2>
              <p className="mt-3 text-muted">Each person sees exactly what they need, and nothing they should not.</p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {ROLES.map(({ icon: Icon, name, text, items }) => (
                <div key={name} className="rounded-2xl border border-line bg-card p-6 shadow-soft">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-lift">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold">{name}</h3>
                      <p className="text-xs text-muted">{text}</p>
                    </div>
                  </div>
                  <ul className="mt-5 space-y-2.5 text-sm">
                    {items.map((i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> {i}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#312E81] via-[#4338CA] to-[#6D28D9] p-8 text-center text-white shadow-lift sm:p-14">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-3xl" aria-hidden />
            <Users className="relative mx-auto h-8 w-8 text-indigo-200" aria-hidden />
            <h2 className="relative mt-3 text-3xl font-bold sm:text-4xl">Ready to bring your class together?</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-indigo-100">Create your account in under a minute and start tracking assignments today.</p>
            <div className="relative mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#312E81] transition-all hover:bg-indigo-50">
                Get started <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/login" className="inline-flex h-12 items-center rounded-xl border border-white/30 px-6 text-sm font-semibold transition-colors hover:bg-white/10">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        EduTrack · Student Assignment & Performance Tracker
      </footer>
    </div>
  );
}
