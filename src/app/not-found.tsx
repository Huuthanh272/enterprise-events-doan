import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070B14] px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF6A]/35 bg-slate-900/90 p-10 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D4AF6A]/40 bg-[#E8D2A6]/10 text-[#F3DFB6]">
          <Compass className="h-8 w-8" />
        </div>
        <p className="font-serif text-6xl font-normal text-[#F3DFB6]">404</p>
        <h1 className="mt-2 font-serif text-2xl font-normal text-white">
          Không tìm thấy trang
        </h1>
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">
          Đường dẫn bạn truy cập không tồn tại hoặc sự kiện đã kết thúc.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-6 py-3 text-sm font-semibold text-slate-950 hover:brightness-105 transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay về trang chủ
        </Link>
      </div>
    </div>
  );
}
