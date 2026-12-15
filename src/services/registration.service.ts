import { prisma } from "@/lib/db";
import { generateQrPngBuffer, generateQrToken } from "@/lib/qr";
import { sendMail } from "@/lib/mail";
import {
  buildEventReminder24hEmail,
  buildRegistrationConfirmedEmail,
  buildWaitlistEmail,
} from "@/lib/email-templates";
import { formatDateTime } from "@/lib/utils";
import { ServiceError } from "@/services/event.service";

export async function registerForEvent(
  eventId: string,
  input: {
    ticketTypeId: string;
    fullName: string;
    email: string;
    phone: string;
    company: string;
    jobTitle?: string | null;
  }
) {
  const normalizedEmail = input.email.trim().toLowerCase();

  const { registration, waitlistPosition } = await prisma.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        include: { ticketTypes: true, venue: true },
      });

      if (!event) {
        throw new ServiceError("Không tìm thấy sự kiện", 404);
      }

      if (event.status !== "PUBLISHED") {
        throw new ServiceError("Sự kiện hiện không mở đăng ký", 400);
      }

      if (new Date() > event.registrationDeadline) {
        throw new ServiceError("Đã quá hạn đăng ký cho sự kiện này", 400);
      }

      const ticketType = event.ticketTypes.find(
        (t) => t.id === input.ticketTypeId
      );
      if (!ticketType) {
        throw new ServiceError("Loại vé không hợp lệ", 400);
      }

      const now = new Date();
      if (ticketType.saleStartAt && now < ticketType.saleStartAt) {
        throw new ServiceError(
          `Hạng vé "${ticketType.name}" chưa đến thời gian mở bán (mở từ ${formatDateTime(ticketType.saleStartAt)})`,
          400
        );
      }
      if (ticketType.saleEndAt && now > ticketType.saleEndAt) {
        throw new ServiceError(
          `Hạng vé "${ticketType.name}" đã kết thúc thời gian mở bán`,
          400
        );
      }

      const existingReg = await tx.registration.findUnique({
        where: {
          eventId_email: {
            eventId,
            email: normalizedEmail,
          },
        },
      });

      if (existingReg && existingReg.status !== "CANCELLED") {
        throw new ServiceError(
          "Email này đã đăng ký sự kiện. Mỗi email chỉ được đăng ký 1 lần.",
          409
        );
      }

      const confirmedEventCount = await tx.registration.count({
        where: { eventId, status: "CONFIRMED" },
      });

      const confirmedTicketCount = await tx.registration.count({
        where: {
          eventId,
          ticketTypeId: ticketType.id,
          status: "CONFIRMED",
        },
      });

      // Kiểm tra lịch sử vắng mặt (No-show) ở các sự kiện đã kết thúc của cùng email
      const noShowCount = await tx.registration.count({
        where: {
          email: normalizedEmail,
          status: "CONFIRMED",
          checkedInAt: null,
          eventId: { not: eventId },
          event: {
            endAt: { lt: now },
            status: { not: "CANCELLED" },
          },
        },
      });

      const deprioritizedByNoShow = noShowCount >= 2;
      const hasSlot =
        !deprioritizedByNoShow &&
        confirmedEventCount < event.capacity &&
        confirmedTicketCount < ticketType.quota;

      const status = hasSlot ? "CONFIRMED" : "WAITLIST";
      const code = generateQrToken();

      const reg = existingReg
        ? await tx.registration.update({
            where: { id: existingReg.id },
            data: {
              ticketTypeId: ticketType.id,
              fullName: input.fullName.trim(),
              phone: input.phone.trim(),
              company: input.company.trim(),
              jobTitle: input.jobTitle?.trim() || null,
              status,
              code,
              createdAt: new Date(),
            },
            include: {
              event: { include: { venue: true } },
              ticketType: true,
            },
          })
        : await tx.registration.create({
            data: {
              eventId,
              ticketTypeId: ticketType.id,
              fullName: input.fullName.trim(),
              email: normalizedEmail,
              phone: input.phone.trim(),
              company: input.company.trim(),
              jobTitle: input.jobTitle?.trim() || null,
              status,
              code,
            },
            include: {
              event: { include: { venue: true } },
              ticketType: true,
            },
          });

      let wlPos: number | null = null;
      if (status === "WAITLIST") {
        wlPos = await tx.registration.count({
          where: {
            eventId,
            status: "WAITLIST",
            createdAt: { lte: reg.createdAt },
          },
        });
      }

      return { registration: reg, waitlistPosition: wlPos };
    }
  );

  if (registration.status === "CONFIRMED") {
    const qrBuffer = await generateQrPngBuffer(registration.code);
    await sendMail({
      to: registration.email,
      subject: `[Xác nhận vé QR] ${registration.event.title}`,
      html: buildRegistrationConfirmedEmail({
        fullName: registration.fullName,
        eventTitle: registration.event.title,
        eventId: registration.event.id,
        ticketName: registration.ticketType.name,
        startAtText: formatDateTime(registration.event.startAt),
        venueName: registration.event.venue.name,
        code: registration.code,
        hasInlineQr: true,
      }),
      attachments: [
        {
          filename: "ticket-qr.png",
          content: qrBuffer,
          cid: "ticket-qr@enterprise-events",
          contentType: "image/png",
        },
      ],
    });
  } else {
    await sendMail({
      to: registration.email,
      subject: `[Danh sách chờ #${waitlistPosition ?? 1}] ${registration.event.title}`,
      html: buildWaitlistEmail({
        fullName: registration.fullName,
        eventTitle: registration.event.title,
        code: registration.code,
        waitlistPosition: waitlistPosition ?? 1,
      }),
    });
  }

  return { ...registration, waitlistPosition };
}

