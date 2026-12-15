"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Ticket,
  Search,
  X,
  Loader2,
  ExternalLink,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface LookedUpTicket {
  code: string;
  fullName: string;
  status: "CONFIRMED" | "WAITLIST" | "CANCELLED";
  checkedInAt: string | null;
  ticketName: string;
  eventTitle: string;
  eventStartAt: string;
  venueName: string;
}

export function TicketLookupButton() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<LookedUpTicket[] | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function closeModal() {
    setOpen(false);
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 4) {
      setError("Vui lòng nhập đầy đủ Email đã đăng ký hoặc Mã vé.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tickets/lookup?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể tra cứu vé.");
        setResults(null);
      } else {
        setResults(data.tickets ?? []);
      }
    } catch {
      setError("Lỗi kết nối mạng. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4AF6A] hover:text-[#9A7835] dark:hover:text-[#F3DFB6] transition-colors cursor-pointer"
      >
        <Ticket className="h-4 w-4 text-[#9A7835] dark:text-[#D4AF6A]" />
        <span className="hidden sm:inline">Tra cứu vé</span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onClick={closeModal}
          >
            <div
              className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8D2A6]/20 text-[#9A7835] dark:text-[#F3DFB6]">
                    <Ticket className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Tra cứu Vé QR &amp; Chứng nhận
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Nhập Email đã đăng ký hoặc Mã vé của bạn
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 transition-colors cursor-pointer"
                  aria-label="Đóng hộp thoại"
                  title="Đóng (Esc)"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="vd: ten@congty.vn hoặc EE-2026-..."
                      className="h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-9 text-sm text-slate-900 dark:text-white focus:border-[#D4AF6A] focus:outline-none"
                      autoFocus
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setError(null);
                          setResults(null);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                        aria-label="Xóa nội dung"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-slate-950 dark:bg-gradient-to-r dark:from-[#D4AF6A] dark:to-[#E8D2A6] px-4 text-sm font-semibold text-[#F3DFB6] dark:text-slate-950 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Tìm vé"
                    )}
                  </button>
                </form>

                {error && (
                  <p className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                    {error}
                  </p>
                )}

                {results !== null && (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {results.length === 0 ? (
                      <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-6">
                        Không tìm thấy vé nào khớp với thông tin vừa nhập.
                      </p>
                    ) : (
                      results.map((t) => (
                        <Link
                          key={t.code}
                          href={`/tickets/${t.code}`}
                          onClick={closeModal}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 hover:border-[#D4AF6A] transition-all"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-[#9A7835] dark:text-[#F3DFB6]">
                                {t.code}
                              </span>
                              <span className="rounded-full bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                                {t.ticketName}
                              </span>
                              {t.checkedInAt ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Đã Check-in
                                </span>
                              ) : t.status === "WAITLIST" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                  <Clock className="h-3 w-3" />
                                  Danh sách chờ
                                </span>
                              ) : null}
                            </div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                              {t.eventTitle}
                            </p>
                            <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(t.eventStartAt).toLocaleDateString("vi-VN")}
                              </span>
                              <span className="inline-flex items-center gap-1 truncate">
                                <MapPin className="h-3 w-3" />
                                {t.venueName}
                              </span>
                            </p>
                          </div>
                          <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 mt-1" />
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
