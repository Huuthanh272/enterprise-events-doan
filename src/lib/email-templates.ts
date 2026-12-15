/**
 * Escape dữ liệu đầu vào người dùng để chống HTML/XSS injection trong email.
 */
export function escapeHtml(input: string | null | undefined): string {
  if (!input) return "";
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBaseUrl(): string {
  return (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

function wrapBrandedLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f3ef;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2dfd7;box-shadow:0 8px 24px rgba(11,18,33,0.08);">
          <!-- Header Navy & Champagne -->
          <tr>
            <td style="background:linear-gradient(135deg,#070b14 0%,#111c33 100%);padding:26px 32px;border-bottom:2px solid #d4af6a;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display:inline-block;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e2c58a;font-weight:600;">ENTERPRISE EVENTS SUITE</span>
                    <h1 style="margin:6px 0 0;font-family:'Times New Roman',Times,serif;font-size:22px;font-weight:400;color:#ffffff;">${escapeHtml(title)}</h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.65;color:#1e293b;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8f7f3;padding:18px 32px;border-top:1px solid #eceae2;font-size:12px;color:#64748b;text-align:center;">
              © 2026 Enterprise Events Platform · Hệ thống Quản lý Sự kiện Doanh nghiệp<br/>
              Email này được gửi tự động, vui lòng không trả lời trực tiếp.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildRegistrationConfirmedEmail(params: {
  fullName: string;
  eventTitle: string;
  eventId: string;
  ticketName: string;
  startAtText: string;
  venueName: string;
  code: string;
  hasInlineQr?: boolean;
}) {
  const baseUrl = getBaseUrl();
  const ticketUrl = `${baseUrl}/tickets/${encodeURIComponent(params.code)}`;
  const calendarUrl = `${baseUrl}/api/events/${encodeURIComponent(params.eventId)}/calendar`;

  const qrBlock = params.hasInlineQr
    ? `<div style="margin:22px 0;padding:20px;background-color:#f8f7f3;border:1px solid #e2dfd7;border-radius:12px;text-align:center;">
        <img src="cid:ticket-qr@enterprise-events" alt="Mã QR Vé tham dự" width="200" height="200" style="display:block;margin:0 auto;border-radius:8px;background:#ffffff;padding:8px;border:1px solid #e2e8f0;" />
        <p style="margin:10px 0 0;font-size:12px;color:#475569;">Xuất trình mã QR này tại quầy check-in khi tham dự</p>
        <p style="margin:4px 0 0;font-family:monospace;font-size:11px;color:#64748b;">Mã vé: ${escapeHtml(params.code)}</p>
      </div>`
    : `<p style="margin:16px 0;font-family:monospace;font-size:13px;">Mã vé: <strong>${escapeHtml(params.code)}</strong></p>`;

  const body = `
    <p style="margin-top:0;">Xin chào <strong>${escapeHtml(params.fullName)}</strong>,</p>
    <p>Đăng ký tham dự sự kiện <strong>${escapeHtml(params.eventTitle)}</strong> của bạn đã được <span style="color:#047857;font-weight:600;">XÁC NHẬN</span>.</p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background-color:#faf9f6;border-radius:10px;border:1px solid #eae6dc;">
      <tr><td style="padding:12px 16px;font-size:13px;">
        <strong>Thời gian:</strong> ${escapeHtml(params.startAtText)}<br/>
        <strong>Địa điểm:</strong> ${escapeHtml(params.venueName)}<br/>
        <strong>Hạng vé:</strong> ${escapeHtml(params.ticketName)}
      </td></tr>
    </table>

    ${qrBlock}

    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 8px;">
      <tr>
        <td style="padding-right:10px;">
          <a href="${ticketUrl}" style="display:inline-block;background-color:#0b1221;color:#f3dfb6;text-decoration:none;font-weight:600;font-size:13px;padding:12px 22px;border-radius:10px;">
            Xem vé QR trực tuyến
          </a>
        </td>
        <td>
          <a href="${calendarUrl}" style="display:inline-block;background-color:#ffffff;color:#0b1221;border:1px solid #cbd5e1;text-decoration:none;font-weight:600;font-size:13px;padding:11px 18px;border-radius:10px;">
            Thêm vào lịch (.ics)
          </a>
        </td>
      </tr>
    </table>
  `;

  return wrapBrandedLayout(`Xác nhận vé: ${params.eventTitle}`, body);
}

export function buildWaitlistEmail(params: {
  fullName: string;
  eventTitle: string;
  code: string;
  waitlistPosition: number;
}) {
  const baseUrl = getBaseUrl();
  const ticketUrl = `${baseUrl}/tickets/${encodeURIComponent(params.code)}`;

  const body = `
    <p style="margin-top:0;">Xin chào <strong>${escapeHtml(params.fullName)}</strong>,</p>
    <p>Sự kiện <strong>${escapeHtml(params.eventTitle)}</strong> hiện đã hết suất chính thức. Đăng ký của bạn đã được ghi nhận vào <strong>Danh sách chờ (Waitlist)</strong>.</p>
    <div style="margin:18px 0;padding:16px;background-color:#fffbeb;border:1px solid #fde68a;border-radius:10px;text-align:center;">
      <span style="font-size:12px;color:#92400e;text-transform:uppercase;letter-spacing:1px;">Vị trí hàng chờ hiện tại của bạn</span>
      <div style="font-size:28px;font-weight:700;color:#b45309;margin-top:4px;">#${params.waitlistPosition}</div>
    </div>
    <p>Ngay khi có suất trống, hệ thống sẽ tự động chuyển trạng thái của bạn sang <strong>Xác nhận</strong> và gửi vé QR qua email.</p>
    <p style="margin-top:20px;">
      <a href="${ticketUrl}" style="display:inline-block;background-color:#0b1221;color:#f3dfb6;text-decoration:none;font-weight:600;font-size:13px;padding:12px 22px;border-radius:10px;">
        Theo dõi trạng thái đăng ký
      </a>
    </p>
  `;

  return wrapBrandedLayout(`Danh sách chờ: ${params.eventTitle}`, body);
}

export function buildEventReminder24hEmail(params: {
  fullName: string;
  eventTitle: string;
  eventId: string;
  startAtText: string;
  venueName: string;
  venueAddress: string;
  code: string;
  hasInlineQr?: boolean;
}) {
  const baseUrl = getBaseUrl();
  const ticketUrl = `${baseUrl}/tickets/${encodeURIComponent(params.code)}`;
  const calendarUrl = `${baseUrl}/api/events/${encodeURIComponent(params.eventId)}/calendar`;

  const body = `
    <p style="margin-top:0;">Xin chào <strong>${escapeHtml(params.fullName)}</strong>,</p>
    <p>Sự kiện <strong>${escapeHtml(params.eventTitle)}</strong> sẽ diễn ra trong chưa đầy <strong>24 giờ nữa</strong>. Chúng tôi rất mong được đón tiếp bạn!</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background-color:#faf9f6;border-radius:10px;border:1px solid #eae6dc;">
      <tr><td style="padding:12px 16px;font-size:13px;">
        <strong>Thời gian:</strong> ${escapeHtml(params.startAtText)}<br/>
        <strong>Địa điểm:</strong> ${escapeHtml(params.venueName)}<br/>
        <strong>Địa chỉ:</strong> ${escapeHtml(params.venueAddress)}
      </td></tr>
    </table>
    ${params.hasInlineQr
      ? `<div style="margin:20px 0;text-align:center;">
            <img src="cid:ticket-qr@enterprise-events" alt="Mã QR Check-in" width="180" height="180" style="display:block;margin:0 auto;border-radius:8px;border:1px solid #e2e8f0;padding:6px;background:#fff;" />
          </div>`
      : ""
    }
    <p style="margin-top:18px;">
      <a href="${ticketUrl}" style="display:inline-block;background-color:#0b1221;color:#f3dfb6;text-decoration:none;font-weight:600;font-size:13px;padding:12px 22px;border-radius:10px;margin-right:8px;">
        Xác nhận tham dự &amp; Mở vé QR
      </a>
      <a href="${calendarUrl}" style="display:inline-block;background-color:#ffffff;color:#0b1221;border:1px solid #cbd5e1;text-decoration:none;font-weight:600;font-size:13px;padding:11px 18px;border-radius:10px;">
        Thêm vào lịch
      </a>
    </p>
    <p style="margin-top:12px;font-size:12px;color:#64748b;">
      Nếu bạn có việc bận đột xuất, vui lòng bấm <strong>Hủy đăng ký</strong> trên trang vé để hệ thống tự động nhường suất cho khách trong Danh sách chờ.
    </p>
  `;

  return wrapBrandedLayout(`Nhắc lịch sự kiện (24h): ${params.eventTitle}`, body);
}

export function buildStaffAssignedEmail(params: {
  staffName: string;
  staffEmail?: string;
  tempPassword?: string;
  eventTitle: string;
  eventId: string;
  startAtText: string;
  endAtText: string;
  venueName: string;
  venueAddress: string;
  assignedByName: string;
  note?: string;
  customHeading?: string;
  isReminder?: boolean;
}) {
  const baseUrl = getBaseUrl();
  const checkInUrl = `${baseUrl}/admin/checkin`;
  const calendarUrl = `${baseUrl}/api/events/${encodeURIComponent(params.eventId)}/calendar`;

  const noteBlock = params.note?.trim()
    ? `<div style="margin:16px 0;padding:14px 16px;background-color:#fffbeb;border:1px solid #fde68a;border-radius:10px;font-size:13px;color:#78350f;">
        <strong>Nội dung / Ghi chú từ Ban Tổ chức:</strong><br/>
        <span style="white-space:pre-line;">${escapeHtml(params.note.trim())}</span>
      </div>`
    : "";

  const credentialsBlock =
    params.tempPassword && params.staffEmail
      ? `<div style="margin:16px 0;padding:14px 16px;background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;font-size:13px;color:#1e3a8a;line-height:1.7;">
          <strong>Thông tin đăng nhập tài khoản Nhân sự Check-in (STAFF):</strong><br/>
          <strong>Email:</strong> ${escapeHtml(params.staffEmail)}<br/>
          <strong>Mật khẩu tạm:</strong> <code style="background:#dbeafe;padding:2px 6px;border-radius:4px;">${escapeHtml(params.tempPassword)}</code><br/>
          <span style="font-size:12px;color:#3b82f6;">Vui lòng đổi mật khẩu ngay sau lần đăng nhập đầu tiên.</span>
        </div>`
      : "";

  const introText = params.isReminder
    ? `Ban Tổ chức gửi thông báo liên quan đến công tác phụ trách check-in cho sự kiện <strong>${escapeHtml(params.eventTitle)}</strong>.`
    : `Bạn vừa được <strong>${escapeHtml(params.assignedByName)}</strong> phân công phụ trách check-in QR cho sự kiện <strong>${escapeHtml(params.eventTitle)}</strong>.`;

  const body = `
    <p style="margin-top:0;">Xin chào <strong>${escapeHtml(params.staffName)}</strong>,</p>
    <p>${introText}</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#faf9f6;border-radius:12px;border:1px solid #eae6dc;">
      <tr>
        <td style="padding:14px 18px;font-size:13px;line-height:1.8;">
          <strong>Sự kiện:</strong> ${escapeHtml(params.eventTitle)}<br/>
          <strong>Thời gian bắt đầu:</strong> ${escapeHtml(params.startAtText)}<br/>
          <strong>Thời gian kết thúc:</strong> ${escapeHtml(params.endAtText)}<br/>
          <strong>Địa điểm:</strong> ${escapeHtml(params.venueName)}<br/>
          <strong>Địa chỉ:</strong> ${escapeHtml(params.venueAddress)}<br/>
          <strong>Người phân công:</strong> ${escapeHtml(params.assignedByName)}
        </td>
      </tr>
    </table>
    ${noteBlock}
    ${credentialsBlock}
    <p style="font-size:13px;color:#475569;">Vui lòng đăng nhập hệ thống trước giờ đón khách để mở giao diện quét mã QR Check-in và kiểm tra danh sách sự kiện được giao.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:20px;">
      <tr>
        <td style="padding-right:10px;">
          <a href="${checkInUrl}" style="display:inline-block;background-color:#0b1221;color:#f3dfb6;text-decoration:none;font-weight:600;font-size:13px;padding:12px 22px;border-radius:10px;">
            Mở trang Quét QR Check-in
          </a>
        </td>
        <td>
          <a href="${calendarUrl}" style="display:inline-block;background-color:#ffffff;color:#0b1221;border:1px solid #cbd5e1;text-decoration:none;font-weight:600;font-size:13px;padding:11px 18px;border-radius:10px;">
            Thêm vào lịch (.ics)
          </a>
        </td>
      </tr>
    </table>
  `;

  const heading =
    params.customHeading?.trim() ||
    (params.isReminder
      ? `Nhắc lịch phân công Check-in: ${params.eventTitle}`
      : `Thông báo phân công Check-in: ${params.eventTitle}`);

  return wrapBrandedLayout(heading, body);
}

export function buildStaffUnassignedEmail(params: {
  staffName: string;
  eventTitle: string;
  startAtText: string;
  venueName: string;
  updatedByName: string;
  reason?: string;
}) {
  const reasonBlock = params.reason?.trim()
    ? `<div style="margin:16px 0;padding:14px 16px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:13px;color:#334155;">
        <strong>Ghi chú:</strong> ${escapeHtml(params.reason.trim())}
      </div>`
    : "";

  const body = `
    <p style="margin-top:0;">Xin chào <strong>${escapeHtml(params.staffName)}</strong>,</p>
    <p><strong>${escapeHtml(params.updatedByName)}</strong> đã cập nhật lại lịch phân công: bạn không còn phụ trách check-in cho sự kiện <strong>${escapeHtml(params.eventTitle)}</strong>.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background-color:#faf9f6;border-radius:10px;border:1px solid #eae6dc;">
      <tr>
        <td style="padding:12px 16px;font-size:13px;line-height:1.7;">
          <strong>Sự kiện:</strong> ${escapeHtml(params.eventTitle)}<br/>
          <strong>Thời gian:</strong> ${escapeHtml(params.startAtText)}<br/>
          <strong>Địa điểm:</strong> ${escapeHtml(params.venueName)}
        </td>
      </tr>
    </table>
    ${reasonBlock}
    <p style="font-size:13px;color:#475569;">Nếu có thắc mắc, vui lòng liên hệ trực tiếp với Ban Tổ chức sự kiện.</p>
  `;

  return wrapBrandedLayout(`Cập nhật phân công: ${params.eventTitle}`, body);
}
