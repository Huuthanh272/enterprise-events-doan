import Link from "next/link";
import { CalendarDays, ShieldCheck, QrCode, Sparkles } from "lucide-react";

export function AuthSplitShell({
  children,
  slogan = "Kiến tạo trải nghiệm hội nghị chuẩn mực cho doanh nghiệp hiện đại.",
  subSlogan = "Quản trị sự kiện tập trung, check-in QR không chạm và kiểm soát phân quyền chặt chẽ trong một nền tảng duy nhất.",
}: {
  children: React.ReactNode;
  slogan?: string;
  subSlogan?: string;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#FCFBFA] text-slate-900">
      {/* Left Luxury Editorial Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-[#070B14] p-12 xl:p-16 text-white">
        <img
          src="/images/hero-banner.jpg"
          alt="Hội nghị doanh nghiệp Enterprise Events"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#060913]/95 via-[#0B1325]/82 to-[#131C31]/70" />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(226,197,138,0.65) 0%, rgba(226,197,138,0) 70%)",
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="group inline-flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2C58A]/40 bg-[#E2C58A]/10 text-[#F3DFB6] shadow-lg shadow-black/30 backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-lg font-semibold tracking-tight text-white">
                Enterprise Events
              </span>
              <span className="block text-[11px] uppercase tracking-[0.22em] text-[#E2C58A]/90">
                Executive Suite
              </span>
            </div>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2C58A]/30 bg-[#E2C58A]/10 px-3 py-1 text-[11px] font-medium tracking-wide text-[#F3DFB6] backdrop-blur-sm">
            <Sparkles className="h-3 w-3" />
            Cổng quản trị nội bộ
          </span>
        </div>

        {/* Center Serif Slogan */}
        <div className="relative z-10 max-w-xl space-y-6 my-auto py-12">
          <div className="h-px w-14 bg-gradient-to-r from-[#E2C58A] to-transparent" />
          <h1 className="font-serif text-4xl xl:text-[2.85rem] font-normal leading-[1.18] tracking-tight text-white">
            {slogan}
          </h1>
          <p className="text-base leading-relaxed text-slate-300/90 font-light">
            {subSlogan}
          </p>

          <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/10">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2C58A]/25 bg-white/5 text-[#E2C58A]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-white">
                  Phân quyền RBAC
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Admin, Organizer & Staff tách biệt rõ ràng
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2C58A]/25 bg-white/5 text-[#E2C58A]">
                <QrCode className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-white">
                  Check-in QR tức thì
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Xác thực thời gian thực & ghi nhận Audit Log
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400/90 border-t border-white/10 pt-6">
          <span>© 2026 Enterprise Events Platform</span>
          <span className="text-[#E2C58A]/80">Bảo mật phiên chuẩn doanh nghiệp</span>
        </div>
      </div>

      {/* Right Minimalist Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-14 xl:px-20 bg-[#FCFBFA]">
        {/* Mobile Brand Header */}
        <div className="flex items-center justify-between lg:justify-end">
          <Link
            href="/"
            className="flex lg:hidden items-center gap-2.5 text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950 text-[#F3DFB6]">
              <CalendarDays className="h-4 w-4" />
            </span>
            <span className="font-semibold tracking-tight">Enterprise Events</span>
          </Link>

          <Link
            href="/"
            className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            ← Về trang sự kiện
          </Link>
        </div>

        <div className="mx-auto w-full max-w-[400px] my-auto py-8">
          {children}
        </div>

        <p className="text-center text-xs text-slate-400">
          Hệ thống Đăng ký & Quản lý Sự kiện Doanh nghiệp
        </p>
      </div>
    </div>
  );
}
