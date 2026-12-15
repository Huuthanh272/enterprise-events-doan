import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";

export interface NotificationItem {
  id: string;
  type: "ASSIGNED" | "UNASSIGNED" | "EMAIL";
  title: string;
  eventId: string;
  eventTitle: string;
  message: string;
  senderName: string;
  recipients: string[];
  createdAt: string;
  href: string;
}

interface StaffEntry {
  id?: string;
  name?: string;
  email?: string;
}

interface ParsedMeta {
  eventTitle?: string;
  addedStaff?: StaffEntry | StaffEntry[];
  removedStaff?: StaffEntry;
  recipients?: Array<string | StaffEntry>;
  subject?: string;
  note?: string;
  reason?: string;
  sendEmail?: boolean;
}

function parseMeta(raw: string | null): ParsedMeta {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as ParsedMeta;
  } catch {
    return {};
  }
}

function normalizeStaffList(
  value?: StaffEntry | StaffEntry[]
): StaffEntry[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function normalizeRecipients(
  value?: Array<string | StaffEntry>
): Array<{ id?: string; name?: string; email: string }> {
  if (!Array.isArray(value)) return [];
  const result: Array<{ id?: string; name?: string; email: string }> = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) {
      result.push({ email: item.trim().toLowerCase() });
    } else if (item && typeof item === "object" && item.email) {
      result.push({
        id: item.id,
        name: item.name,
        email: item.email.trim().toLowerCase(),
      });
    }
  }
  return result;
}

export async function GET() {
  try {
    const user = await requireAuth();
    if (user.role !== "STAFF") {
      return NextResponse.json({ userId: user.id, notifications: [] });
    }
    const userEmail = user.email.toLowerCase();

    const logs = await prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            "STAFF_ASSIGNED",
            "STAFF_UNASSIGNED",
            "STAFF_ASSIGNMENT_NOTIFIED",
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });

    const notifications: NotificationItem[] = [];

    for (const log of logs) {
      const meta = parseMeta(log.meta);
      const eventTitle = meta.eventTitle || "Sự kiện";
      const senderName = log.user?.name || "Ban Tổ chức";

      if (log.action === "STAFF_ASSIGNED") {
        const added = normalizeStaffList(meta.addedStaff);
        const isTargetStaff = added.some(
          (s) => s.id === user.id || s.email?.toLowerCase() === userEmail
        );
        if (!isTargetStaff) continue;

        notifications.push({
          id: log.id,
          type: "ASSIGNED",
          title: meta.subject || "Bạn được phân công Check-in mới",
          eventId: log.entityId,
          eventTitle,
          message:
            meta.note?.trim() ||
            `${senderName} đã phân công bạn phụ trách check-in sự kiện này.`,
          senderName,
          recipients: added.map((s) => s.name || s.email || "").filter(Boolean),
          createdAt: log.createdAt.toISOString(),
          href: "/admin/checkin",
        });
      } else if (log.action === "STAFF_ASSIGNMENT_NOTIFIED") {
        const recs = normalizeRecipients(meta.recipients);
        const isTargetStaff = recs.some(
          (r) => r.id === user.id || r.email === userEmail
        );
        if (!isTargetStaff) continue;

        notifications.push({
          id: log.id,
          type: "EMAIL",
          title: meta.subject || `Thông báo lịch trực: ${eventTitle}`,
          eventId: log.entityId,
          eventTitle,
          message:
            meta.note?.trim() ||
            `${senderName} vừa gửi email thông báo lịch trực check-in cho bạn.`,
          senderName,
          recipients: recs.map((r) => r.name || r.email),
          createdAt: log.createdAt.toISOString(),
          href: "/admin/checkin",
        });
      } else if (log.action === "STAFF_UNASSIGNED") {
        const removed = meta.removedStaff;
        const isTargetStaff =
          removed?.id === user.id ||
          removed?.email?.toLowerCase() === userEmail;
        if (!isTargetStaff) continue;

        const targetLabel = removed?.name || removed?.email || "";

        notifications.push({
          id: log.id,
          type: "UNASSIGNED",
          title: "Cập nhật lịch phân công Check-in",
          eventId: log.entityId,
          eventTitle,
          message:
            meta.reason?.trim() ||
            `${senderName} đã gỡ lịch trực của bạn khỏi sự kiện này.`,
          senderName,
          recipients: targetLabel ? [targetLabel] : [],
          createdAt: log.createdAt.toISOString(),
          href: "/admin/checkin",
        });
      }

      if (notifications.length >= 25) break;
    }

    return NextResponse.json({
      userId: user.id,
      notifications,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
