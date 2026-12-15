"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Lock,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { PasswordStrengthChecklist } from "@/components/password-strength";

function ResetPasswordFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Liên kết đặt lại mật khẩu thiếu mã xác thực.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể đặt lại mật khẩu.");
        setLoading(false);
        return;
      }

      router.push("/login?reset=success");
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="space-y-1">
            <p className="font-semibold">Liên kết không hợp lệ</p>
            <p>
              Không tìm thấy mã đặt lại mật khẩu trong đường dẫn. Vui lòng gửi yêu cầu khôi phục mới.
            </p>
          </div>
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B1221] px-4 text-sm font-medium text-[#F5E6C8] hover:bg-[#152038] transition-colors"
        >
          Yêu cầu liên kết mới
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7835]">
          Bảo mật tài khoản
        </p>
        <h2 className="font-serif text-3xl font-normal tracking-tight text-slate-950">
          Đặt lại mật khẩu
        </h2>
        <p className="text-sm text-slate-500">
          Thiết lập mật khẩu mới đáp ứng tiêu chuẩn bảo mật doanh nghiệp.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="reset-password"
            className="block text-xs font-medium uppercase tracking-wider text-slate-600"
          >
            Mật khẩu mới
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reset-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              required
              disabled={loading}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B69049] focus:outline-none focus:ring-2 focus:ring-[#E2C58A]/35"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <PasswordStrengthChecklist password={password} variant="light" />

        <div className="space-y-1.5">
          <label
            htmlFor="reset-confirm"
            className="block text-xs font-medium uppercase tracking-wider text-slate-600"
          >
            Xác nhận mật khẩu mới
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reset-confirm"
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              required
              disabled={loading}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B69049] focus:outline-none focus:ring-2 focus:ring-[#E2C58A]/35"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B1221] px-4 text-sm font-medium text-[#F5E6C8] hover:bg-[#152038] disabled:opacity-60 cursor-pointer transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#E2C58A]" />
              <span>Đang cập nhật...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4 text-[#E2C58A]" />
              <span>Xác nhận đặt lại mật khẩu</span>
            </>
          )}
        </button>

        <div className="text-center pt-1">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại đăng nhập
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthSplitShell
      slogan="Thiết lập mật khẩu mới theo chuẩn bảo mật doanh nghiệp."
      subSlogan="Mật khẩu mạnh giúp bảo vệ dữ liệu khách tham dự, báo cáo và quyền vận hành sự kiện."
    >
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-12 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Đang tải...
          </div>
        }
      >
        <ResetPasswordFormContent />
      </Suspense>
    </AuthSplitShell>
  );
}
