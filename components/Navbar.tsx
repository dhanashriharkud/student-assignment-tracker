"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, LogOut, Menu, Search, UserCircle } from "lucide-react";
import { toast } from "sonner";
import ThemeToggle from "./ThemeToggle";
import { api } from "@/hooks/useApi";
import { initials, qs } from "@/lib/utils";
import type { Role } from "@/types";

const SEARCH_TARGET: Record<Role, { href: string; placeholder: string }> = {
  admin: { href: "/admin/students", placeholder: "Search students…" },
  teacher: { href: "/teacher/assignments", placeholder: "Search assignments…" },
  student: { href: "/student/assignments", placeholder: "Search assignments…" },
};

export default function Navbar({
  user,
  onMenu,
}: {
  user: { name: string; email: string; role: Role };
  onMenu: () => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  function search(e: FormEvent) {
    e.preventDefault();
    router.push(`${SEARCH_TARGET[user.role].href}${qs({ q: q.trim() })}`);
  }

  async function logout() {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      toast.success("Signed out");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
      setBusy(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-card/70 px-4 backdrop-blur-xl sm:px-6">
      <button onClick={onMenu} aria-label="Open navigation menu" className="rounded-xl p-2 text-muted hover:bg-line/50 md:hidden">
        <Menu className="h-5 w-5" aria-hidden />
      </button>

      <form onSubmit={search} role="search" className="relative hidden max-w-sm flex-1 sm:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={SEARCH_TARGET[user.role].placeholder}
          aria-label="Global search"
          className="h-10 w-full rounded-xl border border-line bg-bg pl-9 pr-3 text-sm placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </form>

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={open}
            className="flex items-center gap-2 rounded-xl p-1.5 pr-2 transition-colors hover:bg-line/50"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
              {initials(user.name)}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block max-w-[10rem] truncate text-sm font-medium">{user.name}</span>
              <span className="block text-xs capitalize text-muted">{user.role}</span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-muted sm:block" aria-hidden />
          </button>
          {open && (
            <div role="menu" className="absolute right-0 mt-2 w-56 rounded-xl border border-line bg-card p-1.5 shadow-xl animate-pop-in">
              <div className="border-b border-line px-3 py-2">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
              <button
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  router.push(`/${user.role}/profile`);
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-line/50"
              >
                <UserCircle className="h-4 w-4" aria-hidden /> My profile
              </button>
              <button
                role="menuitem"
                onClick={logout}
                disabled={busy}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-danger/10 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
