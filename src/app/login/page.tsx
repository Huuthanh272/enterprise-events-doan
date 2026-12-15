"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Lock,
  Mail,
} from "lucide-react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import {
  canAccessAdminPath,
  getDefaultRouteForRole,
  type UserRole,
} from "@/lib/permissions";

function parseLoginError(code?: string | null, error?: string | null): string {
  const raw = code || error || "";
  if (raw.startsWith("ACCOUNT_LOCKED:")) {
    const mins = raw.split(":")[1] || "15";
    return `Tài khoản tạm thời bị khóa 15 phút do nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau khoảng ${mins} phút hoặc dùng tính năng Quên mật khẩu.`;
  }
  if (raw === "ACCOUNT_DISABLED") {
    return "Tài khoản này đang bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên hệ thống.";
  }
  if (raw === "RATE_LIMITED") {
    return "Quá nhiều yêu cầu đăng nhập liên tiếp. Vui lòng chờ 1 phút rồi thử lại.";
  }
  if (raw.startsWith("INVALID_CREDENTIALS:")) {
    const remaining = raw.split(":")[1];
    return `Email hoặc mật khẩu không chính xác. Còn ${remaining} lần thử trước khi tài khoản bị tạm khóa.`;
  }
  return "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.";
}

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@enterprise.vn", pass: "Admin@123" },
  { label: "Organizer", email: "organizer@enterprise.vn", pass: "Organizer@123" },
  { label: "Staff", email: "staff@enterprise.vn", pass: "Staff@123" },
];

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const resetSuccess = searchParams.get("reset") === "success";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        rememberMe: String(rememberMe),
        redirect: false,
      });

      if (res?.error) {
        setError(parseLoginError(res.code, res.error));
        setLoading(false);
        return;
      }

      // Đọc session mới để điều hướng chính xác theo vai trò & trạng thái đổi mật khẩu lần đầu
      let destination = "/admin";
      try {
        const sessionRes = await fetch("/api/auth/session", {
          cache: "no-store",
        });
        if (sessionRes.ok) {
          const session = await sessionRes.json();
          const u = session?.user as
            | { id: string; role: UserRole; mustChangePassword?: boolean }
            | undefined;
          if (u?.role) {
            if (u.mustChangePassword) {
              destination = "/admin/change-password";
            } else if (
              callbackUrl &&
              callbackUrl.startsWith("/admin") &&
              !callbackUrl.startsWith("//") &&
              canAccessAdminPath(u, callbackUrl.split("?")[0])
            ) {
              destination = callbackUrl;
            } else {
              destination = getDefaultRouteForRole(u.role);
            }
          }
        }
      } catch {
        // Fallback sang /admin để proxy xử lý tiếp
      }

      router.push(destination);
      router.refresh();
    } catch {
      setError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7835]">
          Xác thực quản trị
        </p>
        <h2 className="font-serif text-3xl font-normal tracking-tight text-slate-950">
          Đăng nhập hệ thống
        </h2>
        <p className="text-sm text-slate-500">
          Nhập thông tin tài khoản doanh nghiệp để tiếp tục làm việc.
        </p>
      </div>

      {resetSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Mật khẩu đã được đặt lại thành công. Bạn có thể đăng nhập ngay bây giờ.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200/90 bg-rose-50/80 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-medium uppercase tracking-wider text-slate-600"
          >
            Email công việc
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@enterprise.vn"
              required
              disabled={loading}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#B69049] focus:outline-none focus:ring-2 focus:ring-[#E2C58A]/35 disabled:bg-slate-50 disabled:opacity-60"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-medium uppercase tracking-wider text-slate-600"
            >
              Mật khẩu
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#8F6D2B] hover:text-slate-950 transition-colors"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#B69049] focus:outline-none focus:ring-2 focus:ring-[#E2C58A]/35 disabled:bg-slate-50 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={loading}
              className="h-4 w-4 rounded border-slate-300 text-slate-950 accent-[#0B1221] focus:ring-[#B69049]"
            />
            <span>Ghi nhớ đăng nhập</span>
          </label>
          <span className="text-[11px] text-slate-400">
            {rememberMe ? "Duy trì 30 ngày" : "Phiên 8 giờ"}
          </span>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group relative flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B1221] px-4 text-sm font-medium text-[#F5E6C8] shadow-sm transition-all hover:bg-[#152038] focus:outline-none focus:ring-2 focus:ring-[#B69049]/60 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#E2C58A]" />
              <span>Đang xác thực...</span>
            </>
          ) : (
            <>
              <span>Đăng nhập</span>
              <ArrowRight className="h-4 w-4 text-[#E2C58A] transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      {/* Tài khoản mẫu cho môi trường kiểm thử */}
      <div className="pt-4 border-t border-slate-200/80">
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2.5">
          Tài khoản mẫu (chọn nhanh)
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              disabled={loading}
              onClick={() => {
                setEmail(acc.email);
                setPassword(acc.pass);
                setError(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left transition-all hover:border-[#C5A059] hover:bg-[#FBF7EE] cursor-pointer"
            >
              <span className="block text-xs font-semibold text-slate-800">
                {acc.label}
              </span>
              <span className="block text-[10px] text-slate-400 truncate mt-0.5">
                {acc.email}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthSplitShell>
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-12 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Đang tải biểu mẫu...
          </div>
        }
      >
        <LoginFormContent />
      </Suspense>
    </AuthSplitShell>
  );
}
