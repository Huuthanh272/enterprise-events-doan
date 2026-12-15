import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assertPermission, type AuthUser } from "@/lib/auth";
import { verifyQrPayload } from "@/lib/qr";
import { ServiceError } from "@/services/event.service";
import { logAudit } from "@/services/audit.service";

export class CheckInDuplicateError extends ServiceError {
  registration: {
    id: string;
    fullName: string;
    email: string;
    company: string;
    ticketType: string;
    eventTitle: string;
    checkedAt: string;
  };

  constructor(
    message: string,
    registration: CheckInDuplicateError["registration"]
  ) {
    super(message, 409);
    this.registration = registration;
  }
}

export async function performCheckIn(
  rawCode: string,
  staff: AuthUser,
  expectedEventId?: string
) {
  const verified = verifyQrPayload(rawCode);
  if (!verified.valid) {
    throw new ServiceError(
      "Chữ ký bảo mật QR không hợp lệ hoặc mã vé đã bị giả mạo",
      400
    );
  }

  const reg = await prisma.registration.findUnique({
    where: { code: verified.code },
    include: {
      event: {
        include: {
          assignedStaff: { select: { id: true } },
        },
      },
      ticketType: true,
      checkIn: true,
    },
  });

  if (!reg) {
    throw new ServiceError("Mã vé không tồn tại trong hệ thống", 404);
  }

  if (expectedEventId && reg.eventId !== expectedEventId) {
    throw new ServiceError(
      `Vé này thuộc sự kiện "${reg.event.title}", không phải sự kiện đang chọn`,
      400
    );
  }

  // Kiểm tra quyền check-in sự kiện qua ma trận phân quyền tập trung
  assertPermission(
    staff,
    "checkin:perform",
    reg.event,
    "Bạn không được phân công check-in sự kiện này"
  );

  if (reg.event.status === "CANCELLED") {
    throw new ServiceError("Sự kiện đã bị hủy", 400);
  }

  if (reg.status !== "CONFIRMED") {
    throw new ServiceError(
      `Vé không hợp lệ để check-in (trạng thái hiện tại: ${reg.status})`,
      400
    );
  }

  const regSummary = {
    id: reg.id,
    fullName: reg.fullName,
    email: reg.email,
    company: reg.company,
    ticketType: reg.ticketType.name,
    eventTitle: reg.event.title,
  };

  if (reg.checkIn) {
    throw new CheckInDuplicateError("Vé này đã check-in trước đó", {
      ...regSummary,
      checkedAt: reg.checkIn.checkedAt.toISOString(),
    });
  }

  // Transaction chống race condition khi 2 máy quét đồng thời cùng 1 mã QR
  let checkIn;
  try {
    checkIn = await prisma.$transaction(async (tx) => {
      const existing = await tx.checkIn.findUnique({
        where: { registrationId: reg.id },
      });
      if (existing) {
        throw new CheckInDuplicateError("Vé này đã check-in trước đó", {
          ...regSummary,
          checkedAt: existing.checkedAt.toISOString(),
        });
      }

      const created = await tx.checkIn.create({
        data: {
          registrationId: reg.id,
          staffId: staff.id,
        },
      });

      await tx.registration.update({
        where: { id: reg.id },
        data: { checkedInAt: created.checkedAt },
      });

      return created;
    });
  } catch (err) {
    if (err instanceof CheckInDuplicateError) throw err;
    // Bắt lỗi unique constraint P2002 khi 2 request chạy song song cùng thời điểm
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const existing = await prisma.checkIn.findUnique({
        where: { registrationId: reg.id },
      });
      throw new CheckInDuplicateError("Vé này đã check-in trước đó", {
        ...regSummary,
        checkedAt: (existing?.checkedAt ?? new Date()).toISOString(),
      });
    }
    throw err;
  }

  await logAudit({
    userId: staff.id,
    action: verified.signed ? "CHECK_IN" : "CHECK_IN_MANUAL",
    entity: "Registration",
    entityId: reg.id,
    meta: {
      eventId: reg.eventId,
      fullName: reg.fullName,
      code: reg.code,
      signedQr: verified.signed,
      method: verified.signed ? "QR_HMAC" : "MANUAL_CODE",
    },
  });

  return {
    checkIn,
    registration: regSummary,
  };
}

