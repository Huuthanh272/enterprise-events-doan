import Link from "next/link";
import { ArrowLeft, Download, Calendar, MapPin } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { getEventByIdForUser } from "@/services/event.service";
import { getExecutiveDashboard } from "@/services/report.service";
import { ExecutiveDashboard } from "@/components/executive-dashboard";
import { PrintPdfButton } from "@/components/print-pdf-button";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

export default async function EventDetailedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requirePermission("report:view");
  const [event, reportData] = await Promise.all([
    getEventByIdForUser(id, user),
    getExecutiveDashboard(user, { range: "all", eventId: id }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/admin/reports"
            className="no-print inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#F3DFB6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách báo cáo
          </Link>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF6A]">
            Báo cáo Tổng kết Sự kiện
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-normal text-white">
            {event.title}
          </h1>
          <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#D4AF6A]" />
              {formatDateTime(event.startAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#D4AF6A]" />
              {event.venue.name}
            </span>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <PrintPdfButton />
          <a href={`/api/events/${event.id}/export?format=xlsx`}>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              Excel (.xlsx)
            </Button>
          </a>
          <a href={`/api/events/${event.id}/export?format=csv`}>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              CSV (UTF-8)
            </Button>
          </a>
        </div>
      </div>

      <ExecutiveDashboard initialData={reportData} hideFilters />
    </div>
  );
}
