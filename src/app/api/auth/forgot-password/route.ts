import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forgotPasswordSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendMail } from "@/lib/mail";
import { logAudit } from "@/services/audit.service";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 phút

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const rl = checkRateLimit(`forgot-password:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau ${rl.retryAfterSeconds ?? 60} giây.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { email } = forgotPasswordSchema.parse(body);
    const normalizedEmail = email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, email: true, active: true },
    });

    // Luôn trả thông báo chung để tránh lộ thông tin tài khoản tồn tại hay không
    const genericMessage =
      "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu có hiệu lực trong 30 phút đã được gửi tới hộp thư của bạn.";

    if (!user || !user.active) {
      return NextResponse.json({ message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const origin =
      process.env.NEXTAUTH_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";
    const resetUrl = `${origin.replace(/\/$/, "")}/reset-password?token=${rawToken}`;

    await sendMail({
      to: user.email,
      subject: "[Enterprise Events] Yêu cầu đặt lại mật khẩu",
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a;">
          <h2 style="margin: 0 0 12px; color: #0f172a;">Đặt lại mật khẩu tài khoản</h2>
          <p>Xin chào <strong>${user.name}</strong>,</p>
          <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản quản trị của bạn tại <strong>Enterprise Events</strong>.</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="display: inline-block; background: #0f172a; color: #f3dfb6; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
              Đặt lại mật khẩu
            </a>
          </p>
          <p style="font-size: 13px; color: #475569;">Liên kết này có hiệu lực trong <strong>30 phút</strong> và chỉ sử dụng được một lần.</p>
          <p style="font-size: 12px; color: #64748b; word-break: break-all;">Nếu nút không hoạt động, hãy sao chép đường dẫn sau: ${resetUrl}</p>
          <p style="font-size: 12px; color: #94a3b8;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
        </div>
      `,
    });

    if (process.env.NODE_ENV !== "production") {
      console.log(`[RESET_PASSWORD_LINK] ${user.email} -> ${resetUrl}`);
    }

    await logAudit({
      userId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      entity: "Auth",
      entityId: user.id,
      meta: { email: user.email, expiresAt: expiresAt.toISOString() },
    });

    return NextResponse.json({ message: genericMessage });
  } catch (error) {
    return handleApiError(error);
  }
}