export async function cancelRegistrationByCode(code: string) {
  const { cancelled, promoted } = await prisma.$transaction(async (tx) => {
    const reg = await tx.registration.findUnique({
      where: { code },
      include: { event: true },
    });

    if (!reg) {
      throw new ServiceError("Không tìm thấy thông tin đăng ký", 404);
    }

    if (reg.status === "CANCELLED") {
      throw new ServiceError("Đăng ký này đã được hủy trước đó", 400);
    }

    const wasConfirmed = reg.status === "CONFIRMED";

    const cancelledReg = await tx.registration.update({
      where: { id: reg.id },
      data: { status: "CANCELLED" },
      include: { event: true },
    });

    let promotedReg = null;
    if (wasConfirmed) {
      const [confirmedEventCount, ticketTypes, confirmedByTicket, waitlistCandidates] =
        await Promise.all([
          tx.registration.count({
            where: { eventId: reg.eventId, status: "CONFIRMED" },
          }),
          tx.ticketType.findMany({
            where: { eventId: reg.eventId },
            select: { id: true, quota: true },
          }),
          tx.registration.groupBy({
            by: ["ticketTypeId"],
            where: { eventId: reg.eventId, status: "CONFIRMED" },
            _count: { _all: true },
          }),
          tx.registration.findMany({
            where: { eventId: reg.eventId, status: "WAITLIST" },
            orderBy: { createdAt: "asc" },
          }),
        ]);

      if (confirmedEventCount < reg.event.capacity && waitlistCandidates.length > 0) {
        const quotaMap = new Map(ticketTypes.map((t) => [t.id, t.quota]));
        const countMap = new Map(
          confirmedByTicket.map((g) => [g.ticketTypeId, g._count._all])
        );

        const hasTicketQuota = (ttId: string) =>
          (countMap.get(ttId) ?? 0) < (quotaMap.get(ttId) ?? 0);

        // Ưu tiên người chờ sớm nhất cùng hạng vé vừa hủy, sau đó tới người chờ sớm nhất ở hạng vé còn quota
        const nextInWaitlist =
          waitlistCandidates.find(
            (c) => c.ticketTypeId === reg.ticketTypeId && hasTicketQuota(c.ticketTypeId)
          ) ??
          waitlistCandidates.find((c) => hasTicketQuota(c.ticketTypeId));

        if (nextInWaitlist) {
          promotedReg = await tx.registration.update({
            where: { id: nextInWaitlist.id },
            data: { status: "CONFIRMED" },
            include: {
              event: { include: { venue: true } },
              ticketType: true,
            },
          });
        }
      }
    }

    return { cancelled: cancelledReg, promoted: promotedReg };
  });

  if (promoted) {
    const qrBuffer = await generateQrPngBuffer(promoted.code);
    await sendMail({
      to: promoted.email,
      subject: `[Đã có suất tham dự] ${promoted.event.title}`,
      html: buildRegistrationConfirmedEmail({
        fullName: promoted.fullName,
        eventTitle: promoted.event.title,
        eventId: promoted.event.id,
        ticketName: promoted.ticketType.name,
        startAtText: formatDateTime(promoted.event.startAt),
        venueName: promoted.event.venue.name,
        code: promoted.code,
        hasInlineQr: true,
      }),
      attachments: [
        {
          filename: "ticket-qr.png",
          content: qrBuffer,
          cid: "ticket-qr@enterprise-events",
          contentType: "image/png",
        },
      ],
    });
  }

  return { cancelled, promoted };
}

export async function getRegistrationByCode(code: string) {
  const reg = await prisma.registration.findUnique({
    where: { code },
    include: {
      event: {
        include: {
          venue: true,
        },
      },
      ticketType: true,
      checkIn: true,
    },
  });

  if (!reg) return null;

  let waitlistPosition: number | null = null;
  if (reg.status === "WAITLIST") {
    waitlistPosition = await prisma.registration.count({
      where: {
        eventId: reg.eventId,
        status: "WAITLIST",
        createdAt: { lte: reg.createdAt },
      },
    });
  }

  return { ...reg, waitlistPosition };
}

/**
 * Gửi email nhắc lịch trước 24 giờ cho tất cả khách đã xác nhận của các sự kiện sắp diễn ra.
 */
export async function send24hReminderEmails() {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const upcomingEvents = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      startAt: { gte: now, lte: in24h },
    },
    include: {
      venue: true,
      registrations: {
        where: { status: "CONFIRMED" },
      },
    },
  });

  let sentCount = 0;
  for (const ev of upcomingEvents) {
    for (const reg of ev.registrations) {
      const qrBuffer = await generateQrPngBuffer(reg.code);
      await sendMail({
        to: reg.email,
        subject: `[Nhắc lịch 24h] ${ev.title}`,
        html: buildEventReminder24hEmail({
          fullName: reg.fullName,
          eventTitle: ev.title,
          eventId: ev.id,
          startAtText: formatDateTime(ev.startAt),
          venueName: ev.venue.name,
          venueAddress: ev.venue.address,
          code: reg.code,
          hasInlineQr: true,
        }),
        attachments: [
          {
            filename: "ticket-qr.png",
            content: qrBuffer,
            cid: "ticket-qr@enterprise-events",
            contentType: "image/png",
          },
        ],
      });
      sentCount += 1;
    }
  }

  return { eventsCount: upcomingEvents.length, sentCount };
}
