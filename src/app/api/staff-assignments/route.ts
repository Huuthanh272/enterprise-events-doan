import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertPermission, requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { sendMail, type SendMailResult } from "@/lib/mail";
import {
  buildStaffAssignedEmail,
  buildStaffUnassignedEmail,
} from "@/lib/email-templates";
import { logAudit } from "@/services/audit.service";
import { ServiceError } from "@/services/event.service";
import { formatDateTime } from "@/lib/utils";

const assignManualSchema = z.object({
  eventId: z.string().min(1, "Vui lòng chọn sự kiện"),
  staffName: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ tên nhân sự (tối thiểu 2 ký tự)")
    .max(120),
  staffEmail: z.string().trim().email("Địa chỉ email không hợp lệ"),
  sendEmail: z.boolean().optional().default(true),
  emailSubject: z.string().trim().max(200).optional(),
  note: z.string().max(2000).optional(),
});

const unassignSchema = z.object({
  eventId: z.string().min(1, "Thiếu mã sự kiện"),
  staffId: z.string().min(1, "Thiếu mã nhân sự"),
  sendEmail: z.boolean().optional().default(true),
  reason: z.string().max(500).optional(),
});

function summarizeMailResults(results: SendMailResult[]) {
  const attempted = results.length;
  const delivered = results.filter((r) => r.delivered).length;
  const failed = attempted - delivered;
  const mode = results.some((r) => r.mode === "mock")
    ? "mock"
    : attempted > 0
    ? "smtp"
    : "none";
  const errors = Array.from(
    new Set(results.map((r) => r.error).filter((e): e is string => Boolean(e)))
  );
  return { attempted, delivered, failed, mode, errors };
}

function generateTempPassword(): string {
  const randomPart = crypto.randomBytes(4).toString("hex").slice(0, 6);
  return `Staff@${randomPart}`;
}

