import Link from "next/link";
import { CalendarDays, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { TicketLookupButton } from "@/components/ticket-lookup-modal";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-base sm:text-lg min-w-0"
        >
          <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 dark:bg-[#E8D2A6]/15 border border-[#D4AF6A]/40 text-[#F3DFB6]">
            <CalendarDays className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <div className="leading-tight truncate">
            <span className="block text-sm sm:text-base font-semibold tracking-tight truncate">
              Enterprise Events
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-[#9A7835] dark:text-[#D4AF6A]">
              Executive Suite
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/#events"
            className="hidden sm:inline-flex rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white transition-colors"
          >
            Sự kiện
          </Link>
          <TicketLookupButton />
          <ThemeToggle />
          {user ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 dark:bg-gradient-to-r dark:from-[#D4AF6A] dark:to-[#E8D2A6] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#F3DFB6] dark:text-slate-950 hover:opacity-90 transition-opacity"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Quản trị ({user.role})</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-[#D4AF6A] transition-colors"
            >
              Đăng nhập
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
