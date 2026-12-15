import crypto from "crypto";
import QRCode from "qrcode";

const QR_VERSION_PREFIX = "EE1";

function getQrSigningSecret(): string {
  return (
    process.env.QR_HMAC_SECRET ||
    process.env.AUTH_SECRET ||
    "enterprise-events-qr-fallback-secret"
  );
}

/**
 * Sinh token mã vé ngẫu nhiên không đoán được (32 ký tự hex).
 */
export function generateQrToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

/**
 * Tạo payload QR có chữ ký HMAC-SHA256 để chống giả mạo mã vé.
 * Định dạng: EE1.<code>.<signature24>
 */
export function signQrPayload(code: string): string {
  const sig = crypto
    .createHmac("sha256", getQrSigningSecret())
    .update(code)
    .digest("hex")
    .slice(0, 24);
  return `${QR_VERSION_PREFIX}.${code}.${sig}`;
}

/**
 * Xác thực payload QR:
 * - Nếu có tiền tố EE1. -> bắt buộc khớp chữ ký HMAC (timingSafeEqual).
 * - Nếu nhập mã thủ công 32 ký tự hex -> cho phép tra cứu trực tiếp.
 */
export function verifyQrPayload(rawInput: string): {
  valid: boolean;
  code: string;
  signed: boolean;
} {
  const trimmed = rawInput.trim();
  if (trimmed.startsWith(`${QR_VERSION_PREFIX}.`)) {
    const parts = trimmed.split(".");
    if (parts.length !== 3) {
      return { valid: false, code: "", signed: true };
    }
    const [, code, providedSig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", getQrSigningSecret())
      .update(code)
      .digest("hex")
      .slice(0, 24);

    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, code: "", signed: true };
    }
    return { valid: true, code, signed: true };
  }

  return { valid: trimmed.length >= 6, code: trimmed, signed: false };
}

/**
 * Tạo ảnh QR dạng Data URL (PNG base64) từ payload đã ký HMAC.
 */
export async function generateQrDataUrl(code: string): Promise<string> {
  const payload = signQrPayload(code);
  return QRCode.toDataURL(payload, {
    width: 300,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0B1221",
      light: "#FFFFFF",
    },
  });
}

/**
 * Tạo buffer PNG của mã QR (dùng nhúng CID inline trong email).
 */
export async function generateQrPngBuffer(code: string): Promise<Buffer> {
  const payload = signQrPayload(code);
  return QRCode.toBuffer(payload, {
    type: "png",
    width: 260,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0B1221",
      light: "#FFFFFF",
    },
  });
}
