import Link from "next/link";
import { BarChart3, Download, FileText } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { getDashboardSummary } from "@/services/report.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requirePermission("report:view");
  const summary = await getDashboardSummary(user);
  const { page: pageParam } = await searchParams;

  const PAGE_SIZE = 5;
  const totalItems = summary.chartData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const parsed = Number.parseInt(pageParam || "1", 10);
  const currentPage = Number.isFinite(parsed)
    ? Math.min(totalPages, Math.max(1, parsed))
    : 1;
  const pageItems = summary.chartData.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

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
                {pageItems.map((ev) => (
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

          {totalPages > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500">
              <span>
                Trang <strong className="text-slate-900 dark:text-white">{currentPage}</strong> /{" "}
                {totalPages} · Hiển thị{" "}
                <strong className="text-slate-900 dark:text-white">{pageItems.length}</strong> /{" "}
                {totalItems} sự kiện
              </span>
              <div className="flex items-center gap-1.5">
                {currentPage > 1 ? (
                  <Link href={`/admin/reports?page=${currentPage - 1}`}>
                    <Button variant="outline" size="sm" className="cursor-pointer">
                      ← Trang trước
                    </Button>
                  </Link>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    ← Trang trước
                  </Button>
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <Link
                    key={num}
                    href={`/admin/reports?page=${num}`}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                      num === currentPage
                        ? "bg-blue-600 text-white"
                        : "border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500"
                    }`}
                  >
                    {num}
                  </Link>
                ))}
                {currentPage < totalPages ? (
                  <Link href={`/admin/reports?page=${currentPage + 1}`}>
                    <Button variant="outline" size="sm" className="cursor-pointer">
                      Trang sau →
                    </Button>
                  </Link>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    Trang sau →
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
