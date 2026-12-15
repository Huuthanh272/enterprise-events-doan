import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function POST(req: NextRequest) {
  try {
    const authUser = await requirePermission("profile:manage");
    const body = await req.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    const dbUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, email: true, passwordHash: true, mustChangePassword: true },
    });

    if (!dbUser) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản" },
        { status: 404 }
      );
    }

    const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Mật khẩu hiện tại không chính xác" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: dbUser.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await logAudit({
      userId: dbUser.id,
      action: dbUser.mustChangePassword
        ? "FIRST_LOGIN_PASSWORD_CHANGED"
        : "CHANGE_PASSWORD",
      entity: "Auth",
      entityId: dbUser.id,
      meta: { email: dbUser.email },
    });

    return NextResponse.json({
      message: "Đổi mật khẩu thành công",
      mustChangePassword: false,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
