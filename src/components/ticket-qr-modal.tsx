"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TicketPassActions } from "@/components/ticket-pass-actions";
import { CancelTicketButton } from "@/components/cancel-ticket-button";
import { CertificateButton } from "@/components/certificate-button";
import { formatDateTime } from "@/lib/utils";

interface TicketModalData {
  id: string;
  code: string;
  status: "CONFIRMED" | "WAITLIST" | "CANCELLED";
  fullName: string;
  email: string;
  company: string;
  jobTitle: string | null;
  waitlistPosition: number | null;
  qrDataUrl: string | null;
  event: {
    id: string;
    title: string;
    startAt: string;
    venue: {
      name: string;
      address: string;
    };
  };
  ticketType: {
    name: string;
  };
  checkIn: {
    checkedAt: string;
  } | null;
}

export function TicketQrModalTrigger({
  code,
  label = "Xem vé QR",
}: {
  code: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<TicketModalData | null>(null);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    async function loadTicket() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/tickets/${encodeURIComponent(code)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Không thể tải thông tin vé QR");
        }
        if (!cancelled) {
          setTicket(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Không thể tải thông tin vé QR"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTicket();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("ticket-modal-open");

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelled = true;
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove("ticket-modal-open");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, code]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center rounded-md bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 text-xs font-medium text-amber-400 hover:bg-amber-500/25 transition-colors cursor-pointer"
      >
        {label}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="ticket-modal-portal fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết vé QR"
          >
            {/* Backdrop */}
            <div
              className="no-print fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Modal Body */}
            <div className="relative z-10 my-auto w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl">
              {/* Close button */}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="no-print absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-950/60 text-white/90 backdrop-blur-md hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              {loading && !ticket ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-[#D4AF6A]/45 bg-white p-14 text-slate-700 shadow-2xl">
                  <Loader2 className="h-8 w-8 animate-spin text-[#9A7835]" />
                  <p className="text-sm font-medium">Đang tải thông tin vé QR...</p>
                </div>
              ) : error ? (
                <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-2xl">
                  <p className="text-sm font-medium text-rose-600">{error}</p>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              ) : (
                ticket && (
                  <div className="overflow-hidden rounded-3xl border border-[#D4AF6A]/45 bg-white text-slate-900 shadow-2xl">
                    {/* Top Boarding Pass Header */}
                    <div className="bg-gradient-to-r from-[#070B14] via-[#0F182D] to-[#17223B] p-6 sm:p-8 pr-14 text-white border-b-2 border-[#D4AF6A]">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E2C58A]">
                          <Sparkles className="h-3.5 w-3.5" />
                          ENTERPRISE BOARDING PASS
                        </span>

                        {ticket.status === "CONFIRMED" && (
                          <Badge
                            variant="success"
                            className="gap-1 px-3 py-1 text-xs"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Đã xác nhận (CONFIRMED)
                          </Badge>
                        )}
                        {ticket.status === "WAITLIST" && (
                          <Badge
                            variant="warning"
                            className="gap-1 px-3 py-1 text-xs"
                          >
                            <Clock className="h-3.5 w-3.5" />
                            Danh sách chờ #{ticket.waitlistPosition ?? 1}
                          </Badge>
                        )}
                        {ticket.status === "CANCELLED" && (
                          <Badge
                            variant="destructive"
                            className="gap-1 px-3 py-1 text-xs"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Đã hủy (CANCELLED)
                          </Badge>
                        )}
                      </div>

                      <h2 className="font-serif text-2xl sm:text-3xl font-normal leading-snug text-white">
                        {ticket.event.title}
                      </h2>

                      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-[#D4AF6A]" />
                          {formatDateTime(ticket.event.startAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#D4AF6A]" />
                          {ticket.event.venue.name}
                        </span>
                      </div>
                    </div>

                    {/* Attendee Info Section */}
                    <div className="p-6 sm:p-8 grid gap-4 sm:grid-cols-2 text-sm bg-white">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Khách tham dự
                        </p>
                        <p className="font-semibold text-base text-slate-900 mt-0.5">
                          {ticket.fullName}
                        </p>
                        <p className="text-xs text-slate-500">{ticket.email}</p>
                      </div>

                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Công ty / Tổ chức
                        </p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {ticket.company}
                        </p>
                        {ticket.jobTitle && (
                          <p className="text-xs text-slate-500">
                            {ticket.jobTitle}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Hạng vé
                        </p>
                        <p className="font-semibold text-[#8F6D2B] mt-0.5">
                          {ticket.ticketType.name}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Địa chỉ hội trường
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {ticket.event.venue.address}
                        </p>
                      </div>
                    </div>

                    {/* Perforated Boarding Pass Divider */}
                    <div className="relative flex items-center px-6 bg-white">
                      <div className="h-6 w-6 -ml-9 rounded-full bg-slate-950/75 border-r border-[#D4AF6A]/35" />
                      <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-2" />
                      <div className="h-6 w-6 -mr-9 rounded-full bg-slate-950/75 border-l border-[#D4AF6A]/35" />
                    </div>

                    {/* QR / Waitlist Section */}
                    <div className="p-6 sm:p-8 space-y-5 bg-white">
                      {ticket.qrDataUrl && (
                        <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 border border-slate-200">
                          <img
                            src={ticket.qrDataUrl}
                            alt="Mã QR Vé tham dự"
                            className="w-56 h-56 rounded-xl shadow-md bg-white p-2.5"
                          />
                          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <ShieldCheck className="h-4 w-4" />
                            QR được ký số bảo mật HMAC-SHA256
                          </div>
                          <p className="mt-1 text-xs font-mono text-slate-500">
                            Mã vé: {ticket.code}
                          </p>
                          {ticket.checkIn ? (
                            <Badge variant="success" className="mt-3">
                              Đã check-in lúc{" "}
                              {formatDateTime(ticket.checkIn.checkedAt)}
                            </Badge>
                          ) : (
                            <p className="mt-2 text-xs text-slate-500">
                              Xuất trình mã QR này tại quầy check-in khi tham dự
                            </p>
                          )}
                        </div>
                      )}

                      {ticket.status === "WAITLIST" && (
                        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 text-sm text-amber-900">
                          Khách đang ở vị trí{" "}
                          <strong className="text-base">
                            #{ticket.waitlistPosition ?? 1}
                          </strong>{" "}
                          trong <strong>Danh sách chờ</strong>. Khi có suất trống,
                          hệ thống sẽ tự động chuyển sang trạng thái Xác nhận và
                          gửi vé QR qua email.
                        </div>
                      )}

                      {ticket.status === "CONFIRMED" && (
                        <TicketPassActions
                          eventId={ticket.event.id}
                          eventTitle={ticket.event.title}
                          ticketCode={ticket.code}
                          fullName={ticket.fullName}
                        />
                      )}

                      {ticket.checkIn && (
                        <CertificateButton
                          fullName={ticket.fullName}
                          company={ticket.company}
                          jobTitle={ticket.jobTitle}
                          eventTitle={ticket.event.title}
                          venueName={ticket.event.venue.name}
                          checkedAtText={formatDateTime(ticket.checkIn.checkedAt)}
                          ticketCode={ticket.code}
                          qrDataUrl={ticket.qrDataUrl}
                        />
                      )}

                      {ticket.status !== "CANCELLED" && !ticket.checkIn && (
                        <div className="no-print pt-2 border-t border-slate-100">
                          <CancelTicketButton
                            code={ticket.code}
                            onCancelled={() => setOpen(false)}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
