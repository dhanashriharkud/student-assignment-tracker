import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="h-7 w-7" aria-hidden />
        </div>
        <p className="font-display text-5xl font-bold">404</p>
        <p className="mt-2 text-muted">This page could not be found.</p>
        <Link href="/" className="mt-6 inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-primary to-accent px-5 text-sm font-medium text-white">
          Back to home
        </Link>
      </div>
    </main>
  );
}
