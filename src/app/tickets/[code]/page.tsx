import { notFound } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { CancelTicketButton } from "@/components/cancel-ticket-button";
import { CertificateButton } from "@/components/certificate-button";
import { ReconfirmTicketButton } from "@/components/reconfirm-ticket-button";
import { TicketPassActions } from "@/components/ticket-pass-actions";
import { prisma } from "@/lib/db";
import { getRegistrationByCode } from "@/services/registration.service";
import { generateQrDataUrl } from "@/lib/qr";
import { formatDateTime } from "@/lib/utils";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const reg = await getRegistrationByCode(code);

  if (!reg) {
    notFound();
  }

  const [qrDataUrl, reconfirmLog] = await Promise.all([
    reg.status === "CONFIRMED" ? generateQrDataUrl(reg.code) : Promise.resolve(null),
    reg.status === "CONFIRMED" && !reg.checkIn
      ? prisma.auditLog.findFirst({
          where: {
            action: "RECONFIRM_ATTENDANCE",
            entity: "Registration",
            entityId: reg.id,
          },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);
  const isReconfirmed = Boolean(reconfirmLog);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-10 space-y-6">
        <Link
          href="/"
          className="no-print inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Trang chủ sự kiện
        </Link>

        {/* Boarding Pass Container */}
        <div className="overflow-hidden rounded-3xl border border-[#D4AF6A]/45 bg-white dark:bg-slate-900 shadow-2xl">
          {/* Top Boarding Pass Header */}
          <div className="bg-gradient-to-r from-[#070B14] via-[#0F182D] to-[#17223B] p-6 sm:p-8 text-white border-b-2 border-[#D4AF6A]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E2C58A]">
                <Sparkles className="h-3.5 w-3.5" />
                ENTERPRISE BOARDING PASS
              </span>

              {reg.status === "CONFIRMED" && (
                <Badge variant="success" className="gap-1 px-3 py-1 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã xác nhận (CONFIRMED)
                </Badge>
              )}
              {reg.status === "WAITLIST" && (
                <Badge variant="warning" className="gap-1 px-3 py-1 text-xs">
                  <Clock className="h-3.5 w-3.5" />
                  Danh sách chờ #{reg.waitlistPosition ?? 1}
                </Badge>
              )}
              {reg.status === "CANCELLED" && (
                <Badge variant="destructive" className="gap-1 px-3 py-1 text-xs">
                  <XCircle className="h-3.5 w-3.5" />
                  Đã hủy (CANCELLED)
                </Badge>
              )}
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-normal leading-snug text-white">
              {reg.event.title}
            </h1>

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#D4AF6A]" />
                {formatDateTime(reg.event.startAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#D4AF6A]" />
                {reg.event.venue.name}
              </span>
            </div>
          </div>

          {/* Attendee Info Section */}
          <div className="p-6 sm:p-8 grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Khách tham dự
              </p>
              <p className="font-semibold text-base text-slate-900 dark:text-white mt-0.5">
                {reg.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {reg.email}
              </p>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Công ty / Tổ chức
              </p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {reg.company}
              </p>
              {reg.jobTitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {reg.jobTitle}
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Hạng vé
              </p>
              <p className="font-semibold text-[#8F6D2B] dark:text-[#F3DFB6] mt-0.5">
                {reg.ticketType.name}
              </p>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Địa chỉ hội trường
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {reg.event.venue.address}
              </p>
            </div>
          </div>

          {/* Perforated Boarding Pass Divider */}
          <div className="relative flex items-center px-6">
            <div className="h-6 w-6 -ml-9 rounded-full bg-[#FAF9F6] dark:bg-slate-950 border-r border-[#D4AF6A]/35" />
            <div className="flex-1 border-t-2 border-dashed border-slate-200 dark:border-slate-700 mx-2" />
            <div className="h-6 w-6 -mr-9 rounded-full bg-[#FAF9F6] dark:bg-slate-950 border-l border-[#D4AF6A]/35" />
          </div>

          {/* QR / Waitlist Section */}
          <div className="p-6 sm:p-8 space-y-5">
            {qrDataUrl && (
              <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-950/70 p-6 border border-slate-200 dark:border-slate-800">
                <img
                  src={qrDataUrl}
                  alt="Mã QR Vé tham dự"
                  className="w-56 h-56 rounded-xl shadow-md bg-white p-2.5"
                />
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  QR được ký số bảo mật HMAC-SHA256
                </div>
                <p className="mt-1 text-xs font-mono text-slate-500">
                  Mã vé: {reg.code}
                </p>
                {reg.checkIn ? (
                  <Badge variant="success" className="mt-3">
                    Đã check-in lúc {formatDateTime(reg.checkIn.checkedAt)}
                  </Badge>
                ) : (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Xuất trình mã QR này tại quầy check-in khi tham dự
                  </p>
                )}
              </div>
            )}

            {reg.status === "WAITLIST" && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/40 p-5 text-sm text-amber-900 dark:text-amber-200">
                Bạn đang ở vị trí{" "}
                <strong className="text-base">#{reg.waitlistPosition ?? 1}</strong>{" "}
                trong <strong>Danh sách chờ</strong>. Khi có suất trống, hệ thống
                sẽ tự động chuyển bạn sang trạng thái Xác nhận và gửi vé QR qua
                email.
              </div>
            )}

            {reg.status === "CONFIRMED" && !reg.checkIn && (
              <ReconfirmTicketButton
                code={reg.code}
                initialReconfirmed={isReconfirmed}
              />
            )}

            {reg.status === "CONFIRMED" && (
              <TicketPassActions
                eventId={reg.event.id}
                eventTitle={reg.event.title}
                ticketCode={reg.code}
                fullName={reg.fullName}
              />
            )}

            {reg.checkIn && (
              <CertificateButton
                fullName={reg.fullName}
                company={reg.company}
                jobTitle={reg.jobTitle}
                eventTitle={reg.event.title}
                venueName={reg.event.venue.name}
                checkedAtText={formatDateTime(reg.checkIn.checkedAt)}
                ticketCode={reg.code}
                qrDataUrl={qrDataUrl}
              />
            )}

            {reg.status !== "CANCELLED" && !reg.checkIn && (
              <div className="no-print pt-2 border-t border-slate-100 dark:border-slate-800">
                <CancelTicketButton code={reg.code} />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
