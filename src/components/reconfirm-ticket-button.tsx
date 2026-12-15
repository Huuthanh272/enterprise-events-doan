"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

export function ReconfirmTicketButton({
  code,
  initialReconfirmed = false,
}: {
  code: string;
  initialReconfirmed?: boolean;
}) {
  const [reconfirmed, setReconfirmed] = useState(initialReconfirmed);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleReconfirm() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/registrations/${encodeURIComponent(code)}/reconfirm`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể xác nhận tham dự");
        return;
      }
      setReconfirmed(true);
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  if (reconfirmed) {
    return (
      <div className="no-print flex items-center justify-center gap-2 rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Bạn đã xác nhận chắc chắn tham dự sự kiện này
      </div>
    );
  }

  return (
    <div className="no-print space-y-1.5">
      {error && <p className="text-xs text-rose-600 text-center">{error}</p>}
      <button
        type="button"
        disabled={loading}
        onClick={handleReconfirm}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        Tôi chắc chắn tham dự (Xác nhận giữ suất)
      </button>
    </div>
  );
}
