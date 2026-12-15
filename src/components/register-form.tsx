"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, ShieldCheck, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface RegisterTicketOption {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  currency: string;
  benefits: string[];
  quota: number;
  saleStartAt?: string | null;
  saleEndAt?: string | null;
}

function getTicketSaleState(t: RegisterTicketOption): "open" | "upcoming" | "ended" {
  const now = Date.now();
  if (t.saleStartAt && now < new Date(t.saleStartAt).getTime()) return "upcoming";
  if (t.saleEndAt && now > new Date(t.saleEndAt).getTime()) return "ended";
  return "open";
}

export function RegisterForm({
  eventId,
  ticketTypes,
  disabled,
  isFull,
}: {
  eventId: string;
  ticketTypes: RegisterTicketOption[];
  disabled?: boolean;
  isFull?: boolean;
}) {
  const router = useRouter();
  const firstOpenTicket =
    ticketTypes.find((t) => getTicketSaleState(t) === "open") ?? ticketTypes[0];
  const [ticketTypeId, setTicketTypeId] = useState(firstOpenTicket?.id || "");
  const selectedTicket = ticketTypes.find((t) => t.id === ticketTypeId);
  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  // Honeypot anti-spam field
  const [website, setWebsite] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<{
    fullName?: boolean;
    email?: boolean;
    phone?: boolean;
    company?: boolean;
  }>({});
  const [waitlistResult, setWaitlistResult] = useState<{
    code: string;
    position: number;
  } | null>(null);

  const fullNameErr =
    touched.fullName && fullName.trim().length < 2
      ? "Vui lòng nhập họ và tên (tối thiểu 2 ký tự)."
      : null;
  const emailErr =
    touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "Email không đúng định dạng (vd: ten@congty.vn)."
      : null;
  const phoneErr =
    touched.phone && !/^[0-9+\-\s()]{8,15}$/.test(phone.trim())
      ? "Số điện thoại gồm 8–15 chữ số (vd: 0901234567)."
      : null;
  const companyErr =
    touched.company && company.trim().length < 2
      ? "Vui lòng nhập tên Công ty / Tổ chức."
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setTouched({ fullName: true, email: true, phone: true, company: true });

    if (
      fullName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !/^[0-9+\-\s()]{8,15}$/.test(phone.trim()) ||
      company.trim().length < 2
    ) {
      setError("Vui lòng kiểm tra lại các trường thông tin được đánh dấu đỏ ở trên.");
      return;
    }

    if (!consentAccepted) {
      setError(
        "Vui lòng xác nhận đồng ý điều khoản và chính sách xử lý dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP)."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketTypeId,
          fullName,
          jobTitle,
          email,
          phone,
          company,
          consentAccepted,
          website,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng ký thất bại");
        setLoading(false);
        return;
      }

      if (data.status === "WAITLIST") {
        setWaitlistResult({
          code: data.code,
          position: data.waitlistPosition ?? 1,
        });
        setLoading(false);
        return;
      }

      router.push(`/tickets/${data.code}`);
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  if (waitlistResult) {
    return (
      <div className="space-y-4 rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
          <Clock className="h-6 w-6" />
        </div>
        <h3 className="font-serif text-lg font-medium text-amber-950 dark:text-amber-200">
          Bạn đã vào Danh sách chờ
        </h3>
        <p className="text-sm text-amber-800 dark:text-amber-200/90">
          Vị trí hàng chờ hiện tại của bạn:{" "}
          <strong className="text-lg">#{waitlistResult.position}</strong>. Hệ
          thống sẽ tự động gửi vé QR qua email ngay khi có suất trống.
        </p>
        <Button
          type="button"
          className="w-full"
          onClick={() => router.push(`/tickets/${waitlistResult.code}`)}
        >
          Xem chi tiết trạng thái đăng ký
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isFull && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
          Sự kiện đã hết suất chính thức. Đăng ký của bạn sẽ được đưa vào{" "}
          <strong>Danh sách chờ (Waitlist)</strong> và ưu tiên theo thứ tự.
        </div>
      )}

      {/* Chỉ hiển thị chọn hạng vé nếu sự kiện có từ 2 hạng vé trở lên */}
      {ticketTypes.length > 1 && (
      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Chọn hạng vé *
        </label>
        <div className="space-y-2.5">
          {ticketTypes.map((t) => {
            const saleState = getTicketSaleState(t);
            const isSaleClosed = saleState !== "open";
            const selected = ticketTypeId === t.id && !isSaleClosed;
            const priceLabel =
              t.price <= 0
                ? "Miễn phí"
                : `${t.price.toLocaleString("vi-VN")} ${t.currency}`;
            return (
              <button
                key={t.id}
                type="button"
                disabled={disabled || loading || isSaleClosed}
                onClick={() => setTicketTypeId(t.id)}
                className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                  isSaleClosed
                    ? "border-slate-200/70 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/40 opacity-60 cursor-not-allowed"
                    : selected
                    ? "border-[#C5A059] bg-[#FBF7EE] dark:bg-[#E8D2A6]/10 ring-1 ring-[#C5A059] cursor-pointer"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    {t.name}
                    {saleState === "upcoming" && (
                      <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                        Chưa mở bán
                      </span>
                    )}
                    {saleState === "ended" && (
                      <span className="rounded-full bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                        Đã đóng bán
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-bold text-[#8F6D2B] dark:text-[#F3DFB6]">
                    {priceLabel}
                  </span>
                </div>
                {t.description && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t.description}
                  </p>
                )}
                {t.benefits?.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {t.benefits.slice(0, 3).map((b, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </button>
            );
          })}
        </div>
      </div>
      )}

      {selectedTicket && selectedTicket.price > 0 && (
        <div className="rounded-xl border border-[#D4AF6A]/40 bg-[#FBF7EE] dark:bg-[#E8D2A6]/10 p-3 text-xs text-[#78591E] dark:text-[#F3DFB6]">
          Hạng vé <strong>{selectedTicket.name}</strong> thanh toán trực tiếp tại quầy lễ tân khi check-in hoặc chuyển khoản theo hóa đơn doanh nghiệp.
        </div>
      )}

      {/* Honeypot chống spam */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="hp-website">Website</label>
        <input
          id="hp-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
          Họ và tên *
        </label>
        <Input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
          placeholder="Nguyễn Văn A"
          required
          disabled={disabled || loading}
          className={`dark:bg-slate-950 dark:text-white ${
            fullNameErr
              ? "border-rose-500 focus-visible:ring-rose-500 dark:border-rose-500"
              : "dark:border-slate-700"
          }`}
        />
        {fullNameErr && (
          <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
            {fullNameErr}
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Email doanh nghiệp *
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="ten@congty.vn"
            required
            disabled={disabled || loading}
            className={`dark:bg-slate-950 dark:text-white ${
              emailErr
                ? "border-rose-500 focus-visible:ring-rose-500 dark:border-rose-500"
                : "dark:border-slate-700"
            }`}
          />
          {emailErr && (
            <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {emailErr}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Số điện thoại *
          </label>
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
            placeholder="0901234567"
            required
            disabled={disabled || loading}
            className={`dark:bg-slate-950 dark:text-white ${
              phoneErr
                ? "border-rose-500 focus-visible:ring-rose-500 dark:border-rose-500"
                : "dark:border-slate-700"
            }`}
          />
          {phoneErr && (
            <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {phoneErr}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Công ty / Tổ chức *
          </label>
          <Input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, company: true }))}
            placeholder="Công ty Cổ phần ABC"
            required
            disabled={disabled || loading}
            className={`dark:bg-slate-950 dark:text-white ${
              companyErr
                ? "border-rose-500 focus-visible:ring-rose-500 dark:border-rose-500"
                : "dark:border-slate-700"
            }`}
          />
          {companyErr && (
            <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {companyErr}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Chức danh
          </label>
          <Input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="VD: Giám đốc CNTT"
            disabled={disabled || loading}
            className="dark:bg-slate-950 dark:border-slate-700 dark:text-white"
          />
        </div>
      </div>

      {/* Đồng ý Nghị định 13/2023 */}
      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          disabled={disabled || loading}
          className="mt-0.5 h-4 w-4 accent-[#0B1221] dark:accent-[#D4AF6A] shrink-0"
          required
        />
        <span className="leading-relaxed">
          Tôi đồng ý với Điều khoản tham dự và cho phép Ban Tổ chức xử lý dữ
          liệu cá nhân phục vụ check-in sự kiện theo{" "}
          <strong className="text-slate-900 dark:text-[#F3DFB6]">
            Nghị định 13/2023/NĐ-CP
          </strong>
          .
        </span>
      </label>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-500/15 p-3 text-xs font-medium text-rose-700 dark:text-rose-200 shadow-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Button
        type="submit"
        className="w-full h-11 rounded-xl bg-slate-950 dark:bg-gradient-to-r dark:from-[#D4AF6A] dark:to-[#E8D2A6] text-[#F3DFB6] dark:text-slate-950 font-semibold hover:opacity-95"
        size="lg"
        disabled={disabled || loading}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang xử lý đăng ký...
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" />
            {isFull ? "Đăng ký Danh sách chờ" : "Xác nhận Đăng ký"}
          </>
        )}
      </Button>
    </form>
  );
}
