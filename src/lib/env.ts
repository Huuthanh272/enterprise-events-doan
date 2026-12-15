const WEAK_SECRETS = new Set([
  "change-me-in-production-32-chars-minimum",
  "change-me-to-a-random-32-char-secret",
  "super-secret-dev-key-change-in-production-32chars",
]);

/**
 * Xác thực AUTH_SECRET mạnh khi chạy ở môi trường production.
 */
export function assertStrongProductionSecret(
  secret = process.env.AUTH_SECRET,
  nodeEnv = process.env.NODE_ENV
): void {
  if (nodeEnv !== "production") return;
  if (!secret || secret.length < 32 || WEAK_SECRETS.has(secret)) {
    throw new Error(
      "AUTH_SECRET không đạt chuẩn bảo mật production (cần tối thiểu 32 ký tự ngẫu nhiên, không dùng giá trị mặc định)."
    );
  }
}
