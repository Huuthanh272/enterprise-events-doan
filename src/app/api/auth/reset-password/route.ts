import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { resetPasswordSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: { select: { id: true, email: true, active: true } },
      },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt <= now ||
      !resetRecord.user.active
    ) {
      return NextResponse.json(
        {
          error:
            "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (30 phút). Vui lòng gửi yêu cầu mới.",
        },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: {
          passwordHash,
          mustChangePassword: false,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: now },
      }),
    ]);

    await logAudit({
      userId: resetRecord.userId,
      action: "PASSWORD_RESET_COMPLETED",
      entity: "Auth",
      entityId: resetRecord.userId,
      meta: { email: resetRecord.user.email },
    });

    return NextResponse.json({
      message: "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
