import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { createUserSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function GET() {
  try {
    await requirePermission("user:manage");
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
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
        createdAt: true,
      },
    });
    return NextResponse.json(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission("user:manage");
    const body = await req.json();
    const parsed = createUserSchema.parse(body);

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email.toLowerCase(),
        passwordHash,
        role: parsed.role,
        active: parsed.active ?? true,
        mustChangePassword: parsed.mustChangePassword ?? true,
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
        createdAt: true,
      },
    });

    await logAudit({
      userId: admin.id,
      action: "CREATE_USER",
      entity: "User",
      entityId: user.id,
      meta: {
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
