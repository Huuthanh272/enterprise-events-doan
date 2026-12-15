"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Mail,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { AuthSplitShell } from "@/components/auth-split-shell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể gửi yêu cầu đặt lại mật khẩu.");
      } else {
        setSubmittedMessage(data.message);
      }
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell
      slogan="Khôi phục quyền truy cập an toàn và tức thì."
      subSlogan="Liên kết đặt lại mật khẩu được mã hóa một chiều và tự động hết hiệu lực sau 30 phút nhằm bảo vệ tài khoản của bạn."
    >
      <div className="space-y-7">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7835]">
            Khôi phục tài khoản
          </p>
          <h2 className="font-serif text-3xl font-normal tracking-tight text-slate-950">
            Quên mật khẩu
          </h2>
          <p className="text-sm text-slate-500">
            Nhập địa chỉ email đã đăng ký. Chúng tôi sẽ gửi liên kết đặt lại mật khẩu có hiệu lực trong 30 phút.
          </p>
        </div>

        {submittedMessage ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="space-y-1">
                <p className="font-medium">Đã tiếp nhận yêu cầu</p>
                <p className="text-emerald-800/90 leading-relaxed">
                  {submittedMessage}
                </p>
              </div>
            </div>

            <Link
              href="/login"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B1221] px-4 text-sm font-medium text-[#F5E6C8] hover:bg-[#152038] transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-[#E2C58A]" />
              Quay lại đăng nhập
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="forgot-email"
                className="block text-xs font-medium uppercase tracking-wider text-slate-600"
              >
                Email tài khoản
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@enterprise.vn"
                  required
                  disabled={loading}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#B69049] focus:outline-none focus:ring-2 focus:ring-[#E2C58A]/35 disabled:opacity-60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B1221] px-4 text-sm font-medium text-[#F5E6C8] shadow-sm transition-all hover:bg-[#152038] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#E2C58A]" />
                  <span>Đang gửi liên kết...</span>
                </>
              ) : (
                <>
                  <span>Gửi liên kết đặt lại mật khẩu</span>
                  <ArrowRight className="h-4 w-4 text-[#E2C58A] transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>

            <div className="text-center pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Quay lại trang đăng nhập
              </Link>
            </div>
          </form>
        )}
      </div>
    </AuthSplitShell>
  );
}
