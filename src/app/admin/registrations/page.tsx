import Link from "next/link";
import { Prisma, RegistrationStatus } from "@prisma/client";
import { UserCheck, Search, Database, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TicketQrModalTrigger } from "@/components/ticket-qr-modal";
import { formatDateTime } from "@/lib/utils";

const PAGE_SIZE = 25;

export default async function AllRegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    eventId?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const user = await requireRole(["ADMIN", "ORGANIZER", "STAFF"]);
  const sp = await searchParams;

  const q = (sp.q || "").trim();
  const eventIdFilter = (sp.eventId || "").trim();
  const statusFilter =
    sp.status === "CONFIRMED" ||
    sp.status === "WAITLIST" ||
    sp.status === "CANCELLED"
      ? (sp.status as RegistrationStatus)
      : undefined;
  const page = Math.max(1, Number(sp.page || "1") || 1);

  const eventWhere: Prisma.EventWhereInput =
    user.role === "ADMIN"
      ? {}
      : user.role === "ORGANIZER"
      ? { organizerId: user.id }
      : { assignedStaff: { some: { id: user.id } } };

  const where: Prisma.RegistrationWhereInput = {
    event: eventWhere,
    ...(eventIdFilter ? { eventId: eventIdFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
            { company: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [registrations, total, scopedEvents] = await Promise.all([
    prisma.registration.findMany({
      where,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      orderBy: { createdAt: "desc" },
      include: {
        event: { select: { id: true, title: true } },
        ticketType: { select: { name: true } },
        checkIn: { select: { checkedAt: true } },
      },
    }),
    prisma.registration.count({ where }),
    prisma.event.findMany({
      where: eventWhere,
      orderBy: { startAt: "desc" },
      select: { id: true, title: true },
    }),
  ]);

  const emailsOnPage = Array.from(new Set(registrations.map((r) => r.email)));
  const noShowGroups =
    emailsOnPage.length > 0
      ? await prisma.registration.groupBy({
          by: ["email"],
          where: {
            email: { in: emailsOnPage },
            status: "CONFIRMED",
            checkedInAt: null,
            event: {
              endAt: { lt: new Date() },
              status: { not: "CANCELLED" },
            },
          },
          _count: { _all: true },
        })
      : [];
  const noShowMap = new Map(noShowGroups.map((g) => [g.email, g._count._all]));

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (eventIdFilter) params.set("eventId", eventIdFilter);
    if (statusFilter) params.set("status", statusFilter);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/admin/registrations?${qs}` : "/admin/registrations";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
          <UserCheck className="h-6 w-6 text-[#D4AF6A]" />
          Danh sách Khách đăng ký &amp; Waitlist
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Tra cứu, lọc theo sự kiện/trạng thái và xem nhanh vé QR của khách tham dự
        </p>
      </div>

      {/* Bộ lọc tìm kiếm */}
      <form
        method="GET"
        action="/admin/registrations"
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5"
      >
        <div className="relative flex-1 min-w-[230px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Tìm theo họ tên, email, SĐT hoặc công ty..."
            className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF6A]"
          />
        </div>

        <select
          name="eventId"
          defaultValue={eventIdFilter}
          className="h-10 max-w-[240px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
        >
          <option value="">Tất cả sự kiện ({scopedEvents.length})</option>
          {scopedEvents.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>

        <select
          name="status"
          defaultValue={statusFilter || ""}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="CONFIRMED">Đã xác nhận (CONFIRMED)</option>
          <option value="WAITLIST">Danh sách chờ (WAITLIST)</option>
          <option value="CANCELLED">Đã hủy (CANCELLED)</option>
        </select>

        <button
          type="submit"
          className="h-10 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-4 text-xs font-semibold text-slate-950 hover:brightness-105 cursor-pointer"
        >
          Lọc dữ liệu
        </button>

        {(q || eventIdFilter || statusFilter) && (
          <Link
            href="/admin/registrations"
            className="inline-flex h-10 items-center rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-slate-300 hover:text-white"
          >
            Xóa lọc
          </Link>
        )}
      </form>

      <Card className="rounded-3xl">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">
            Kết quả: {total.toLocaleString("vi-VN")} lượt đăng ký (Trang {page}/
            {totalPages})
          </CardTitle>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Database className="h-3.5 w-3.5 text-[#D4AF6A]" />
            Dữ liệu đồng bộ từ PostgreSQL
          </span>
        </CardHeader>
        <CardContent className="overflow-x-auto space-y-4">
          {registrations.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Không tìm thấy khách đăng ký nào phù hợp.
            </p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Khách hàng</th>
                  <th className="py-3 pr-4">Công ty</th>
                  <th className="py-3 pr-4">Sự kiện</th>
                  <th className="py-3 pr-4">Loại vé</th>
                  <th className="py-3 pr-4">Trạng thái</th>
                  <th className="py-3 pr-4">Check-in</th>
                  <th className="py-3 pr-4">Vé QR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-medium text-slate-900">{reg.fullName}</p>
                        {(noShowMap.get(reg.email) ?? 0) >= 2 && (
                          <span
                            title="Email này đã nhiều lần đăng ký nhưng không check-in (tự xếp Waitlist ở sự kiện mới)"
                            className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300"
                          >
                            Vắng {noShowMap.get(reg.email)} lần
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {reg.email} · {reg.phone}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{reg.company}</td>
                    <td className="py-3 pr-4">
                      <Link
                        href={`/admin/events/${reg.event.id}/registrations`}
                        className="text-[#F3DFB6] hover:underline font-medium"
                      >
                        {reg.event.title}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">{reg.ticketType.name}</td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          reg.status === "CONFIRMED"
                            ? "success"
                            : reg.status === "WAITLIST"
                            ? "warning"
                            : "destructive"
                        }
                      >
                        {reg.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {reg.checkIn
                        ? formatDateTime(reg.checkIn.checkedAt)
                        : "Chưa check-in"}
                    </td>
                    <td className="py-3 pr-4">
                      <TicketQrModalTrigger code={reg.code} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Phân trang */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-300">
              <span>
                Hiển thị {(page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, total)} / {total} lượt đăng ký
              </span>
              <div className="flex items-center gap-2">
                {page > 1 ? (
                  <Link
                    href={buildPageHref(page - 1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-[#D4AF6A]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Trang trước
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-1.5 text-slate-600">
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Trang trước
                  </span>
                )}

                {page < totalPages ? (
                  <Link
                    href={buildPageHref(page + 1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-[#D4AF6A]"
                  >
                    Trang sau
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-1.5 text-slate-600">
                    Trang sau
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
