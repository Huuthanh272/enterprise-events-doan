import { Prisma, type EventStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assertPermission, type AuthUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { logAudit } from "@/services/audit.service";
import { sendMail } from "@/lib/mail";

export class ServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface AgendaItemInput {
  id?: string;
  time: string;
  title: string;
  speaker?: string;
  description?: string;
}

export interface TicketTypeInput {
  id?: string;
  name: string;
  description?: string | null;
  price?: number;
  currency?: string;
  benefits?: string[];
  quota: number;
  saleStartAt?: string | null;
  saleEndAt?: string | null;
}

export async function listPublicEvents() {
  return prisma.event.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { startAt: "asc" },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      coverImageUrl: true,
      startAt: true,
      endAt: true,
      capacity: true,
      status: true,
      registrationDeadline: true,
      venue: {
        select: { id: true, name: true, address: true },
      },
      ticketTypes: {
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          currency: true,
          benefits: true,
          quota: true,
          saleStartAt: true,
          saleEndAt: true,
        },
      },
      _count: {
        select: {
          registrations: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
  });
}

export async function getPublicEventBySlug(slug: string) {
  return prisma.event.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      coverImageUrl: true,
      agenda: true,
      startAt: true,
      endAt: true,
      capacity: true,
      status: true,
      registrationDeadline: true,
      venue: {
        select: {
          id: true,
          name: true,
          address: true,
          capacity: true,
          imageUrl: true,
          mapUrl: true,
          amenities: true,
        },
      },
      speakers: {
        select: {
          id: true,
          name: true,
          title: true,
          company: true,
          avatarUrl: true,
          bio: true,
        },
      },
      sponsors: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
              website: true,
            },
          },
        },
      },
      ticketTypes: {
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          currency: true,
          benefits: true,
          quota: true,
          saleStartAt: true,
          saleEndAt: true,
        },
      },
      _count: {
        select: {
          registrations: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
  });
}

function getAdminScopeWhere(user: AuthUser): Prisma.EventWhereInput {
  if (user.role === "ADMIN") return {};
  if (user.role === "ORGANIZER") return { organizerId: user.id };
  return { assignedStaff: { some: { id: user.id } } };
}

export async function listAdminEvents(user: AuthUser) {
  return prisma.event.findMany({
    where: getAdminScopeWhere(user),
    orderBy: { createdAt: "desc" },
    include: {
      venue: true,
      organizer: { select: { id: true, name: true, email: true } },
      assignedStaff: { select: { id: true, name: true, email: true } },
      speakers: { select: { id: true, name: true, title: true, company: true, avatarUrl: true } },
      ticketTypes: true,
      _count: {
        select: {
          registrations: {
            where: { status: { in: ["CONFIRMED", "WAITLIST"] } },
          },
        },
      },
    },
  });
}

export async function listAdminEventsPaginated(
  user: AuthUser,
  options: {
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    page?: number;
    pageSize?: number;
  }
) {
  const page = Math.max(1, options.page || 1);
  const pageSize = Math.min(50, Math.max(1, options.pageSize || 10));
  const search = options.search?.trim();
  const status = options.status?.trim();

  const where: Prisma.EventWhereInput = {
    ...getAdminScopeWhere(user),
    ...(status && status !== "ALL"
      ? { status: status as EventStatus }
      : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
            { venue: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const allowedSortFields = new Set(["startAt", "createdAt", "title", "capacity"]);
  const sortField =
    options.sortBy && allowedSortFields.has(options.sortBy)
      ? options.sortBy
      : "createdAt";
  const sortOrder: Prisma.SortOrder =
    options.sortOrder === "asc" ? "asc" : "desc";

  const [items, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { [sortField]: sortOrder },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        venue: true,
        organizer: { select: { id: true, name: true, email: true } },
        assignedStaff: { select: { id: true, name: true, email: true } },
        speakers: {
          select: { id: true, name: true, title: true, company: true, avatarUrl: true },
        },
        ticketTypes: true,
        _count: {
          select: {
            registrations: {
              where: { status: { in: ["CONFIRMED", "WAITLIST"] } },
            },
          },
        },
      },
    }),
    prisma.event.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getEventByIdForUser(eventId: string, user: AuthUser) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      venue: true,
      organizer: { select: { id: true, name: true, email: true } },
      assignedStaff: { select: { id: true, name: true, email: true } },
      speakers: {
        select: { id: true, name: true, title: true, company: true, avatarUrl: true, bio: true },
      },
      ticketTypes: true,
      _count: {
        select: {
          registrations: { where: { status: "CONFIRMED" } },
        },
      },
    },
  });

  if (!event) throw new ServiceError("Không tìm thấy sự kiện", 404);

  assertPermission(
    user,
    "event:view",
    event,
    user.role === "STAFF"
      ? "Bạn không được phân công vào sự kiện này"
      : "Bạn không có quyền truy cập sự kiện này"
  );

  return event;
}

