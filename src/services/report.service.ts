import ExcelJS from "exceljs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assertPermission, type AuthUser } from "@/lib/auth";
import { ServiceError } from "@/services/event.service";
import { logAudit } from "@/services/audit.service";

export interface DashboardFilters {
  range?: "7d" | "30d" | "90d" | "all";
  eventId?: string;
  organizerId?: string;
}

function getScopedEventWhere(
  user: AuthUser,
  filters?: DashboardFilters
): Prisma.EventWhereInput {
  const base: Prisma.EventWhereInput =
    user.role === "ADMIN"
      ? filters?.organizerId
        ? { organizerId: filters.organizerId }
        : {}
      : user.role === "ORGANIZER"
      ? { organizerId: user.id }
      : { assignedStaff: { some: { id: user.id } } };

  if (filters?.eventId) {
    return { ...base, id: filters.eventId };
  }
  return base;
}

function getRangeWindow(range: DashboardFilters["range"]) {
  const now = new Date();
  if (!range || range === "all") {
    const compareStart = new Date(now.getTime() - 30 * 86_400_000);
    const comparePrevStart = new Date(compareStart.getTime() - 30 * 86_400_000);
    return {
      start: null,
      compareStart,
      prevStart: comparePrevStart,
      prevEnd: compareStart,
    };
  }
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const start = new Date(now.getTime() - days * 86_400_000);
  const prevStart = new Date(start.getTime() - days * 86_400_000);
  return { start, compareStart: start, prevStart, prevEnd: start };
}

