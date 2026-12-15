import Link from "next/link";
import { BarChart3, Download, FileText } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { getDashboardSummary } from "@/services/report.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function AdminReportsPage() {
  const user = await requirePermission("report:view");
  const summary = await getDashboardSummary(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-indigo-600" />
          Báo cáo & Xuất Dữ liệu
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Thống kê chi tiết từng sự kiện và xuất danh sách tham dự ra Excel / CSV
        </p>
      </div>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="text-base">Báo cáo theo từng Sự kiện</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {summary.chartData.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Chưa có sự kiện nào để lập báo cáo.
            </p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Sự kiện</th>
                  <th className="py-3 pr-4">Sức chứa</th>
                  <th className="py-3 pr-4">Đã xác nhận</th>
                  <th className="py-3 pr-4">Danh sách chờ</th>
                  <th className="py-3 pr-4">Đã Check-in</th>
                  <th className="py-3 pr-4">Xuất báo cáo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.chartData.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {ev.title}
                    </td>
                    <td className="py-3 pr-4">{ev.capacity}</td>
                    <td className="py-3 pr-4 text-emerald-700 font-semibold">
                      {ev.confirmed}
                    </td>
                    <td className="py-3 pr-4 text-amber-700">{ev.waitlist}</td>
                    <td className="py-3 pr-4 text-indigo-700 font-semibold">
                      {ev.checkedIn}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/admin/reports/${ev.id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="report-btn-pdf border-indigo-400/40 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25 transition-all cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Chi tiết & PDF
                          </Button>
                        </Link>
                        <a href={`/api/events/${ev.id}/export?format=xlsx`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="report-btn-excel border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 transition-all cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Excel
                          </Button>
                        </a>
                        <a href={`/api/events/${ev.id}/export?format=csv`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="report-btn-csv border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 transition-all cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            CSV
                          </Button>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