export async function GET() {
  try {
    const user = await requirePermission("staff_assignment:view");

    const [events, staffUsers] = await Promise.all([
      prisma.event.findMany({
        where: user.role === "ADMIN" ? {} : { organizerId: user.id },
        orderBy: { startAt: "asc" },
        include: {
          venue: { select: { name: true, address: true } },
          organizer: { select: { id: true, name: true } },
          assignedStaff: {
            select: { id: true, name: true, email: true, active: true },
            orderBy: { name: "asc" },
          },
          _count: {
            select: {
              registrations: { where: { status: "CONFIRMED" } },
            },
          },
        },
      }),
      prisma.user.findMany({
        where: { role: "STAFF", active: true },
        select: { id: true, name: true, email: true, active: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({ events, staffUsers });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("staff_assignment:view");
    const body = await req.json();
    const { eventId, staffName, staffEmail, sendEmail, emailSubject, note } =
      assignManualSchema.parse(body);

    const normalizedEmail = staffEmail.toLowerCase();

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        venue: { select: { name: true, address: true } },
        assignedStaff: { select: { id: true, name: true, email: true } },
      },
    });

    if (!event) {
      throw new ServiceError("Không tìm thấy sự kiện", 404);
    }

    assertPermission(
      user,
      "event:update",
      event,
      "Bạn chỉ được phân công nhân sự cho sự kiện do mình tổ chức"
    );

    if (event.status === "CANCELLED") {
      throw new ServiceError(
        "Không thể phân công nhân sự cho sự kiện đã hủy",
        400
      );
    }

    let staffUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, email: true, role: true, active: true },
    });

    let createdAccount = false;
    let tempPassword: string | undefined;

    if (staffUser) {
      if (staffUser.role !== "STAFF") {
        throw new ServiceError(
          `Email ${normalizedEmail} đang thuộc tài khoản ${staffUser.role}. Vui lòng dùng email khác cho nhân sự Check-in.`,
          400
        );
      }

      if (event.assignedStaff.some((s) => s.id === staffUser!.id)) {
        throw new ServiceError(
          `Nhân sự ${staffUser.name} (${staffUser.email}) đã được phân công vào sự kiện này`,
          409
        );
      }

      if (!staffUser.active) {
        staffUser = await prisma.user.update({
          where: { id: staffUser.id },
          data: { active: true },
          select: { id: true, name: true, email: true, role: true, active: true },
        });
      }
    } else {
      tempPassword = generateTempPassword();
      const passwordHash = await bcrypt.hash(tempPassword, 10);
      staffUser = await prisma.user.create({
        data: {
          name: staffName,
          email: normalizedEmail,
          passwordHash,
          role: "STAFF",
          active: true,
          mustChangePassword: true,
        },
        select: { id: true, name: true, email: true, role: true, active: true },
      });
      createdAccount = true;
    }

    const updatedEvent = await prisma.event.update({
      where: { id: event.id },
      data: {
        assignedStaff: {
          connect: { id: staffUser.id },
        },
      },
      include: {
        venue: { select: { name: true, address: true } },
        organizer: { select: { id: true, name: true } },
        assignedStaff: {
          select: { id: true, name: true, email: true, active: true },
          orderBy: { name: "asc" },
        },
        _count: {
          select: {
            registrations: { where: { status: "CONFIRMED" } },
          },
        },
      },
    });

    let mailResults: SendMailResult[] = [];
    if (sendEmail) {
      const startAtText = formatDateTime(event.startAt);
      const endAtText = formatDateTime(event.endAt);
      const subject =
        emailSubject?.trim() || `[Phân công Check-in] ${event.title}`;

      const res = await sendMail({
        to: staffUser.email,
        subject,
        html: buildStaffAssignedEmail({
          staffName: staffUser.name,
          staffEmail: staffUser.email,
          tempPassword,
          eventTitle: event.title,
          eventId: event.id,
          startAtText,
          endAtText,
          venueName: event.venue.name,
          venueAddress: event.venue.address,
          assignedByName: user.name,
          note,
          customHeading: emailSubject?.trim() || undefined,
        }),
      });
      mailResults = [res];
    }

    const emailSummary = summarizeMailResults(mailResults);

    await logAudit({
      userId: user.id,
      action: "STAFF_ASSIGNED",
      entity: "Event",
      entityId: event.id,
      meta: {
        eventTitle: event.title,
        addedStaff: {
          id: staffUser.id,
          name: staffUser.name,
          email: staffUser.email,
        },
        createdAccount,
        sendEmail,
        subject: emailSubject?.trim() || `[Phân công Check-in] ${event.title}`,
        emailSummary,
        note: note?.trim() || undefined,
      },
    });

    return NextResponse.json(
      {
        event: updatedEvent,
        staff: {
          id: staffUser.id,
          name: staffUser.name,
          email: staffUser.email,
          active: staffUser.active,
        },
        createdAccount,
        tempPassword,
        emailSummary,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requirePermission("staff_assignment:view");
    const body = await req.json();
    const { eventId, staffId, sendEmail, reason } = unassignSchema.parse(body);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        venue: { select: { name: true, address: true } },
        assignedStaff: { select: { id: true, name: true, email: true } },
      },
    });

    if (!event) {
      throw new ServiceError("Không tìm thấy sự kiện", 404);
    }

    assertPermission(
      user,
      "event:update",
      event,
      "Bạn chỉ được gỡ phân công nhân sự của sự kiện do mình tổ chức"
    );

    const targetStaff = event.assignedStaff.find((s) => s.id === staffId);
    if (!targetStaff) {
      throw new ServiceError("Nhân sự này chưa được phân công vào sự kiện", 404);
    }

    const updatedEvent = await prisma.event.update({
      where: { id: event.id },
      data: {
        assignedStaff: {
          disconnect: { id: staffId },
        },
      },
      include: {
        venue: { select: { name: true, address: true } },
        organizer: { select: { id: true, name: true } },
        assignedStaff: {
          select: { id: true, name: true, email: true, active: true },
          orderBy: { name: "asc" },
        },
        _count: {
          select: {
            registrations: { where: { status: "CONFIRMED" } },
          },
        },
      },
    });

    let mailResults: SendMailResult[] = [];
    if (sendEmail) {
      const res = await sendMail({
        to: targetStaff.email,
        subject: `[Cập nhật phân công] ${event.title}`,
        html: buildStaffUnassignedEmail({
          staffName: targetStaff.name,
          eventTitle: event.title,
          startAtText: formatDateTime(event.startAt),
          venueName: event.venue.name,
          updatedByName: user.name,
          reason,
        }),
      });
      mailResults = [res];
    }

    const emailSummary = summarizeMailResults(mailResults);

    await logAudit({
      userId: user.id,
      action: "STAFF_UNASSIGNED",
      entity: "Event",
      entityId: event.id,
      meta: {
        eventTitle: event.title,
        removedStaff: targetStaff,
        sendEmail,
        emailSummary,
        reason: reason?.trim() || undefined,
      },
    });

    return NextResponse.json({
      event: updatedEvent,
      emailSummary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
