import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { updateUserSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission("user:manage");
    const { id } = await params;
    const body = await req.json();
    const parsed = updateUserSchema.parse(body);

    const passwordHash = parsed.password
      ? await bcrypt.hash(parsed.password, 10)
      : undefined;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: parsed.name,
        role: parsed.role,
        active: parsed.active,
        mustChangePassword: parsed.mustChangePassword,
        passwordHash,
        ...(parsed.unlockAccount
          ? { failedLoginAttempts: 0, lockedUntil: null }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        active: true,
        mustChangePassword: true,
        failedLoginAttempts: true,
        lockedUntil: true,
      },
    });

    await logAudit({
      userId: admin.id,
      action: parsed.unlockAccount ? "UNLOCK_USER" : "UPDATE_USER",
      entity: "User",
      entityId: id,
      meta: {
        role: updated.role,
        active: updated.active,
        mustChangePassword: updated.mustChangePassword,
        unlocked: Boolean(parsed.unlockAccount),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission("user:manage");
    const { id } = await params;

    await prisma.user.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      action: "DELETE_USER",
      entity: "User",
      entityId: id,
    });

    return NextResponse.json({ message: "Đã xóa người dùng" });
  } catch (error) {
    return handleApiError(error);
  }
}
