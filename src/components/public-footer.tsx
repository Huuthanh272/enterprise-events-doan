import Link from "next/link";
import { CalendarDays, Mail, Phone, MapPin, ShieldCheck } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF6A]/40 bg-[#E8D2A6]/10 text-[#F3DFB6]">
                <CalendarDays className="h-5 w-5" />
              </span>
              <div>
                <span className="block font-semibold text-base">Enterprise Events</span>
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                  Executive Event Platform
                </span>
              </div>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Nền tảng đăng ký, phát hành vé QR bảo mật chữ ký HMAC và vận hành hội nghị,
              diễn đàn, gala chuyên nghiệp dành cho doanh nghiệp Việt Nam.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF6A]/30 bg-[#E8D2A6]/10 px-3 py-1 text-xs text-[#F3DFB6]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E2C58A]">
              Liên hệ Ban Tổ chức
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#D4AF6A] shrink-0" />
                <span>events@enterprise.vn</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#D4AF6A] shrink-0" />
                <span>1900 6868 (08:00 - 18:00)</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-[#D4AF6A] shrink-0 mt-0.5" />
                <span>Tầng 18, Tòa nhà Bitexco, Quận 1, TP. Hồ Chí Minh</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E2C58A]">
              Pháp lý & Điều khoản
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/#events" className="hover:text-[#F3DFB6] transition-colors">
                  Danh sách sự kiện đang mở
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#F3DFB6] transition-colors">
                  Cổng Quản trị & Check-in
                </Link>
              </li>
              <li className="text-xs text-slate-500 pt-1">
                Chính sách bảo mật dữ liệu cá nhân (NĐ 13/2023)
              </li>
              <li className="text-xs text-slate-500">
                Điều khoản sử dụng & Quy chế hoàn/hủy vé
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <p>© 2026 Enterprise Events. Bảo lưu mọi quyền.</p>
          <p>Vận hành an toàn · Check-in QR không chạm</p>
        </div>
      </div>
    </footer>
  );
}
