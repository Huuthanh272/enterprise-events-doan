import nodemailer from "nodemailer";

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "";
  const port = Number(process.env.SMTP_PORT || 1025);
  const user = process.env.SMTP_USER?.trim() || "";
  const rawPass = process.env.SMTP_PASS?.trim() || "";
  const pass = host.toLowerCase().includes("gmail.com")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;
  const rawFrom = process.env.SMTP_FROM?.trim() || "";
  const from =
    rawFrom && !(user && rawFrom.endsWith(".local"))
      ? rawFrom
      : user
      ? `Enterprise Events <${user}>`
      : "noreply@enterprise-events.local";
  return { host, port, user, pass, from };
}

function createTransporter() {
  const { host, port, user, pass } = getSmtpConfig();
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}

export interface MailAttachment {
  filename: string;
  content: Buffer | string;
  cid?: string;
  contentType?: string;
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  attachments?: MailAttachment[];
}

export interface SendMailResult {
  delivered: boolean;
  mode: "smtp" | "mock";
  error?: string;
}

export async function sendMail(options: SendMailOptions): Promise<SendMailResult> {
  const config = getSmtpConfig();
  const transporter = createTransporter();
  if (!transporter || process.env.NODE_ENV === "test") {
    console.log(`[MAIL_MOCK] To: ${options.to} | Subject: ${options.subject}`);
    return { delivered: true, mode: "mock" };
  }

  try {
    await transporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      attachments: options.attachments,
    });
    return { delivered: true, mode: "smtp" };
  } catch (error) {
    const errObj = error as {
      code?: string;
      message?: string;
      errors?: Array<{ code?: string; message?: string }>;
    };
    const code =
      errObj?.code ||
      errObj?.errors?.find((e) => e?.code)?.code ||
      "";
    const rawMsg =
      errObj?.message ||
      errObj?.errors?.map((e) => e?.message).filter(Boolean).join("; ") ||
      code ||
      "SMTP error";

    const isConnRefused =
      code === "ECONNREFUSED" ||
      code === "ESOCKET" ||
      rawMsg.includes("ECONNREFUSED");
    const isLocalPlaceholder =
      (config.host === "localhost" || config.host === "127.0.0.1") &&
      !config.user &&
      process.env.NODE_ENV !== "production";

    if (isConnRefused && isLocalPlaceholder) {
      console.log(
        `[MAIL_DEV_FALLBACK] Mailpit (${config.host}:${config.port}) chưa chạy -> chuyển sang chế độ thông báo nội bộ. To: ${options.to} | Subject: ${options.subject}`
      );
      return { delivered: true, mode: "mock" };
    }

    const friendlyError = isConnRefused
      ? `Không kết nối được máy chủ SMTP (${config.host}:${config.port}). Hãy bật Mailpit hoặc cấu hình Gmail SMTP trong file .env.`
      : code === "EAUTH" ||
        rawMsg.includes("EAUTH") ||
        rawMsg.includes("Invalid login")
      ? "Sai tài khoản hoặc mật khẩu ứng dụng SMTP (kiểm tra lại SMTP_USER / SMTP_PASS trong .env)."
      : rawMsg;
    console.warn(`[MAIL_WARN] Không thể gửi email tới ${options.to}:`, rawMsg);
    return {
      delivered: false,
      mode: "smtp",
      error: friendlyError,
    };
  }
}