export async function createEvent(
  data: {
    title: string;
    slug?: string;
    description: string;
    coverImageUrl?: string | null;
    agenda?: AgendaItemInput[];
    startAt: string;
    endAt: string;
    venueId: string;
    capacity: number;
    status?: EventStatus;
    registrationDeadline: string;
    staffIds?: string[];
    speakerIds?: string[];
    ticketTypes: TicketTypeInput[];
  },
  user: AuthUser
) {
  assertPermission(user, "event:create", undefined, "Không có quyền tạo sự kiện");

  const baseSlug = data.slug ? slugify(data.slug) : slugify(data.title);
  const existingSlug = await prisma.event.findUnique({
    where: { slug: baseSlug },
  });
  const finalSlug = existingSlug ? `${baseSlug}-${Date.now()}` : baseSlug;

  const event = await prisma.event.create({
    data: {
      title: data.title,
      slug: finalSlug,
      description: data.description,
      coverImageUrl: data.coverImageUrl ?? null,
      agenda: data.agenda ? (data.agenda as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
      startAt: new Date(data.startAt),
      endAt: new Date(data.endAt),
      venueId: data.venueId,
      capacity: data.capacity,
      status: data.status ?? "DRAFT",
      registrationDeadline: new Date(data.registrationDeadline),
      organizerId: user.id,
      assignedStaff: data.staffIds?.length
        ? { connect: data.staffIds.map((id) => ({ id })) }
        : undefined,
      speakers: data.speakerIds?.length
        ? { connect: data.speakerIds.map((id) => ({ id })) }
        : undefined,
      ticketTypes: {
        create: data.ticketTypes.map((t) => ({
          name: t.name,
          description: t.description ?? null,
          price: t.price ?? 0,
          currency: t.currency ?? "VND",
          benefits: t.benefits ?? [],
          quota: t.quota,
          saleStartAt: t.saleStartAt ? new Date(t.saleStartAt) : null,
          saleEndAt: t.saleEndAt ? new Date(t.saleEndAt) : null,
        })),
      },
    },
    include: { ticketTypes: true, venue: true, speakers: true },
  });

  await logAudit({
    userId: user.id,
    action: "CREATE_EVENT",
    entity: "Event",
    entityId: event.id,
    meta: { title: event.title, status: event.status },
  });

  return event;
}

export async function updateEvent(
  eventId: string,
  data: {
    title?: string;
    slug?: string;
    description?: string;
    coverImageUrl?: string | null;
    agenda?: AgendaItemInput[];
    startAt?: string;
    endAt?: string;
    venueId?: string;
    capacity?: number;
    status?: EventStatus;
    registrationDeadline?: string;
    staffIds?: string[];
    speakerIds?: string[];
    ticketTypes?: TicketTypeInput[];
  },
  user: AuthUser
) {
  const existing = await prisma.event.findUnique({
    where: { id: eventId },
    include: { ticketTypes: { include: { _count: { select: { registrations: true } } } } },
  });
  if (!existing) throw new ServiceError("Không tìm thấy sự kiện", 404);
  assertPermission(
    user,
    "event:update",
    existing,
    "Không có quyền chỉnh sửa sự kiện này"
  );

  const updated = await prisma.$transaction(async (tx) => {
    if (data.ticketTypes) {
      const incomingIds = new Set(
        data.ticketTypes.map((t) => t.id).filter(Boolean) as string[]
      );

      // Xóa các loại vé bị gỡ bỏ (chỉ khi chưa có lượt đăng ký)
      for (const oldTicket of existing.ticketTypes) {
        if (!incomingIds.has(oldTicket.id) && oldTicket._count.registrations === 0) {
          await tx.ticketType.delete({ where: { id: oldTicket.id } });
        }
      }

      // Cập nhật hoặc tạo mới loại vé
      for (const t of data.ticketTypes) {
        if (t.id && existing.ticketTypes.some((et) => et.id === t.id)) {
          await tx.ticketType.update({
            where: { id: t.id },
            data: {
              name: t.name,
              description: t.description ?? null,
              price: t.price ?? 0,
              currency: t.currency ?? "VND",
              benefits: t.benefits ?? [],
              quota: t.quota,
              saleStartAt: t.saleStartAt ? new Date(t.saleStartAt) : null,
              saleEndAt: t.saleEndAt ? new Date(t.saleEndAt) : null,
            },
          });
        } else {
          await tx.ticketType.create({
            data: {
              eventId,
              name: t.name,
              description: t.description ?? null,
              price: t.price ?? 0,
              currency: t.currency ?? "VND",
              benefits: t.benefits ?? [],
              quota: t.quota,
              saleStartAt: t.saleStartAt ? new Date(t.saleStartAt) : null,
              saleEndAt: t.saleEndAt ? new Date(t.saleEndAt) : null,
            },
          });
        }
      }
    }

    return tx.event.update({
      where: { id: eventId },
      data: {
        title: data.title,
        description: data.description,
        coverImageUrl:
          data.coverImageUrl !== undefined ? data.coverImageUrl : undefined,
        agenda:
          data.agenda !== undefined
            ? (data.agenda as unknown as Prisma.InputJsonValue)
            : undefined,
        startAt: data.startAt ? new Date(data.startAt) : undefined,
        endAt: data.endAt ? new Date(data.endAt) : undefined,
        venueId: data.venueId,
        capacity: data.capacity,
        status: data.status,
        registrationDeadline: data.registrationDeadline
          ? new Date(data.registrationDeadline)
          : undefined,
        assignedStaff: data.staffIds
          ? { set: data.staffIds.map((id) => ({ id })) }
          : undefined,
        speakers: data.speakerIds
          ? { set: data.speakerIds.map((id) => ({ id })) }
          : undefined,
      },
      include: { ticketTypes: true, venue: true, speakers: true },
    });
  });

  await logAudit({
    userId: user.id,
    action: "UPDATE_EVENT",
    entity: "Event",
    entityId: eventId,
    meta: { title: updated.title, status: updated.status },
  });

  return updated;
}

export async function duplicateEvent(eventId: string, user: AuthUser) {
  assertPermission(user, "event:create", undefined, "Không có quyền nhân bản sự kiện");

  const source = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      ticketTypes: true,
      speakers: { select: { id: true } },
      assignedStaff: { select: { id: true } },
    },
  });

  if (!source) throw new ServiceError("Không tìm thấy sự kiện gốc", 404);
  assertPermission(user, "event:view", source, "Không có quyền truy cập sự kiện này");

  const newTitle = `${source.title} (Bản sao)`;
  const newSlug = `${slugify(source.slug)}-copy-${Date.now()}`;

  const cloned = await prisma.event.create({
    data: {
      title: newTitle,
      slug: newSlug,
      description: source.description,
      coverImageUrl: source.coverImageUrl,
      agenda: source.agenda ?? Prisma.JsonNull,
      startAt: source.startAt,
      endAt: source.endAt,
      venueId: source.venueId,
      capacity: source.capacity,
      status: "DRAFT",
      registrationDeadline: source.registrationDeadline,
      organizerId: user.id,
      speakers: source.speakers.length
        ? { connect: source.speakers.map((s) => ({ id: s.id })) }
        : undefined,
      assignedStaff: source.assignedStaff.length
        ? { connect: source.assignedStaff.map((s) => ({ id: s.id })) }
        : undefined,
      ticketTypes: {
        create: source.ticketTypes.map((t) => ({
          name: t.name,
          description: t.description,
          price: t.price,
          currency: t.currency,
          benefits: t.benefits,
          quota: t.quota,
          saleStartAt: t.saleStartAt,
          saleEndAt: t.saleEndAt,
        })),
      },
    },
    include: { ticketTypes: true, venue: true, speakers: true },
  });

  await logAudit({
    userId: user.id,
    action: "DUPLICATE_EVENT",
    entity: "Event",
    entityId: cloned.id,
    meta: { sourceEventId: source.id, title: cloned.title },
  });

  return cloned;
}

