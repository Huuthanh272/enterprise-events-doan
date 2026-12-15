import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";
import { ServiceError } from "@/services/event.service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const reg = await prisma.registration.findUnique({
      where: { code },
      include: {
        event: { select: { id: true, title: true, endAt: true, status: true } },
        checkIn: { select: { id: true } },
      },
    });

    if (!reg) {
      throw new ServiceError("Không tìm thấy thông tin vé", 404);
    }

    if (reg.status !== "CONFIRMED") {
      throw new ServiceError(
        "Chỉ vé ở trạng thái Đã xác nhận (CONFIRMED) mới có thể xác nhận lại tham dự",
        400
      );
    }

    if (reg.checkIn) {
      return NextResponse.json({
        reconfirmed: true,
        message: "Bạn đã hoàn thành check-in sự kiện này.",
      });
    }

    const existing = await prisma.auditLog.findFirst({
      where: {
        action: "RECONFIRM_ATTENDANCE",
        entity: "Registration",
        entityId: reg.id,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!existing) {
      await logAudit({
        userId: null,
        action: "RECONFIRM_ATTENDANCE",
        entity: "Registration",
        entityId: reg.id,
        meta: {
          eventId: reg.event.id,
          eventTitle: reg.event.title,
          email: reg.email,
          fullName: reg.fullName,
        },
      });
    }

    return NextResponse.json({
      reconfirmed: true,
      reconfirmedAt: (existing?.createdAt ?? new Date()).toISOString(),
      message: "Cảm ơn bạn đã xác nhận chắc chắn tham dự sự kiện!",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
