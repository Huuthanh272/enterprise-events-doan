import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface AuditLogInput {
  userId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  ip?: string | null;
  userAgent?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  meta?: Record<string, unknown>;
}

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "tokenHash",
  "secret",
]);

function sanitizeRecord(
  obj?: Record<string, unknown> | null
): Record<string, unknown> | undefined {
  if (!obj) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    clean[k] = SENSITIVE_KEYS.has(k) ? "[REDACTED]" : v;
  }
  return clean;
}

export async function logAudit(params: AuditLogInput) {
  const payload: Record<string, unknown> = {
    ...(sanitizeRecord(params.meta) || {}),
  };

  if (params.ip) payload._ip = params.ip;
  if (params.userAgent) payload._userAgent = params.userAgent.slice(0, 200);
  if (params.before) payload._before = sanitizeRecord(params.before);
  if (params.after) payload._after = sanitizeRecord(params.after);

  await prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      meta: Object.keys(payload).length > 0 ? JSON.stringify(payload) : null,
    },
  });
}

export async function getAuditLogs(limit = 100) {
  return prisma.auditLog.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });
}

export interface AuditQueryFilters {
  userId?: string;
  action?: string;
  entity?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export async function queryAuditLogs(filters: AuditQueryFilters = {}) {
  const page = Math.max(1, filters.page || 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize || 20));

  const where: Prisma.AuditLogWhereInput = {
    ...(filters.userId ? { userId: filters.userId } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.entity ? { entity: filters.entity } : {}),
    ...(filters.from || filters.to
      ? {
          createdAt: {
            ...(filters.from ? { gte: new Date(filters.from) } : {}),
            ...(filters.to ? { lte: new Date(filters.to) } : {}),
          },
        }
      : {}),
  };

  const [items, total, users, actions, entities] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
    prisma.user.findMany({
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
    prisma.auditLog.findMany({
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
    }),
    prisma.auditLog.findMany({
      distinct: ["entity"],
      select: { entity: true },
      orderBy: { entity: "asc" },
    }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    filterOptions: {
      users,
      actions: actions.map((a) => a.action),
      entities: entities.map((e) => e.entity),
    },
  };
}

export async function exportAuditLogsCsv(filters: AuditQueryFilters = {}) {
  const { items } = await queryAuditLogs({
    ...filters,
    page: 1,
    pageSize: 1000,
  });

  const headers = [
    "Thời gian",
    "Người thực hiện",
    "Vai trò",
    "Hành động",
    "Đối tượng",
    "Mã đối tượng",
    "Chi tiết (JSON)",
  ];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const rows = items.map((l) =>
    [
      new Date(l.createdAt).toLocaleString("vi-VN"),
      l.user?.name || "Hệ thống",
      l.user?.role || "SYSTEM",
      l.action,
      l.entity,
      l.entityId,
      l.meta || "",
    ]
      .map(esc)
      .join(",")
  );

  return "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\r\n");
}