function calcDeltaPct(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export async function getExecutiveDashboard(
  user: AuthUser,
  filters: DashboardFilters = {}
) {
  const eventWhere = getScopedEventWhere(user, filters);
  const { start, compareStart, prevStart, prevEnd } = getRangeWindow(
    filters.range || "30d"
  );

  const [events, allScopedEvents, organizers] = await Promise.all([
    prisma.event.findMany({
      where: eventWhere,
      orderBy: { startAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        startAt: true,
        capacity: true,
        status: true,
        organizerId: true,
      },
    }),
    prisma.event.findMany({
      where: getScopedEventWhere(user, { organizerId: filters.organizerId }),
      orderBy: { startAt: "desc" },
      select: { id: true, title: true },
    }),
    user.role === "ADMIN"
      ? prisma.user.findMany({
          where: { role: { in: ["ADMIN", "ORGANIZER"] } },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const eventIds = events.map((e) => e.id);

  if (eventIds.length === 0) {
    return {
      kpis: {
        totalEvents: 0,
        eventsDeltaPct: 0,
        totalRegistrations: 0,
        registrationsDeltaPct: 0,
        totalConfirmed: 0,
        totalWaitlist: 0,
        totalCheckedIn: 0,
        attendanceRate: 0,
        attendanceDeltaPct: 0,
        estimatedRevenue: 0,
        revenueDeltaPct: 0,
        sparklineRegistrations: [0, 0, 0, 0, 0, 0, 0],
      },
      registrationsByDay: [],
      funnel: [
        { stage: "Đăng ký", count: 0 },
        { stage: "Xác nhận", count: 0 },
        { stage: "Check-in", count: 0 },
      ],
      ticketBreakdown: [],
      topCompanies: [],
      checkInsByHour: [],
      chartData: [],
      recentActivities: [],
      filterOptions: { events: allScopedEvents, organizers },
    };
  }

  const regWhereCurrent: Prisma.RegistrationWhereInput = {
    eventId: { in: eventIds },
    ...(start ? { createdAt: { gte: start } } : {}),
  };

  const regWhereCompare: Prisma.RegistrationWhereInput = {
    eventId: { in: eventIds },
    createdAt: { gte: compareStart },
  };

  const regWherePrev: Prisma.RegistrationWhereInput = {
    eventId: { in: eventIds },
    createdAt: { gte: prevStart, lt: prevEnd },
  };

  // Tổng hợp bằng groupBy / count của Prisma (không tải toàn bộ bản ghi vào bộ nhớ)
  const [
    statusGroups,
    checkedInCount,
    curPeriodRegCount,
    prevRegCount,
    curPeriodConfirmedCount,
    prevConfirmedCount,
    curPeriodCheckedInCount,
    prevCheckedInCount,
    curPeriodTicketGroups,
    prevTicketGroups,
    curEventsCount,
    prevEventsCount,
    ticketGroups,
    companyGroups,
    eventRegGroups,
    eventCheckInGroups,
    ticketTypes,
    recentRegDates,
    checkInTimes,
    recentActivityRows,
  ] = await Promise.all([
    prisma.registration.groupBy({
      by: ["status"],
      where: regWhereCurrent,
      _count: { _all: true },
    }),
    prisma.registration.count({
      where: { ...regWhereCurrent, checkedInAt: { not: null } },
    }),
    prisma.registration.count({ where: regWhereCompare }),
    prisma.registration.count({ where: regWherePrev }),
    prisma.registration.count({
      where: { ...regWhereCompare, status: "CONFIRMED" },
    }),
    prisma.registration.count({
      where: { ...regWherePrev, status: "CONFIRMED" },
    }),
    prisma.registration.count({
      where: { ...regWhereCompare, checkedInAt: { not: null } },
    }),
    prisma.registration.count({
      where: { ...regWherePrev, checkedInAt: { not: null } },
    }),
    prisma.registration.groupBy({
      by: ["ticketTypeId"],
      where: { ...regWhereCompare, status: "CONFIRMED" },
      _count: { _all: true },
    }),
    prisma.registration.groupBy({
      by: ["ticketTypeId"],
      where: { ...regWherePrev, status: "CONFIRMED" },
      _count: { _all: true },
    }),
    prisma.event.count({
      where: { ...eventWhere, createdAt: { gte: compareStart } },
    }),
    prisma.event.count({
      where: { ...eventWhere, createdAt: { gte: prevStart, lt: prevEnd } },
    }),
    prisma.registration.groupBy({
      by: ["ticketTypeId"],
      where: { ...regWhereCurrent, status: "CONFIRMED" },
      _count: { _all: true },
    }),
    prisma.registration.groupBy({
      by: ["company"],
      where: { ...regWhereCurrent, status: { in: ["CONFIRMED", "WAITLIST"] } },
      _count: { _all: true },
      orderBy: { _count: { company: "desc" } },
      take: 8,
    }),
    prisma.registration.groupBy({
      by: ["eventId", "status"],
      where: { eventId: { in: eventIds } },
      _count: { _all: true },
    }),
    prisma.registration.groupBy({
      by: ["eventId"],
      where: { eventId: { in: eventIds }, checkedInAt: { not: null } },
      _count: { _all: true },
    }),
    prisma.ticketType.findMany({
      where: { eventId: { in: eventIds } },
      select: { id: true, name: true, price: true },
    }),
    prisma.registration.findMany({
      where: regWhereCurrent,
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.registration.findMany({
      where: { ...regWhereCurrent, checkedInAt: { not: null } },
      select: { checkedInAt: true },
    }),
    prisma.registration.findMany({
      where: { eventId: { in: eventIds } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        fullName: true,
        company: true,
        status: true,
        checkedInAt: true,
        createdAt: true,
        ticketType: { select: { name: true } },
        event: { select: { id: true, title: true } },
      },
    }),
  ]);

  const statusMap = new Map(statusGroups.map((g) => [g.status, g._count._all]));
  const totalConfirmed = statusMap.get("CONFIRMED") ?? 0;
  const totalWaitlist = statusMap.get("WAITLIST") ?? 0;
  const totalCancelled = statusMap.get("CANCELLED") ?? 0;
  const totalRegistrations = totalConfirmed + totalWaitlist + totalCancelled;
  const attendanceRate =
    totalConfirmed > 0 ? Math.round((checkedInCount / totalConfirmed) * 100) : 0;

  // Doanh thu dự kiến & cơ cấu loại vé
  const ticketMetaMap = new Map(
    ticketTypes.map((t) => [t.id, { name: t.name, price: Number(t.price ?? 0) }])
  );
  let estimatedRevenue = 0;
  const ticketNameAgg = new Map<string, { count: number; revenue: number }>();

  for (const tg of ticketGroups) {
    const meta = ticketMetaMap.get(tg.ticketTypeId);
    const name = meta?.name || "Khác";
    const rev = (meta?.price ?? 0) * tg._count._all;
    estimatedRevenue += rev;
    const prev = ticketNameAgg.get(name) || { count: 0, revenue: 0 };
    ticketNameAgg.set(name, {
      count: prev.count + tg._count._all,
      revenue: prev.revenue + rev,
    });
  }

  const ticketBreakdown = Array.from(ticketNameAgg.entries()).map(
    ([name, val]) => ({
      name,
      count: val.count,
      revenue: val.revenue,
    })
  );

  // Đăng ký theo ngày (14 ngày gần nhất)
  const dayBuckets = new Map<string, number>();
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}`;
    dayBuckets.set(key, 0);
  }
  for (const r of recentRegDates) {
    const d = new Date(r.createdAt);
    const key = `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}`;
    if (dayBuckets.has(key)) {
      dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + 1);
    }
  }
  const registrationsByDay = Array.from(dayBuckets.entries()).map(
    ([date, count]) => ({ date, count })
  );

  // Phân bố check-in theo giờ (07:00 - 21:00)
  const hourCounts = new Map<number, number>();
  for (let h = 7; h <= 21; h++) hourCounts.set(h, 0);
  for (const c of checkInTimes) {
    if (!c.checkedInAt) continue;
    const h = new Date(c.checkedInAt).getHours();
    hourCounts.set(h, (hourCounts.get(h) ?? 0) + 1);
  }
  const checkInsByHour = Array.from(hourCounts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([hour, count]) => ({
      hour: `${String(hour).padStart(2, "0")}:00`,
      count,
    }));

  // Bảng tổng hợp theo từng sự kiện
  const evCheckInMap = new Map(
    eventCheckInGroups.map((g) => [g.eventId, g._count._all])
  );
  const chartData = events.map((ev) => {
    const confirmed =
      eventRegGroups.find(
        (g) => g.eventId === ev.id && g.status === "CONFIRMED"
      )?._count._all ?? 0;
    const waitlist =
      eventRegGroups.find(
        (g) => g.eventId === ev.id && g.status === "WAITLIST"
      )?._count._all ?? 0;
    const checkedIn = evCheckInMap.get(ev.id) ?? 0;
    return {
      id: ev.id,
      title: ev.title,
      capacity: ev.capacity,
      confirmed,
      waitlist,
      checkedIn,
    };
  });

  const curPeriodAttendanceRate =
    curPeriodConfirmedCount > 0
      ? Math.round((curPeriodCheckedInCount / curPeriodConfirmedCount) * 100)
      : 0;
  const prevAttendanceRate =
    prevConfirmedCount > 0
      ? Math.round((prevCheckedInCount / prevConfirmedCount) * 100)
      : 0;
  const curPeriodRevenue = curPeriodTicketGroups.reduce(
    (sum, tg) =>
      sum + (ticketMetaMap.get(tg.ticketTypeId)?.price ?? 0) * tg._count._all,
    0
  );
  const prevPeriodRevenue = prevTicketGroups.reduce(
    (sum, tg) =>
      sum + (ticketMetaMap.get(tg.ticketTypeId)?.price ?? 0) * tg._count._all,
    0
  );

  return {
    kpis: {
      totalEvents: events.length,
      eventsDeltaPct: calcDeltaPct(curEventsCount, prevEventsCount),
      totalRegistrations,
      registrationsDeltaPct: calcDeltaPct(curPeriodRegCount, prevRegCount),
      totalConfirmed,
      totalWaitlist,
      totalCheckedIn: checkedInCount,
      attendanceRate,
      attendanceDeltaPct: calcDeltaPct(curPeriodAttendanceRate, prevAttendanceRate),
      estimatedRevenue,
      revenueDeltaPct: calcDeltaPct(curPeriodRevenue, prevPeriodRevenue),
      sparklineRegistrations: registrationsByDay.slice(-7).map((d) => d.count),
    },
    registrationsByDay,
    funnel: [
      { stage: "Tổng đăng ký", count: totalRegistrations },
      { stage: "Đã xác nhận", count: totalConfirmed },
      { stage: "Đã Check-in", count: checkedInCount },
    ],
    ticketBreakdown,
    topCompanies: companyGroups.map((c) => ({
      company: c.company,
      count: c._count._all,
    })),
    checkInsByHour,
    chartData,
    recentActivities: recentActivityRows.map((r) => ({
      id: r.id,
      fullName: r.fullName,
      company: r.company,
      eventId: r.event.id,
      eventTitle: r.event.title,
      ticketName: r.ticketType?.name ?? "Tiêu chuẩn",
      type: r.checkedInAt
        ? ("CHECKIN" as const)
        : r.status === "WAITLIST"
        ? ("WAITLIST" as const)
        : r.status === "CANCELLED"
        ? ("CANCELLED" as const)
        : ("REGISTER" as const),
      timestamp: (r.checkedInAt ?? r.createdAt).toISOString(),
    })),
    filterOptions: { events: allScopedEvents, organizers },
  };
}

// Giữ tương thích ngược với các trang cũ nếu gọi getDashboardSummary
export async function getDashboardSummary(user: AuthUser) {
  const exec = await getExecutiveDashboard(user, { range: "all" });
  return {
    totalEvents: exec.kpis.totalEvents,
    totalConfirmed: exec.kpis.totalConfirmed,
    totalWaitlist: exec.kpis.totalWaitlist,
    totalCheckedIn: exec.kpis.totalCheckedIn,
    attendanceRate: exec.kpis.attendanceRate,
    chartData: exec.chartData,
    monthlyHistory: exec.registrationsByDay.slice(-6).map((d) => ({
      label: d.date,
      count: d.count,
    })),
  };
}

export async function exportEventRegistrations(
  eventId: string,
  format: "xlsx" | "csv",
  user: AuthUser
) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      venue: true,
      ticketTypes: true,
      registrations: {
        orderBy: { createdAt: "asc" },
        include: {
          ticketType: true,
          checkIn: true,
        },
      },
    },
  });

  if (!event) throw new ServiceError("Không tìm thấy sự kiện", 404);
  assertPermission(
    user,
    "registration:export",
    event,
    user.role === "STAFF"
      ? "Nhân viên check-in không có quyền xuất file"
      : "Không có quyền xuất dữ liệu sự kiện này"
  );

  // Ghi Audit Log mỗi lần xuất file
  await logAudit({
    userId: user.id,
    action: "EXPORT_REGISTRATIONS",
    entity: "Event",
    entityId: event.id,
    meta: {
      eventTitle: event.title,
      format: format.toUpperCase(),
      rowCount: event.registrations.length,
    },
  });

  const confirmedRegs = event.registrations.filter((r) => r.status === "CONFIRMED");
  const waitlistRegs = event.registrations.filter((r) => r.status === "WAITLIST");
  const checkedInRegs = event.registrations.filter((r) => r.checkIn !== null);
  const attendanceRate =
    confirmedRegs.length > 0
      ? Math.round((checkedInRegs.length / confirmedRegs.length) * 100)
      : 0;
  const estimatedRevenue = confirmedRegs.reduce(
    (sum, r) => sum + Number(r.ticketType.price ?? 0),
    0
  );

  if (format === "csv") {
    const headers = [
      "Họ và tên",
      "Email",
      "Số điện thoại",
      "Công ty / Tổ chức",
      "Chức danh",
      "Loại vé",
      "Giá vé (VND)",
      "Trạng thái",
      "Mã vé",
      "Check-in",
      "Ngày đăng ký",
    ];
    const esc = (v: unknown) => {
      const s = String(v ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = event.registrations.map((reg) =>
      [
        reg.fullName,
        reg.email,
        reg.phone,
        reg.company,
        reg.jobTitle ?? "",
        reg.ticketType.name,
        Number(reg.ticketType.price ?? 0),
        reg.status,
        reg.code,
        reg.checkIn
          ? new Date(reg.checkIn.checkedAt).toLocaleString("vi-VN")
          : "Chưa check-in",
        new Date(reg.createdAt).toLocaleString("vi-VN"),
      ]
        .map(esc)
        .join(",")
    );

    // BOM UTF-8 (\uFEFF) để Excel trên Windows đọc chuẩn tiếng Việt
    const csvContent = "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\r\n");
    return {
      buffer: Buffer.from(csvContent, "utf-8"),
      contentType: "text/csv; charset=utf-8",
      filename: `registrations-${event.slug}.csv`,
    };
  }

  // Excel chuyên nghiệp: Sheet Tổng hợp + Sheet Danh sách (header Navy, freeze, autofilter)
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Enterprise Events Platform";
  workbook.created = new Date();

  // Sheet 1: Tổng hợp
  const summarySheet = workbook.addWorksheet("Tổng hợp sự kiện");
  summarySheet.columns = [
    { width: 32 },
    { width: 42 },
  ];

  const titleRow = summarySheet.addRow([
    "ENTERPRISE EVENTS — BÁO CÁO TỔNG KẾT SỰ KIỆN",
    "",
  ]);
  summarySheet.mergeCells("A1:B1");
  titleRow.height = 32;
  titleRow.getCell(1).font = { bold: true, size: 14, color: { argb: "FFF3DFB6" } };
  titleRow.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0B1221" },
  };
  titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "center" };

  summarySheet.addRow([]);
  const metaRows = [
    ["Tên sự kiện", event.title],
    ["Địa điểm", `${event.venue.name} — ${event.venue.address}`],
    ["Thời gian", new Date(event.startAt).toLocaleString("vi-VN")],
    ["Sức chứa", event.capacity],
    ["Tổng lượt đăng ký", event.registrations.length],
    ["Đã xác nhận (CONFIRMED)", confirmedRegs.length],
    ["Danh sách chờ (WAITLIST)", waitlistRegs.length],
    ["Đã Check-in", checkedInRegs.length],
    ["Tỷ lệ tham dự", `${attendanceRate}%`],
    ["Doanh thu dự kiến (VND)", estimatedRevenue.toLocaleString("vi-VN")],
    ["Ngày xuất báo cáo", new Date().toLocaleString("vi-VN")],
  ];
  for (const [k, v] of metaRows) {
    const r = summarySheet.addRow([k, v]);
    r.getCell(1).font = { bold: true, color: { argb: "FF0F172A" } };
    r.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF8FAFC" },
    };
  }

  // Sheet 2: Danh sách đăng ký
  const sheet = workbook.addWorksheet("Danh sách đăng ký", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Họ và tên", key: "fullName", width: 25 },
    { header: "Email", key: "email", width: 30 },
    { header: "Số điện thoại", key: "phone", width: 16 },
    { header: "Công ty / Tổ chức", key: "company", width: 28 },
    { header: "Chức danh", key: "jobTitle", width: 20 },
    { header: "Loại vé", key: "ticketType", width: 18 },
    { header: "Giá vé (VND)", key: "price", width: 15 },
    { header: "Trạng thái", key: "status", width: 15 },
    { header: "Mã vé", key: "code", width: 34 },
    { header: "Check-in", key: "checkedIn", width: 20 },
    { header: "Ngày đăng ký", key: "createdAt", width: 22 },
  ];

  // Style Header Row màu Navy + chữ trắng đậm
  const headerRow = sheet.getRow(1);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0B1221" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "medium", color: { argb: "FFD4AF6A" } },
    };
  });

  for (const reg of event.registrations) {
    sheet.addRow({
      fullName: reg.fullName,
      email: reg.email,
      phone: reg.phone,
      company: reg.company,
      jobTitle: reg.jobTitle ?? "",
      ticketType: reg.ticketType.name,
      price: Number(reg.ticketType.price ?? 0),
      status: reg.status,
      code: reg.code,
      checkedIn: reg.checkIn
        ? new Date(reg.checkIn.checkedAt).toLocaleString("vi-VN")
        : "Chưa check-in",
      createdAt: new Date(reg.createdAt).toLocaleString("vi-VN"),
    });
  }

  sheet.autoFilter = {
    from: "A1",
    to: `K${Math.max(1, event.registrations.length + 1)}`,
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(buffer),
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    filename: `registrations-${event.slug}.xlsx`,
  };
}
