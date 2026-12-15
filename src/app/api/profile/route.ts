import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function GET() {
  try {
    const authUser = await requirePermission("profile:manage");
    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        mustChangePassword: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy hồ sơ người dùng" },
        { status: 404 }
      );
    }

    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authUser = await requirePermission("profile:manage");
    const body = await req.json();
    const parsed = updateProfileSchema.parse(body);

    const normalizedAvatar =
      parsed.avatarUrl && parsed.avatarUrl.length > 0 ? parsed.avatarUrl : null;

    const updated = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        name: parsed.name,
        avatarUrl: normalizedAvatar,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        mustChangePassword: true,
        createdAt: true,
      },
    });

    await logAudit({
      userId: authUser.id,
      action: "UPDATE_PROFILE",
      entity: "User",
      entityId: authUser.id,
      meta: { name: updated.name, hasAvatar: Boolean(updated.avatarUrl) },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
