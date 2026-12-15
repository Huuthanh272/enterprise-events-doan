"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070B14] px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-rose-500/35 bg-slate-900/90 p-10 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-400">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <p className="font-serif text-5xl font-normal text-rose-300">500</p>
        <h1 className="mt-2 font-serif text-2xl font-normal text-white">
          Đã xảy ra sự cố hệ thống
        </h1>
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">
          Hệ thống gặp lỗi ngoài ý muốn. Vui lòng thử tải lại hoặc quay về trang chủ.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-105 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Thử lại
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            <Home className="h-4 w-4" />
            Trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
