import Link from "next/link";
import { ArrowLeft, Download, CalendarDays, MapPin } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getEventByIdForUser } from "@/services/event.service";
import { getExecutiveDashboard } from "@/services/report.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminAddRegistration } from "@/components/admin-add-registration";
import { ExecutiveDashboard } from "@/components/executive-dashboard";
import { TicketQrModalTrigger } from "@/components/ticket-qr-modal";
import { formatDateTime } from "@/lib/utils";


export default async function EventRegistrationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole(["ADMIN", "ORGANIZER", "STAFF"]);
  const event = await getEventByIdForUser(id, user);

  const [registrations, eventDashboard] = await Promise.all([
    prisma.registration.findMany({
      where: { eventId: id },
      orderBy: { createdAt: "desc" },
      include: {
        ticketType: true,
        checkIn: true,
      },
    }),
    getExecutiveDashboard(user, { range: "all", eventId: event.id }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại Sự kiện
          </Link>
          <h1 className="text-2xl font-bold text-white">
            {event.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#D4AF6A]" />
              {formatDateTime(event.startAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-sky-400" />
              {event.venue.name}
            </span>
            <Badge variant={event.status === "PUBLISHED" ? "success" : "outline"}>
              {event.status}
            </Badge>
          </div>
        </div>

        {user.role !== "STAFF" && (
          <div className="flex gap-2.5">
            <a href={`/api/events/${id}/export?format=xlsx`}>
              <Button
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-600 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Xuất Excel
              </Button>
            </a>
            <a href={`/api/events/${id}/export?format=csv`}>
              <Button
                size="sm"
                className="bg-orange-600 text-white hover:bg-orange-700 border border-orange-600 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Xuất CSV
              </Button>
            </a>
          </div>
        )}
      </div>

      {/* Dashboard phân tích riêng của sự kiện này */}
      <ExecutiveDashboard initialData={eventDashboard} hideFilters />

      <AdminAddRegistration
        eventId={event.id}
        eventStatus={event.status}
        ticketTypes={event.ticketTypes.map((t) => ({
          id: t.id,
          name: t.name,
          quota: t.quota,
        }))}
      />

      <Card>
        <CardHeader>
          <CardTitle>Tổng cộng: {registrations.length} lượt đăng ký</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 pr-4">Họ tên</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Công ty</th>
                <th className="py-3 pr-4">Loại vé</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 pr-4">Check-in</th>
                <th className="py-3 pr-4">Vé QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.map((reg) => (
                <tr key={reg.id}>
                  <td className="py-3 pr-4 font-medium">{reg.fullName}</td>
                  <td className="py-3 pr-4 text-slate-600">{reg.email}</td>
                  <td className="py-3 pr-4 text-slate-600">{reg.company}</td>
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
                  <td className="py-3 pr-4 text-slate-600">
                    {reg.checkIn ? formatDateTime(reg.checkIn.checkedAt) : "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <TicketQrModalTrigger code={reg.code} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
