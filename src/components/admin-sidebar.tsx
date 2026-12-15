"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  QrCode,
  MapPin,
  Users,
  FileText,
  LogOut,
  ExternalLink,
  Sparkles,
  UserCheck,
  BarChart3,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  iconName: string;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  events: CalendarDays,
  checkin: QrCode,
  venues: MapPin,
  users: Users,
  audit: FileText,
  registrations: UserCheck,
  reports: BarChart3,
  assignments: ClipboardList,
};

export function AdminSidebar({
  userName,
  userRole,
  userAvatar,
  navItems,
  logoutAction,
}: {
  userName: string;
  userRole: string;
  userAvatar?: string | null;
  navItems: NavItem[];
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();

  return (
    <aside className="no-print p-3 md:p-4 shrink-0">
      <div
        className={cn(
          "group/sidebar flex md:flex-col justify-between items-center md:items-stretch",
          "bg-gradient-to-b from-blue-950 via-indigo-950 to-slate-900 text-slate-100",
          "rounded-3xl md:rounded-[2.25rem] shadow-xl shadow-blue-950/25 border border-white/10",
          "p-2.5 md:py-5 md:px-3",
          "md:w-[74px] md:hover:w-60 transition-all duration-300 ease-out overflow-hidden",
          "md:min-h-[calc(100vh-2rem)] md:sticky md:top-4"
        )}
      >
        {/* Logo / Header */}
        <div className="flex flex-row md:flex-col items-center md:items-stretch gap-3 md:gap-6 w-full">
          <div className="flex items-center justify-between gap-2 shrink-0 md:w-full">
            <Link
              href="/admin"
              className="flex items-center gap-3 px-1 md:px-2 py-1 text-white"
              title={`${userName} (${userRole})`}
            >
              <span className="flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#D4AF6A] to-[#F3DFB6] text-slate-950 font-bold text-sm shadow-md overflow-hidden transition-transform duration-300 group-hover/sidebar:scale-105">
                {userAvatar ? (
                  <img src={userAvatar} alt={userName} className="h-full w-full object-cover" />
                ) : (
                  <Sparkles className="h-5 w-5" />
                )}
              </span>
              <div className="hidden md:block opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300 whitespace-nowrap overflow-hidden">
                <p className="font-bold text-sm leading-tight truncate max-w-[145px]">
                  {userName}
                </p>
                <span className="mt-1 inline-flex items-center rounded-full border border-[#D4AF6A]/45 bg-[#E8D2A6]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#F3DFB6]">
                  {userRole}
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex md:flex-col gap-1.5 flex-1 md:w-full overflow-x-auto md:overflow-visible py-0.5">
            {navItems.map((item) => {
              const Icon = ICONS[item.iconName] || LayoutDashboard;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={cn(
                    "relative shrink-0 flex items-center gap-2 md:gap-3.5 rounded-full px-3 py-2 md:py-2.5 text-xs md:text-sm font-medium",
                    "transition-all duration-300 ease-out",
                    isActive
                      ? "bg-white text-blue-950 shadow-lg shadow-white/20 md:scale-[1.03]"
                      : "text-blue-100/75 hover:bg-white/15 hover:text-white md:hover:translate-x-1"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 md:h-5 md:w-5 shrink-0 transition-transform duration-300",
                      isActive ? "scale-105" : "group-hover:scale-110"
                    )}
                  />
                  <span className="inline-block md:opacity-0 md:group-hover/sidebar:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Nút đăng xuất nhanh trên điện thoại */}
          <form action={logoutAction} className="md:hidden shrink-0">
            <button
              type="submit"
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Footer actions */}
        <div className="hidden md:flex flex-col gap-1.5 pt-4 border-t border-white/10 w-full">
          <Link
            href="/"
            title="Trang công khai"
            className="flex items-center gap-3.5 rounded-full px-3 py-2.5 text-sm text-blue-100/75 hover:bg-white/15 hover:text-white hover:translate-x-1 transition-all duration-300 ease-out"
          >
            <ExternalLink className="h-5 w-5 shrink-0" />
            <span className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300 whitespace-nowrap">
              Trang công khai
            </span>
          </Link>

          <form action={logoutAction} className="w-full">
            <button
              type="submit"
              title="Đăng xuất"
              className="flex w-full items-center gap-3.5 rounded-full px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 hover:translate-x-1 transition-all duration-300 ease-out cursor-pointer"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                Đăng xuất
              </span>
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