export async function bulkEventAction(
  ids: string[],
  action: "PUBLISH" | "DRAFT" | "CANCEL",
  user: AuthUser
) {
  let processed = 0;

  for (const id of ids) {
    if (action === "CANCEL") {
      await cancelEvent(id, user);
    } else {
      await updateEvent(
        id,
        { status: action === "PUBLISH" ? "PUBLISHED" : "DRAFT" },
        user
      );
    }
    processed += 1;
  }

  await logAudit({
    userId: user.id,
    action: "BULK_EVENT_ACTION",
    entity: "Event",
    entityId: ids.join(",").slice(0, 120),
    meta: { action, count: processed },
  });

  return { processed };
}

export async function cancelEvent(eventId: string, user: AuthUser) {
  const existing = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      registrations: {
        where: { status: { in: ["CONFIRMED", "WAITLIST"] } },
      },
    },
  });

  if (!existing) throw new ServiceError("Không tìm thấy sự kiện", 404);
  assertPermission(
    user,
    "event:cancel",
    existing,
    "Không có quyền hủy sự kiện này"
  );

  const updated = await prisma.event.update({
    where: { id: eventId },
    data: { status: "CANCELLED" },
  });

  await logAudit({
    userId: user.id,
    action: "CANCEL_EVENT",
    entity: "Event",
    entityId: eventId,
    meta: { notifiedCount: existing.registrations.length },
  });

  for (const reg of existing.registrations) {
    await sendMail({
      to: reg.email,
      subject: `[Thông báo hủy sự kiện] ${existing.title}`,
      html: `
        <p>Xin chào <strong>${reg.fullName}</strong>,</p>
        <p>Chúng tôi rất tiếc phải thông báo sự kiện <strong>${existing.title}</strong> đã bị hủy.</p>
        <p>Mã vé của bạn (${reg.code}) hiện không còn hiệu lực. Xin lỗi vì sự bất tiện này.</p>
      `,
    });
  }

  return updated;
}
