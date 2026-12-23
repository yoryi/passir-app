"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  Download,
  FileCheck2,
  HeartPulse,
  House,
  LogOut,
  MapPinned,
  Users,
} from "lucide-react";
import { Logo } from "./Logo";
import { clearLocalKey } from "@/lib/offline/crypto";

const ICONS = {
  home: House,
  surveys: FileCheck2,
  prepare: Download,
  territory: MapPinned,
  users: Users,
  questionnaires: ClipboardList,
  reports: BarChart3,
  classification: HeartPulse,
  calendar: CalendarDays,
} as const;

export type NavIcon = keyof typeof ICONS;

type NavItem = { href: string; label: string; icon: NavIcon };

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin" || pathname.startsWith("/admin/instituciones");
  if (href === "/digitador") return pathname === "/digitador" || pathname.startsWith("/digitador/institucion") || /^\/digitador\/(ninos|madres|adultos-mayores|encuesta)/.test(pathname);
  if (href === "/psicologo") return pathname === "/psicologo" || pathname.startsWith("/psicologo/beneficiarios");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  title,
  nav,
  children,
}: {
  title: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    clearLocalKey();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 pb-36 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <Logo compact />
        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-500 hover:bg-white"
        >
          <LogOut size={16} strokeWidth={1.75} />
          Salir
        </button>
      </header>
      <p className="mb-5 text-xs font-medium uppercase tracking-[0.16em] text-slate-400">{title}</p>
      <main className="flex-1">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl justify-around px-2 py-2">
          {nav.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-16 flex-col items-center gap-1 rounded-2xl px-3 py-2 text-[11px] ${
                  active ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-400"
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2 : 1.75} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
