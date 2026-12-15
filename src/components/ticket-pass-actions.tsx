"use client";

import { Printer, CalendarPlus, Wallet } from "lucide-react";

export function TicketPassActions({
  eventId,
  eventTitle,
  ticketCode,
  fullName,
}: {
  eventId: string;
  eventTitle: string;
  ticketCode: string;
  fullName: string;
}) {
  function handleDownloadWalletPass() {
    const passData = {
      formatVersion: 1,
      organizationName: "Enterprise Events",
      description: eventTitle,
      serialNumber: ticketCode,
      attendee: fullName,
      walletHint: "Apple Wallet / Google Wallet Boarding Pass Metadata",
      issuedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(passData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enterprise-pass-${ticketCode.slice(0, 8)}.wallet.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="no-print grid gap-2.5 sm:grid-cols-3">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-gradient-to-r dark:from-[#D4AF6A] dark:to-[#E8D2A6] px-4 py-2.5 text-xs font-semibold text-[#F3DFB6] dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
      >
        <Printer className="h-4 w-4" />
        Tải vé PDF / In
      </button>

      <button
        type="button"
        onClick={handleDownloadWalletPass}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF6A]/50 bg-[#E8D2A6]/15 px-4 py-2.5 text-xs font-semibold text-[#8F6D2B] dark:text-[#F3DFB6] hover:bg-[#E8D2A6]/25 transition-colors cursor-pointer"
      >
        <Wallet className="h-4 w-4" />
        Apple / Google Wallet
      </button>

      <a
        href={`/api/events/${eventId}/calendar`}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4AF6A] transition-colors"
      >
        <CalendarPlus className="h-4 w-4" />
        Thêm vào lịch (.ics)
      </a>
    </div>
  );
}
