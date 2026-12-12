"use client";

import Link from "next/link";
import { BookOpenCheck, GraduationCap, LayoutDashboard, Library, PlusCircle, School, UserCircle, Users, type LucideIcon } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import type { Role } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export const NAV: Record<Role, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/admin/students", label: "Students", icon: GraduationCap },
    { href: "/admin/teachers", label: "Teachers", icon: Users },
    { href: "/admin/classes", label: "Classes", icon: School },
    { href: "/admin/profile", label: "My profile", icon: UserCircle },
  ],
  teacher: [
    { href: "/teacher", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/teacher/assignments", label: "Assignments", icon: Library, exact: true },
    { href: "/teacher/assignments/new", label: "New assignment", icon: PlusCircle },
    { href: "/teacher/profile", label: "My profile", icon: UserCircle },
  ],
  student: [
    { href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/student/assignments", label: "Assignments", icon: Library },
    { href: "/student/profile", label: "My profile", icon: UserCircle },
  ],
};

export default function Sidebar({
  role,
  pathname,
  onNavigate,
  compact,
  user,
}: {
  role: Role;
  pathname: string;
  user?: { name: string; role: Role };
  onNavigate?: () => void;
  /** icon-only rail on tablets (labels return on lg) */
  compact?: boolean;
}) {
  const items = NAV[role];
  // The most specific matching item wins, so "New assignment" does not also light up "Assignments".
  const active = [...items]
    .filter((i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label="Main navigation" className="flex h-full flex-col">
      <Link href={`/${role}`} onClick={onNavigate} className="mb-8 flex items-center gap-3 px-3 pt-1 text-white">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-lift">
          <BookOpenCheck className="h-5 w-5" aria-hidden />
        </span>
        <span className={cn("font-display text-lg font-bold leading-tight", compact && "md:hidden lg:block")}>
          EduTrack
          <span className="block text-[11px] font-normal text-slate-400">Assignments & performance</span>
        </span>
      </Link>

      <ul className="space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const isActive = href === active;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                title={label}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-gradient-to-r from-primary/90 to-accent/90 text-white shadow-lift"
                    : "text-slate-300 hover:bg-white/10 hover:text-white",
                  compact && "md:justify-center lg:justify-start",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span className={cn(compact && "md:hidden lg:inline")}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {user && (
        <div className={cn("mt-auto flex items-center gap-3 rounded-xl bg-white/5 p-3 text-white", compact && "md:justify-center lg:justify-start")}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold">
            {initials(user.name)}
          </span>
          <span className={cn("min-w-0 leading-tight", compact && "md:hidden lg:block")}>
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="block text-xs capitalize text-slate-400">{user.role}</span>
          </span>
        </div>
      )}
    </nav>
  );
}
