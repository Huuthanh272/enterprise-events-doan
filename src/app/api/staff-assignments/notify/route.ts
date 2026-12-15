import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertPermission, requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { sendMail } from "@/lib/mail";
import { buildStaffAssignedEmail } from "@/lib/email-templates";
import { logAudit } from "@/services/audit.service";
import { ServiceError } from "@/services/event.service";
import { formatDateTime } from "@/lib/utils";

const notifySchema = z.object({
  eventId: z.string().min(1, "Thiếu mã sự kiện"),
  toEmails: z
    .array(z.string().trim().email("Có địa chỉ email người nhận không hợp lệ"))
    .min(1, "Vui lòng nhập ít nhất 1 địa chỉ email người nhận"),
  subject: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tiêu đề email")
    .max(200),
  note: z.string().max(3000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("staff_assignment:view");
    const body = await req.json();
    const { eventId, toEmails, subject, note } = notifySchema.parse(body);

    const uniqueEmails = Array.from(
      new Set(toEmails.map((e) => e.trim().toLowerCase()))
    );

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        venue: { select: { name: true, address: true } },
        assignedStaff: {
          select: { id: true, name: true, email: true, active: true },
          orderBy: { name: "asc" },
        },
      },
    });

    if (!event) {
      throw new ServiceError("Không tìm thấy sự kiện", 404);
    }

    assertPermission(
      user,
      "event:update",
      event,
      "Bạn chỉ được gửi thông báo cho sự kiện do mình tổ chức"
    );

    const staffByEmail = new Map(
      event.assignedStaff.map((s) => [s.email.toLowerCase(), s.name])
    );

    const startAtText = formatDateTime(event.startAt);
    const endAtText = formatDateTime(event.endAt);

    const mailResults = await Promise.all(
      uniqueEmails.map((email) => {
        const displayName = staffByEmail.get(email) || email.split("@")[0];
        return sendMail({
          to: email,
          subject,
          html: buildStaffAssignedEmail({
            staffName: displayName,
            eventTitle: event.title,
            eventId: event.id,
            startAtText,
            endAtText,
            venueName: event.venue.name,
            venueAddress: event.venue.address,
            assignedByName: user.name,
            note,
            customHeading: subject,
            isReminder: true,
          }),
        });
      })
    );

    const attempted = mailResults.length;
    const delivered = mailResults.filter((r) => r.delivered).length;
    const failed = attempted - delivered;
    const mode = mailResults.some((r) => r.mode === "mock") ? "mock" : "smtp";
    const errors = Array.from(
      new Set(mailResults.map((r) => r.error).filter((e): e is string => Boolean(e)))
    );

    await logAudit({
      userId: user.id,
      action: "STAFF_ASSIGNMENT_NOTIFIED",
      entity: "Event",
      entityId: event.id,
      meta: {
        eventTitle: event.title,
        recipients: uniqueEmails,
        subject,
        note: note?.trim() || undefined,
        emailSummary: { attempted, delivered, failed, mode, errors },
      },
    });

    return NextResponse.json({
      emailSummary: { attempted, delivered, failed, mode, errors },
      recipients: uniqueEmails,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
