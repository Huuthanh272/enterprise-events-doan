"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Plus,
  Download,
  Users,
  XCircle,
  CheckCircle,
  Copy,
  Pencil,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CalendarDays,
  Layers,
  QrCode,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import {
  EventWizard,
  type WizardInitialEvent,
  type WizardSpeaker,
  type WizardVenue,
} from "@/components/event-wizard";

interface EventListItem extends WizardInitialEvent {
  venue: { id: string; name: string; address: string; capacity: number };
  _count: { registrations: number };
}

interface PaginatedResponse {
  items: EventListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function AdminEventsPage() {
  const { toast } = useToast();
  const { data: session } = useSession();
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const canManage = userRole === "ADMIN" || userRole === "ORGANIZER";

  const [data, setData] = useState<PaginatedResponse>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 6,
    totalPages: 1,
  });
  const [allEvents, setAllEvents] = useState<
    Array<{ id: string; title: string; status: string; venue?: { name: string } }>
  >([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [venues, setVenues] = useState<WizardVenue[]>([]);
  const [speakers, setSpeakers] = useState<WizardSpeaker[]>([]);
  const [loading, setLoading] = useState(true);

  // Server-side filters
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  // Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventListItem | null>(null);

  // Selection & Modals
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cancelTarget, setCancelTarget] = useState<EventListItem | null>(null);
  const [bulkCancelOpen, setBulkCancelOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        scope: "admin",
        paginated: "true",
        page: String(page),
        pageSize: "6",
        sortBy,
        sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await fetch(`/api/events?${params.toString()}`);
      if (res.ok) {
        const json: PaginatedResponse = await res.json();
        setData(json);
        setSelectedIds([]);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    Promise.all([
      fetch("/api/venues"),
      fetch("/api/speakers"),
      fetch("/api/events?scope=admin"),
    ]).then(async ([vRes, sRes, eRes]) => {
      if (vRes.ok) setVenues(await vRes.json());
      if (sRes.ok) setSpeakers(await sRes.json());
      if (eRes.ok) {
        const list = await eRes.json();
        setAllEvents(Array.isArray(list) ? list : list.items ?? []);
      }
    });
  }, []);

  async function handleQuickPublish(ev: EventListItem) {
    const res = await fetch(`/api/events/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PUBLISHED" }),
    });
    if (res.ok) {
      toast({
        type: "success",
        title: "Đã xuất bản sự kiện",
        description: ev.title,
      });
      loadEvents();
    } else {
      const err = await res.json();
      toast({ type: "error", title: "Không thể xuất bản", description: err.error });
    }
  }

  async function handleDuplicate(ev: EventListItem) {
    const res = await fetch(`/api/events/${ev.id}/duplicate`, {
      method: "POST",
    });
    if (res.ok) {
      const cloned = await res.json();
      toast({
        type: "success",
        title: "Đã nhân bản sự kiện (Bản nháp)",
        description: cloned.title,
      });
      loadEvents();
    } else {
      const err = await res.json();
      toast({ type: "error", title: "Nhân bản thất bại", description: err.error });
    }
  }

  async function confirmCancelSingle() {
    if (!cancelTarget) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/events/${cancelTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast({
          type: "warning",
          title: "Đã hủy sự kiện",
          description: `Đã gửi email thông báo tới khách đăng ký của "${cancelTarget.title}".`,
        });
        setCancelTarget(null);
        loadEvents();
      } else {
        const err = await res.json();
        toast({ type: "error", title: "Hủy sự kiện thất bại", description: err.error });
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function runBulkAction(action: "PUBLISH" | "DRAFT" | "CANCEL") {
    if (selectedIds.length === 0) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/events/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, action }),
      });
      const json = await res.json();
      if (res.ok) {
        toast({
          type: "success",
          title: "Hoàn tất thao tác hàng loạt",
          description: `Đã cập nhật ${json.processed} sự kiện.`,
        });
        setBulkCancelOpen(false);
        loadEvents();
      } else {
        toast({
          type: "error",
          title: "Thao tác hàng loạt thất bại",
          description: json.error,
        });
      }
    } finally {
      setActionLoading(false);
    }
  }

  const allSelected =
    data.items.length > 0 && selectedIds.length === data.items.length;

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data.items.map((e) => e.id));
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <CalendarDays className="h-6 w-6 text-[#D4AF6A]" />
            {canManage ? "Quản lý Sự kiện" : "Sự kiện được phân công"}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {canManage
              ? "Khởi tạo qua wizard 5 bước, quản lý loại vé, diễn giả, lịch trình và thao tác hàng loạt"
              : "Danh sách các sự kiện bạn được phân công trực cổng và hỗ trợ check-in"}
          </p>
        </div>

        {canManage && (
          <Button
            onClick={() => {
              setEditingEvent(null);
              setWizardOpen((v) => !v);
            }}
            className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            {wizardOpen && !editingEvent ? "Đóng trình tạo" : "Tạo sự kiện mới"}
          </Button>
        )}
      </div>

      {/* 5-step Wizard */}
      {canManage && wizardOpen && (
        <EventWizard
          key={editingEvent?.id || "new"}
          venues={venues}
          speakers={speakers}
          initialEvent={editingEvent}
          onClose={() => {
            setWizardOpen(false);
            setEditingEvent(null);
          }}
          onSaved={() => {
            setWizardOpen(false);
            setEditingEvent(null);
            loadEvents();
          }}
        />
      )}

      {!wizardOpen && (
        <>
      {/* Filter & Sort Toolbar */}
      <div className="relative z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Tìm theo tên sự kiện, slug, địa điểm..."
            value={searchInput}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setSearchOpen(true);
            }}
            className="pl-9 pr-8"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              aria-label="Xóa tìm kiếm"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
          {searchOpen && allEvents.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-72 overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-2xl">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Tất cả sự kiện ({allEvents.length})
              </div>
              {allEvents
                .filter((ev) => {
                  const q = searchInput.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    ev.title.toLowerCase().includes(q) ||
                    (ev.venue?.name || "").toLowerCase().includes(q)
                  );
                })
                .map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onMouseDown={() => {
                      setSearchInput(ev.title);
                      setSearch(ev.title);
                      setPage(1);
                      setSearchOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-white truncate">
                        {ev.title}
                      </p>
                      {ev.venue?.name && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {ev.venue.name}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      {ev.status}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-white"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="PUBLISHED">PUBLISHED (Đang mở)</option>
          <option value="DRAFT">DRAFT (Bản nháp)</option>
          <option value="ENDED">ENDED (Đã kết thúc)</option>
          <option value="CANCELLED">CANCELLED (Đã hủy)</option>
        </select>

        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-white"
          >
            <option value="createdAt">Sắp xếp: Ngày tạo</option>
            <option value="startAt">Sắp xếp: Ngày diễn ra</option>
            <option value="title">Sắp xếp: Tên A-Z</option>
            <option value="capacity">Sắp xếp: Sức chứa</option>
          </select>

          <button
            type="button"
            onClick={() => setSortOrder((o) => (o === "asc" ? "desc" : "asc"))}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:border-[#D4AF6A]/60 cursor-pointer"
            title="Đảo chiều sắp xếp"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#D4AF6A]" />
            {sortOrder === "asc" ? "Tăng dần" : "Giảm dần"}
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF6A]/45 bg-[#E8D2A6]/10 px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-[#F3DFB6]">
            <Layers className="h-4 w-4" />
            Đã chọn {selectedIds.length} sự kiện
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={actionLoading}
              onClick={() => runBulkAction("PUBLISH")}
            >
              <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
              Xuất bản
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={actionLoading}
              onClick={() => runBulkAction("DRAFT")}
            >
              Chuyển nháp
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={actionLoading}
              onClick={() => setBulkCancelOpen(true)}
            >
              <XCircle className="h-3.5 w-3.5" />
              Hủy hàng loạt
            </Button>
          </div>
        </div>
      )}

      {/* Skeleton Loading */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState
          title="Chưa tìm thấy sự kiện nào"
          description="Thử thay đổi bộ lọc tìm kiếm hoặc khởi tạo sự kiện doanh nghiệp đầu tiên của bạn qua trình tạo 5 bước."
          action={
            <Button
              onClick={() => {
                setEditingEvent(null);
                setWizardOpen(true);
              }}
              className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold"
            >
              <Plus className="h-4 w-4" />
              Tạo sự kiện mới
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/75 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  {canManage && (
                    <th className="py-3.5 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 accent-[#D4AF6A] cursor-pointer"
                        aria-label="Chọn tất cả"
                      />
                    </th>
                  )}
                  <th className="py-3.5 px-3">Sự kiện</th>
                  <th className="py-3.5 px-3">Thời gian & Địa điểm</th>
                  <th className="py-3.5 px-3">Đăng ký</th>
                  <th className="py-3.5 px-3">Trạng thái</th>
                  <th className="py-3.5 pl-3 pr-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {data.items.map((ev) => (
                  <tr
                    key={ev.id}
                    className="hover:bg-slate-800/50 transition-colors"
                  >
                    {canManage && (
                      <td className="py-4 pl-4 pr-2 align-middle">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(ev.id)}
                          onChange={() => toggleSelect(ev.id)}
                          className="h-4 w-4 accent-[#D4AF6A] cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
                          {ev.coverImageUrl ? (
                            <img
                              src={ev.coverImageUrl}
                              alt={ev.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-500">
                              16:9
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white line-clamp-1">
                            {ev.title}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
                            <span>{ev.ticketTypes.length} loại vé</span>
                            {ev.status === "PUBLISHED" && (
                              <Link
                                href={`/events/${ev.slug}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 text-[#E2C58A] hover:underline"
                              >
                                Xem trang công khai
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-xs text-slate-300">
                      <p className="font-medium text-white">
                        {new Date(ev.startAt).toLocaleString("vi-VN")}
                      </p>
                      <p className="text-slate-400 mt-0.5 line-clamp-1">
                        {ev.venue.name}
                      </p>
                    </td>
                    <td className="py-4 px-3 text-xs font-medium text-slate-200 whitespace-nowrap">
                      {ev._count.registrations} / {ev.capacity}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      <Badge
                        variant={
                          ev.status === "PUBLISHED"
                            ? "success"
                            : ev.status === "CANCELLED"
                            ? "destructive"
                            : "outline"
                        }
                      >
                        {ev.status}
                      </Badge>
                    </td>
                    <td className="py-4 pl-3 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canManage ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingEvent(ev);
                                setWizardOpen(true);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              title="Chỉnh sửa sự kiện"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Sửa
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDuplicate(ev)}
                              title="Nhân bản sự kiện"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Link href={`/admin/events/${ev.id}/registrations`}>
                              <Button variant="outline" size="sm" title="Danh sách đăng ký">
                                <Users className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                            <a href={`/api/events/${ev.id}/export?format=xlsx`}>
                              <Button variant="outline" size="sm" title="Xuất Excel">
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                            </a>
                            {ev.status === "DRAFT" && (
                              <Button
                                size="sm"
                                onClick={() => handleQuickPublish(ev)}
                                title="Xuất bản ngay"
                              >
                                <CheckCircle className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {ev.status !== "CANCELLED" && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => setCancelTarget(ev)}
                                title="Hủy sự kiện"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </>
                        ) : (
                          <>
                            <Link href={`/admin/events/${ev.id}/registrations`}>
                              <Button variant="outline" size="sm">
                                <Users className="h-3.5 w-3.5" />
                                Khách đăng ký
                              </Button>
                            </Link>
                            <Link href="/admin/checkin">
                              <Button
                                size="sm"
                                className="bg-blue-600 text-white hover:bg-blue-700"
                              >
                                <QrCode className="h-3.5 w-3.5" />
                                Quét QR
                              </Button>
                            </Link>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/50 px-5 py-3.5 text-xs text-slate-400">
            <span>
              Hiển thị{" "}
              <strong className="text-white">{data.items.length}</strong> /{" "}
              <strong className="text-white">{data.total}</strong> sự kiện · Trang{" "}
              <strong className="text-white">{data.page}</strong>/{data.totalPages}
            </span>
            <div className="flex items-center gap-2">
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
        </div>
      )}
        </>
      )}

      {/* Luxury Cancel Confirm Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Xác nhận hủy sự kiện"
        description={`Bạn sắp hủy sự kiện "${cancelTarget?.title}". Hệ thống sẽ tự động gửi email thông báo hủy tới toàn bộ khách đã đăng ký và vô hiệu hóa vé QR.`}
        confirmLabel="Xác nhận hủy sự kiện"
        loading={actionLoading}
        onConfirm={confirmCancelSingle}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Bulk Cancel Confirm Modal */}
      <ConfirmModal
        open={bulkCancelOpen}
        title={`Hủy ${selectedIds.length} sự kiện đã chọn?`}
        description="Toàn bộ sự kiện được chọn sẽ chuyển sang trạng thái CANCELLED và gửi email thông báo hủy cho khách tham dự."
        confirmLabel="Xác nhận hủy hàng loạt"
        loading={actionLoading}
        onConfirm={() => runBulkAction("CANCEL")}
        onCancel={() => setBulkCancelOpen(false)}
      />
    </div>
  );
}
