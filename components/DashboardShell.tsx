"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { toast } from "sonner";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import type { Role } from "@/types";

export default function DashboardShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: Role };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => setDrawer(false), [pathname]);

  // Middleware sends users who open another role's area back here with ?denied=1.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("denied")) {
      toast.error("You do not have access to that page.");
      window.history.replaceState(null, "", pathname);
    }
  }, [pathname]);

  return (
    <div className="min-h-screen">
      {/* Fixed sidebar: icon rail on tablet, full width on desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] border-r border-white/5 bg-gradient-to-b from-[#0B1026] via-[#131B47] to-[#271A5E] p-3 md:block lg:w-64 lg:p-4">
        <Sidebar role={user.role} pathname={pathname} user={user} compact />
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-slate-950/60 animate-fade-in" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-gradient-to-b from-[#0B1026] via-[#131B47] to-[#271A5E] p-4 shadow-2xl animate-fade-in">
            <button
              onClick={() => setDrawer(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            <Sidebar role={user.role} pathname={pathname} user={user} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="md:pl-[72px] lg:pl-64">
        <Navbar user={user} onMenu={() => setDrawer(true)} />
        <main id="main" className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
