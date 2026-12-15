"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Download,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  meta: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; role: string } | null;
}

interface AuditResponse {
  items: AuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  filterOptions: {
    users: Array<{ id: string; name: string; role: string }>;
    actions: string[];
    entities: string[];
  };
}

export default function AuditLogsPage() {
  const [data, setData] = useState<AuditResponse>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    filterOptions: { users: [], actions: [], entities: [] },
  });
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const buildParams = useCallback(
    (extra?: Record<string, string>) => {
      const p = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        ...extra,
      });
      if (userId) p.set("userId", userId);
      if (action) p.set("action", action);
      if (entity) p.set("entity", entity);
      if (from) p.set("from", from);
      if (to) p.set("to", to);
      return p.toString();
    },
    [page, userId, action, entity, from, to]
  );

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/audit-logs?${buildParams()}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  function parseMeta(raw: string | null): Record<string, unknown> | null {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return { raw };
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-[#D4AF6A]" />
            Nhật ký Hệ thống (Audit Log)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Truy vết toàn bộ thao tác quản trị, đăng nhập, xuất file và check-in (Chỉ ADMIN)
          </p>
        </div>

        <a href={`/api/audit-logs?${buildParams({ format: "csv" })}`}>
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Xuất CSV (UTF-8)
          </Button>
        </a>
      </div>

      {/* Bộ lọc */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
        <select
          value={userId}
          onChange={(e) => {
            setUserId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
        >
          <option value="">Tất cả người dùng</option>
          {data.filterOptions.users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.role})
            </option>
          ))}
        </select>

        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
        >
          <option value="">Tất cả hành động</option>
          {data.filterOptions.actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          value={entity}
          onChange={(e) => {
            setEntity(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
        >
          <option value="">Tất cả đối tượng</option>
          {data.filterOptions.entities.map((en) => (
            <option key={en} value={en}>
              {en}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
          aria-label="Từ ngày"
        />

        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
          aria-label="Đến ngày"
        />
      </div>

      {/* Bảng Audit Log */}
      <Card className="rounded-3xl border-slate-800 bg-slate-900/80 overflow-hidden">
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-10 animate-pulse rounded-xl bg-slate-800/70"
                />
              ))}
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4">Người thực hiện</th>
                  <th className="py-3.5 px-4">Hành động</th>
                  <th className="py-3.5 px-4">Đối tượng</th>
                  <th className="py-3.5 px-4 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("vi-VN")}
                    </td>
                    <td className="py-3 px-4 font-medium text-white">
                      {log.user
                        ? `${log.user.name} (${log.user.role})`
                        : "Hệ thống / Khách"}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="outline">{log.action}</Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-300">
                      {log.entity} #{log.entityId.slice(0, 10)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                      >
                        <Eye className="h-3.5 w-3.5 text-[#D4AF6A]" />
                        Diff / JSON
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Phân trang */}
          <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/50 px-5 py-3 text-xs text-slate-400">
            <span>
              Tổng <strong className="text-white">{data.total}</strong> bản ghi ·
              Trang <strong className="text-white">{data.page}</strong>/
              {data.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Sau
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal xem chi tiết Diff */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setSelectedLog(null)}
          />
          <div className="relative z-10 w-full max-w-xl rounded-3xl border border-[#D4AF6A]/40 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg text-white">
                  Chi tiết Audit Log
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedLog.action} · {selectedLog.entity} #{selectedLog.entityId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="max-h-96 overflow-auto rounded-2xl border border-slate-800 bg-slate-950 p-4 text-xs font-mono text-[#F3DFB6]">
              {JSON.stringify(parseMeta(selectedLog.meta), null, 2) || "{}"}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
