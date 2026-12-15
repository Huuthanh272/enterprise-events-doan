"use client";

import { Award } from "lucide-react";

function escapeCertHtml(input: string | null | undefined): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function CertificateButton({
  fullName,
  company,
  jobTitle,
  eventTitle,
  venueName,
  checkedAtText,
  ticketCode,
  qrDataUrl,
}: {
  fullName: string;
  company: string;
  jobTitle?: string | null;
  eventTitle: string;
  venueName: string;
  checkedAtText: string;
  ticketCode: string;
  qrDataUrl?: string | null;
}) {
  function handlePrintCertificate() {
    const w = window.open("", "_blank", "width=960,height=700");
    if (!w) return;

    const safeName = escapeCertHtml(fullName);
    const safeCompany = escapeCertHtml(company);
    const safeJob = escapeCertHtml(jobTitle);
    const safeEvent = escapeCertHtml(eventTitle);
    const safeVenue = escapeCertHtml(venueName);
    const safeChecked = escapeCertHtml(checkedAtText);
    const safeCode = escapeCertHtml(ticketCode);
    const roleLine = safeJob ? `${safeJob} · ${safeCompany}` : safeCompany;

    w.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Chứng nhận Tham dự - ${safeName}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #0f172a; font-family: 'Times New Roman', Georgia, serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
  .cert { width: 920px; background: #faf9f6; border: 3px solid #0b1221; padding: 14px; box-shadow: 0 20px 50px rgba(0,0,0,0.35); }
  .inner { border: 2px solid #d4af6a; padding: 44px 56px; text-align: center; position: relative; background: radial-gradient(circle at top, #ffffff 0%, #faf9f6 100%); }
  .brand { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 4px; text-transform: uppercase; color: #9a7835; margin-bottom: 10px; }
  .title { font-size: 38px; font-weight: 700; color: #070b14; margin: 0; letter-spacing: 1px; text-transform: uppercase; }
  .sub { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #64748b; margin: 10px 0 26px; letter-spacing: 2px; text-transform: uppercase; }
  .lead { font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; color: #475569; margin: 0 0 10px; }
  .name { font-size: 36px; font-weight: 700; color: #0b1221; margin: 4px 0 6px; border-bottom: 1.5px solid #d4af6a; display: inline-block; padding: 0 28px 6px; }
  .org { font-family: 'Segoe UI', Arial, sans-serif; font-size: 15px; color: #334155; font-weight: 600; margin: 4px 0 24px; }
  .event { font-size: 24px; font-weight: 700; color: #1e3a8a; margin: 8px 0 10px; }
  .meta { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #475569; margin: 0 0 32px; }
  .footer { display: flex; align-items: flex-end; justify-content: space-between; border-top: 1px dashed #cbd5e1; padding-top: 20px; margin-top: 10px; text-align: left; font-family: 'Segoe UI', Arial, sans-serif; }
  .verify { display: flex; align-items: center; gap: 12px; font-size: 11px; color: #475569; }
  .verify img { width: 64px; height: 64px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 3px; background: #fff; }
  .sig { text-align: right; font-size: 12px; color: #0f172a; }
  .sig strong { display: block; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #9a7835; margin-bottom: 6px; }
  @media print { body { background: #ffffff; padding: 0; min-height: auto; } .cert { box-shadow: none; width: 100%; } }
</style>
</head>
<body>
  <div class="cert">
    <div class="inner">
      <div class="brand">Enterprise Events Suite</div>
      <h1 class="title">Giấy Chứng Nhận Tham Dự</h1>
      <div class="sub">Certificate of Attendance</div>
      <p class="lead">Trân trọng chứng nhận</p>
      <div class="name">${safeName}</div>
      <div class="org">${roleLine}</div>
      <p class="lead">Đã tham dự và hoàn thành check-in chính thức tại sự kiện</p>
      <div class="event">${safeEvent}</div>
      <div class="meta">Địa điểm: ${safeVenue} &nbsp;·&nbsp; Xác thực check-in lúc: ${safeChecked}</div>
      <div class="footer">
        <div class="verify">
          ${qrDataUrl ? `<img src="${escapeCertHtml(qrDataUrl)}" alt="QR xác thực" />` : ""}
          <div>
            <strong style="color:#0f172a;">Xác thực chữ ký số HMAC-SHA256</strong><br/>
            Mã chứng nhận: <span style="font-family:Consolas,monospace;">${safeCode}</span>
          </div>
        </div>
        <div class="sig">
          <strong>Ban Tổ Chức Sự Kiện</strong>
          Enterprise Events Verified Record
        </div>
      </div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    w.document.close();
  }

  return (
    <button
      type="button"
      onClick={handlePrintCertificate}
      className="no-print inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF6A] bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm hover:brightness-105 transition-all cursor-pointer"
    >
      <Award className="h-4 w-4" />
      Tải Giấy Chứng nhận Tham dự (PDF)
    </button>
  );
}