export async function undoCheckIn(
  registrationId: string,
  reason: string,
  user: AuthUser
) {
  const reg = await prisma.registration.findUnique({
    where: { id: registrationId },
    include: { event: true, checkIn: true },
  });

  if (!reg) {
    throw new ServiceError("Không tìm thấy thông tin đăng ký", 404);
  }

  // Chỉ ADMIN hoặc ORGANIZER sở hữu sự kiện mới được hoàn tác check-in
  assertPermission(
    user,
    "event:update",
    reg.event,
    "Chỉ Quản trị viên hoặc Người tổ chức sự kiện mới có quyền hoàn tác check-in"
  );

  if (!reg.checkIn) {
    throw new ServiceError("Khách này chưa check-in", 400);
  }

  await prisma.$transaction([
    prisma.checkIn.delete({ where: { id: reg.checkIn.id } }),
    prisma.registration.update({
      where: { id: reg.id },
      data: { checkedInAt: null },
    }),
  ]);

  await logAudit({
    userId: user.id,
    action: "UNDO_CHECK_IN",
    entity: "Registration",
    entityId: reg.id,
    meta: {
      eventId: reg.eventId,
      fullName: reg.fullName,
      reason: reason.trim(),
    },
  });

  return { message: "Đã hoàn tác check-in thành công", registrationId: reg.id };
}

export async function getCheckInStats(eventId: string, user: AuthUser) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { assignedStaff: { select: { id: true } } },
  });

  if (!event) throw new ServiceError("Không tìm thấy sự kiện", 404);
  assertPermission(
    user,
    "checkin:perform",
    event,
    "Bạn không được phân công vào sự kiện này"
  );

  const [totalConfirmed, checkedInCount, recentCheckIns] = await Promise.all([
    prisma.registration.count({
      where: { eventId, status: "CONFIRMED" },
    }),
    prisma.checkIn.count({
      where: { registration: { eventId } },
    }),
    prisma.checkIn.findMany({
      where: { registration: { eventId } },
      orderBy: { checkedAt: "desc" },
      take: 10,
      include: {
        staff: { select: { name: true } },
        registration: {
          select: {
            id: true,
            fullName: true,
            email: true,
            company: true,
            code: true,
            ticketType: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const rate =
    totalConfirmed > 0 ? Math.round((checkedInCount / totalConfirmed) * 100) : 0;

  return {
    totalConfirmed,
    checkedInCount,
    rate,
    recentCheckIns: recentCheckIns.map((ci) => ({
      id: ci.id,
      registrationId: ci.registration.id,
      fullName: ci.registration.fullName,
      email: ci.registration.email,
      company: ci.registration.company,
      code: ci.registration.code,
      ticketType: ci.registration.ticketType.name,
      staffName: ci.staff.name,
      checkedAt: ci.checkedAt.toISOString(),
    })),
  };
}

export async function searchCheckInAttendees(
  eventId: string,
  query: string,
  user: AuthUser
) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { assignedStaff: { select: { id: true } } },
  });
  if (!event) throw new ServiceError("Không tìm thấy sự kiện", 404);
  assertPermission(user, "checkin:perform", event);

  const q = query.trim();
  if (!q) return [];

  const regs = await prisma.registration.findMany({
    where: {
      eventId,
      status: "CONFIRMED",
      OR: [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { company: { contains: q, mode: "insensitive" } },
      ],
    },
    take: 12,
    orderBy: { fullName: "asc" },
    include: {
      ticketType: { select: { name: true } },
      checkIn: { select: { checkedAt: true } },
    },
  });

  return regs.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    email: r.email,
    phone: r.phone,
    company: r.company,
    code: r.code,
    ticketType: r.ticketType.name,
    checkedAt: r.checkIn?.checkedAt.toISOString() ?? null,
  }));
}
