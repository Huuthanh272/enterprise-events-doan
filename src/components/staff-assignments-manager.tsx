"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Mail,
  MapPin,
  Search,
  Send,
  Sparkles,
  Printer,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";

export interface StaffOption {
  id: string;
  name: string;
  email: string;
  active: boolean;
}

export interface AssignmentEventItem {
  id: string;
  title: string;
  status: string;
  capacity?: number;
  startAt: string;
  endAt: string;
  venue: {
    name: string;
    address: string;
  };
  organizer: {
    id: string;
    name: string;
  };
  assignedStaff: StaffOption[];
  _count: {
    registrations: number;
  };
}

interface EmailSummary {
  attempted: number;
  delivered: number;
  failed: number;
  mode: "smtp" | "mock" | "none";
  errors?: string[];
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  PUBLISHED: {
    label: "Đang mở",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  DRAFT: {
    label: "Bản nháp",
    className: "border-slate-600 bg-slate-800 text-slate-300",
  },
  ENDED: {
    label: "Đã kết thúc",
    className: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
};

function describeEmailResult(summary?: EmailSummary): string {
  if (!summary || summary.attempted === 0) return "";
  if (summary.mode === "mock") {
    return `Đã gửi ${summary.delivered} thông báo tới chuông trong hệ thống (để gửi tới Gmail thật, hãy cấu hình SMTP Gmail trong .env).`;
  }
  if (summary.failed === 0) {
    return `Đã gửi thành công ${summary.delivered} email thông báo.`;
  }
  const detail = summary.errors?.[0];
  return detail
    ? `Gửi email thất bại (${summary.delivered}/${summary.attempted}): ${detail}`
    : `Đã gửi ${summary.delivered}/${summary.attempted} email (${summary.failed} email lỗi SMTP).`;
}

function parseEmailList(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function StaffAssignmentsManager({
  initialEvents,
  staffUsers: initialStaffUsers,
}: {
  initialEvents: AssignmentEventItem[];
  staffUsers: StaffOption[];
}) {
  const { toast } = useToast();
  const [events, setEvents] = useState<AssignmentEventItem[]>(initialEvents);
  const [staffUsers, setStaffUsers] = useState<StaffOption[]>(initialStaffUsers);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "unassigned" | "assigned">("all");

  // Modal 1: Tự nhập thêm nhân sự & phân công
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [staffNameInput, setStaffNameInput] = useState("");
  const [staffEmailInput, setStaffEmailInput] = useState("");
  const [staffPickerSearch, setStaffPickerSearch] = useState("");
  const [onlyFreeStaff, setOnlyFreeStaff] = useState(false);
  const [showDirectory, setShowDirectory] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 4;
  const [assignEmailSubject, setAssignEmailSubject] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [sendAssignEmail, setSendAssignEmail] = useState(true);
  const [submittingAssign, setSubmittingAssign] = useState(false);

  // Modal 2: Tự soạn & gửi email thông báo
  const [notifyEvent, setNotifyEvent] = useState<AssignmentEventItem | null>(null);
  const [notifyEmailsInput, setNotifyEmailsInput] = useState("");
  const [notifySubject, setNotifySubject] = useState("");
  const [notifyNote, setNotifyNote] = useState("");
  const [submittingNotify, setSubmittingNotify] = useState(false);

  // Modal 3: Gỡ phân công
  const [removeTarget, setRemoveTarget] = useState<{
    event: AssignmentEventItem;
    staff: StaffOption;
  } | null>(null);
  const [removeReason, setRemoveReason] = useState("");
  const [sendRemoveEmail, setSendRemoveEmail] = useState(true);
  const [submittingRemove, setSubmittingRemove] = useState(false);

  // Modal 4: Hiển thị thông tin đăng nhập STAFF mới 1 lần (khi SMTP chưa gửi ra mail thật)
  const [newCredential, setNewCredential] = useState<{
    name: string;
    email: string;
    tempPassword: string;
  } | null>(null);
  const [copiedCredential, setCopiedCredential] = useState(false);

  const selectedAssignEvent = useMemo(
    () => events.find((ev) => ev.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const staffAvailabilityList = useMemo(() => {
    const targetStart = selectedAssignEvent
      ? new Date(selectedAssignEvent.startAt).getTime()
      : null;
    const targetEnd = selectedAssignEvent
      ? new Date(selectedAssignEvent.endAt).getTime()
      : null;
    const q = staffPickerSearch.trim().toLowerCase();

    return staffUsers
      .map((s) => {
        const assignedEvents = events.filter(
          (ev) =>
            ev.status !== "CANCELLED" &&
            ev.assignedStaff.some((as) => as.id === s.id)
        );
        const alreadyAssigned = selectedAssignEvent
          ? selectedAssignEvent.assignedStaff.some((as) => as.id === s.id)
          : false;
        const hasConflict =
          targetStart !== null && targetEnd !== null
            ? assignedEvents.some((ev) => {
                if (ev.id === selectedAssignEvent?.id) return false;
                const evStart = new Date(ev.startAt).getTime();
                const evEnd = new Date(ev.endAt).getTime();
                return evStart < targetEnd && evEnd > targetStart;
              })
            : false;
        const activeWorkload = assignedEvents.filter(
          (ev) => ev.status === "PUBLISHED" || ev.status === "DRAFT"
        ).length;

        const availability: "ASSIGNED" | "CONFLICT" | "BUSY" | "FREE" =
          alreadyAssigned
            ? "ASSIGNED"
            : hasConflict
            ? "CONFLICT"
            : activeWorkload >= 3
            ? "BUSY"
            : "FREE";

        return { staff: s, availability, activeWorkload };
      })
      .filter(({ staff, availability }) => {
        if (onlyFreeStaff && availability !== "FREE") return false;
        if (!q) return true;
        return (
          staff.name.toLowerCase().includes(q) ||
          staff.email.toLowerCase().includes(q)
        );
      });
  }, [events, staffUsers, selectedAssignEvent, staffPickerSearch, onlyFreeStaff]);

  const unassignedCount = useMemo(
    () =>
      events.filter(
        (ev) => ev.status !== "CANCELLED" && ev.assignedStaff.length === 0
      ).length,
    [events]
  );

  const assignedCount = useMemo(
    () =>
      events.filter(
        (ev) => ev.status !== "CANCELLED" && ev.assignedStaff.length > 0
      ).length,
    [events]
  );

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (filterMode === "unassigned" && ev.assignedStaff.length > 0) return false;
      if (filterMode === "assigned" && ev.assignedStaff.length === 0) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.venue.name.toLowerCase().includes(q) ||
        ev.assignedStaff.some(
          (s) =>
            s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
        )
      );
    });
  }, [events, search, filterMode]);

  const assignableEvents = useMemo(
    () => events.filter((ev) => ev.status !== "CANCELLED"),
    [events]
  );

  function getRecommendedStaffCount(capacity?: number) {
    return Math.max(2, Math.ceil((capacity || 100) / 100));
  }

  function openAssignModal(presetEventId?: string, preselectedIds: string[] = []) {
    const targetEvent =
      assignableEvents.find((ev) => ev.id === presetEventId) ||
      assignableEvents.find((ev) => ev.assignedStaff.length === 0) ||
      assignableEvents[0];
    setSelectedEventId(targetEvent?.id ?? "");
    setSelectedStaffIds(preselectedIds);
    setStaffNameInput("");
    setStaffEmailInput("");
    setAssignEmailSubject(
      targetEvent ? `[Phân công Check-in] ${targetEvent.title}` : ""
    );
    setAssignNote("");
    setSendAssignEmail(true);
    setAssignModalOpen(true);
  }

  function openAutoAssignModal(ev: AssignmentEventItem) {
    const recommended = getRecommendedStaffCount(ev.capacity);
    const needed = Math.max(1, recommended - ev.assignedStaff.length);
    const targetStart = new Date(ev.startAt).getTime();
    const targetEnd = new Date(ev.endAt).getTime();

    const candidates = staffUsers
      .filter((s) => !ev.assignedStaff.some((as) => as.id === s.id))
      .map((s) => {
        const assignedEvents = events.filter(
          (item) =>
            item.status !== "CANCELLED" &&
            item.assignedStaff.some((as) => as.id === s.id)
        );
        const hasConflict = assignedEvents.some((item) => {
          if (item.id === ev.id) return false;
          const sTime = new Date(item.startAt).getTime();
          const eTime = new Date(item.endAt).getTime();
          return sTime < targetEnd && eTime > targetStart;
        });
        const workload = assignedEvents.filter(
          (item) => item.status === "PUBLISHED" || item.status === "DRAFT"
        ).length;
        return { staff: s, hasConflict, workload };
      })
      .filter((c) => !c.hasConflict)
      .sort((a, b) => a.workload - b.workload)
      .slice(0, needed)
      .map((c) => c.staff.id);

    if (candidates.length === 0) {
      toast({
        type: "warning",
        title: "Không còn nhân sự rảnh",
        description: "Tất cả nhân sự hiện đều bận hoặc trùng lịch với sự kiện này.",
      });
      return;
    }

    openAssignModal(ev.id, candidates);
  }

  function openNotifyModal(ev: AssignmentEventItem, singleStaff?: StaffOption) {
    const defaultEmails = singleStaff
      ? singleStaff.email
      : ev.assignedStaff.map((s) => s.email).join(", ");
    setNotifyEvent(ev);
    setNotifyEmailsInput(defaultEmails);
    setNotifySubject(`[Nhắc lịch Check-in] ${ev.title}`);
    setNotifyNote("");
  }

  async function handleAssignSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEventId) {
      toast({
        type: "warning",
        title: "Chưa chọn sự kiện",
        description: "Vui lòng chọn sự kiện cần phân công nhân sự.",
      });
      return;
    }

    const trimmedName = staffNameInput.trim();
    const trimmedEmail = staffEmailInput.trim();
    const targets: Array<{ name: string; email: string }> = selectedStaffIds
      .map((id) => staffUsers.find((s) => s.id === id))
      .filter((s): s is StaffOption => Boolean(s))
      .map((s) => ({ name: s.name, email: s.email }));

    if (
      trimmedName.length >= 2 &&
      trimmedEmail &&
      !targets.some((t) => t.email.toLowerCase() === trimmedEmail.toLowerCase())
    ) {
      targets.push({ name: trimmedName, email: trimmedEmail });
    }

    if (targets.length === 0) {
      toast({
        type: "warning",
        title: "Chưa chọn nhân sự",
        description:
          "Vui lòng chọn ít nhất 1 nhân sự từ danh sách hoặc nhập đầy đủ họ tên và email.",
      });
      return;
    }

    setSubmittingAssign(true);
    try {
      let latestEvent: AssignmentEventItem | null = null;
      let successCount = 0;
      let lastError = "";
      let lastPayload: {
        createdAccount?: boolean;
        tempPassword?: string;
        staff?: StaffOption;
        emailSummary?: EmailSummary;
      } | null = null;

      for (const target of targets) {
        const res = await fetch("/api/staff-assignments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId: selectedEventId,
            staffName: target.name,
            staffEmail: target.email,
            sendEmail: sendAssignEmail,
            emailSubject: assignEmailSubject.trim() || undefined,
            note: assignNote.trim() || undefined,
          }),
        });
        const payload = await res.json();
        if (!res.ok) {
          lastError = payload.error || "Đã có lỗi xảy ra.";
          continue;
        }
        successCount += 1;
        latestEvent = payload.event;
        lastPayload = payload;
        if (payload.staff) {
          setStaffUsers((prev) =>
            prev.some((s) => s.id === payload.staff.id)
              ? prev
              : [...prev, payload.staff].sort((a, b) =>
                  a.name.localeCompare(b.name, "vi")
                )
          );
        }
      }

      if (successCount === 0) {
        toast({
          type: "error",
          title: "Không thể thêm phân công",
          description: lastError || "Đã có lỗi xảy ra.",
        });
        return;
      }

      if (latestEvent) {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === latestEvent!.id ? { ...ev, ...latestEvent } : ev))
        );
      }

      setAssignModalOpen(false);
      setSelectedStaffIds([]);
      window.dispatchEvent(new Event("ee:notifications-updated"));

      const emailText = describeEmailResult(lastPayload?.emailSummary);
      const hasMailFailure = (lastPayload?.emailSummary?.failed ?? 0) > 0;
      const smtpDeliveredReal =
        lastPayload?.emailSummary?.mode === "smtp" &&
        (lastPayload?.emailSummary?.delivered ?? 0) > 0 &&
        !hasMailFailure;

      if (
        targets.length === 1 &&
        lastPayload?.createdAccount &&
        lastPayload?.tempPassword &&
        !smtpDeliveredReal
      ) {
        setCopiedCredential(false);
        setNewCredential({
          name: lastPayload.staff?.name ?? targets[0].name,
          email: lastPayload.staff?.email ?? targets[0].email,
          tempPassword: lastPayload.tempPassword,
        });
      }

      toast({
        type: hasMailFailure ? "warning" : "success",
        title:
          successCount > 1
            ? `Đã phân công ${successCount} nhân sự thành công`
            : `Đã phân công ${targets[0].name}`,
        description: emailText || "Đã lưu phân công vào sự kiện.",
      });
    } catch {
      toast({
        type: "error",
        title: "Lỗi kết nối",
        description: "Không thể gửi yêu cầu phân công, vui lòng thử lại.",
      });
    } finally {
      setSubmittingAssign(false);
    }
  }

  async function handleNotifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!notifyEvent) return;

    const toEmails = parseEmailList(notifyEmailsInput);
    if (toEmails.length === 0) {
      toast({
        type: "warning",
        title: "Chưa có email người nhận",
        description: "Vui lòng nhập ít nhất 1 địa chỉ email người nhận.",
      });
      return;
    }

    if (!notifySubject.trim()) {
      toast({
        type: "warning",
        title: "Chưa có tiêu đề email",
        description: "Vui lòng nhập tiêu đề email.",
      });
      return;
    }

    setSubmittingNotify(true);
    try {
      const res = await fetch("/api/staff-assignments/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: notifyEvent.id,
          toEmails,
          subject: notifySubject.trim(),
          note: notifyNote.trim() || undefined,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        toast({
          type: "error",
          title: "Không thể gửi email",
          description: payload.error || "Đã có lỗi xảy ra.",
        });
        return;
      }

      const failed = payload.emailSummary?.failed ?? 0;
      window.dispatchEvent(new Event("ee:notifications-updated"));
      if (failed === 0) {
        setNotifyEvent(null);
        setNotifyNote("");
      }

      toast({
        type: failed > 0 ? "error" : "success",
        title: failed > 0 ? "Gửi email không thành công" : "Đã gửi email thông báo",
        description: describeEmailResult(payload.emailSummary),
      });
    } catch {
      toast({
        type: "error",
        title: "Lỗi kết nối",
        description: "Không thể gửi email lúc này, vui lòng thử lại.",
      });
    } finally {
      setSubmittingNotify(false);
    }
  }

  async function handleRemoveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!removeTarget) return;

    setSubmittingRemove(true);
    try {
      const res = await fetch("/api/staff-assignments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: removeTarget.event.id,
          staffId: removeTarget.staff.id,
          sendEmail: sendRemoveEmail,
          reason: removeReason.trim() || undefined,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        toast({
          type: "error",
          title: "Không thể gỡ phân công",
          description: payload.error || "Đã có lỗi xảy ra.",
        });
        return;
      }

      setEvents((prev) =>
        prev.map((ev) => (ev.id === payload.event.id ? payload.event : ev))
      );
      const removedName = removeTarget.staff.name;
      setRemoveTarget(null);
      setRemoveReason("");
      window.dispatchEvent(new Event("ee:notifications-updated"));
      const hasMailFailure = (payload.emailSummary?.failed ?? 0) > 0;
      toast({
        type: hasMailFailure ? "warning" : "info",
        title: `Đã gỡ ${removedName} khỏi sự kiện`,
        description:
          describeEmailResult(payload.emailSummary) ||
          "Cập nhật danh sách phân công hoàn tất.",
      });
    } catch {
      toast({
        type: "error",
        title: "Lỗi kết nối",
        description: "Không thể gỡ phân công, vui lòng thử lại.",
      });
    } finally {
      setSubmittingRemove(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <ClipboardList className="h-6 w-6 text-[#D4AF6A]" />
            Phân công Nhân sự Check-in
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tự thêm nhân sự phụ trách, soạn &amp; gửi email thông báo lịch trực cho từng sự kiện
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            className="bg-rose-600 text-white hover:bg-rose-700 border-rose-600 shadow-sm cursor-pointer"
            title="In / Xuất PDF Lịch trực Nhân sự tổng hợp"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            In Lịch trực
          </Button>
          <Button
            type="button"
            onClick={() => openAssignModal()}
            disabled={assignableEvents.length === 0}
            className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold hover:brightness-105 cursor-pointer"
          >
            <UserPlus className="h-4 w-4 mr-1.5" />
            Tạo phân công mới
          </Button>
        </div>
      </div>

      {/* Bảng In Lịch trực tổng hợp (chỉ hiển thị khi In / Xuất PDF) */}
      <div className="hidden print:block space-y-4">
        <div className="border-b border-slate-300 pb-3">
          <h2 className="text-xl font-bold text-slate-900">
            Lịch Phân Công Nhân Sự Trực Cổng Check-in — Enterprise Events
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Tổng số sự kiện: {events.length} · Đã phân công: {assignedCount} · Chưa phân công: {unassignedCount}
          </p>
        </div>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-300 text-slate-700">
              <th className="py-2 pr-3">Sự kiện</th>
              <th className="py-2 pr-3">Thời gian</th>
              <th className="py-2 pr-3">Địa điểm</th>
              <th className="py-2">Nhân sự phụ trách</th>
            </tr>
          </thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev.id} className="border-b border-slate-200 align-top">
                <td className="py-2 pr-3 font-semibold text-slate-900">{ev.title}</td>
                <td className="py-2 pr-3 whitespace-nowrap text-slate-700">
                  {formatDateTime(ev.startAt)}
                </td>
                <td className="py-2 pr-3 text-slate-700">{ev.venue.name}</td>
                <td className="py-2 text-slate-800">
                  {ev.assignedStaff.length > 0
                    ? ev.assignedStaff.map((s) => `${s.name} (${s.email})`).join(", ")
                    : "Chưa phân công"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* KPI summary (4 thẻ bấm lọc trực tiếp — có hiệu ứng hover nổi & thanh viền màu trên cùng) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          style={{ ["--kpi-accent" as string]: "#2563EB" }}
          onClick={() => {
            setFilterMode("all");
            setPage(1);
          }}
          className={`dash-kpi-card rounded-2xl border p-4 flex items-center gap-3.5 text-left cursor-pointer ${
            filterMode === "all"
              ? "border-blue-500 bg-slate-900/90 ring-2 ring-blue-500/30"
              : "border-slate-800 bg-slate-900/80"
          }`}
          title="Bấm để xem tất cả sự kiện"
        >
          <div className="dash-kpi-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-400/40 bg-blue-500/15 text-blue-500">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Sự kiện đang quản lý</p>
            <p className="text-xl font-bold text-white">{events.length}</p>
          </div>
        </button>

        <button
          type="button"
          style={{ ["--kpi-accent" as string]: "#0284C7" }}
          onClick={() => setShowDirectory((v) => !v)}
          className={`dash-kpi-card rounded-2xl border p-4 flex items-center justify-between gap-3 text-left cursor-pointer ${
            showDirectory
              ? "border-sky-500 bg-slate-900/90 ring-2 ring-sky-500/30"
              : "border-slate-800 bg-slate-900/80"
          }`}
          title="Bấm để xem toàn bộ danh sách nhân sự STAFF"
        >
          <div className="flex items-center gap-3">
            <div className="dash-kpi-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-500">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Nhân sự STAFF</p>
              <p className="text-xl font-bold text-white">{staffUsers.length}</p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-blue-600 dark:text-sky-300 shrink-0">
            {showDirectory ? "Ẩn" : "Xem →"}
          </span>
        </button>

        <button
          type="button"
          style={{ ["--kpi-accent" as string]: "#059669" }}
          onClick={() => {
            setFilterMode("assigned");
            setPage(1);
          }}
          className={`dash-kpi-card rounded-2xl border p-4 flex items-center gap-3.5 text-left cursor-pointer ${
            filterMode === "assigned"
              ? "border-emerald-500 bg-slate-900/90 ring-2 ring-emerald-500/30"
              : "border-slate-800 bg-slate-900/80"
          }`}
          title="Bấm để lọc các sự kiện đã có nhân sự"
        >
          <div className="dash-kpi-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-500">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Sự kiện đã có nhân sự</p>
            <p className="text-xl font-bold text-white">{assignedCount}</p>
          </div>
        </button>

        <button
          type="button"
          style={{ ["--kpi-accent" as string]: "#D97706" }}
          onClick={() => {
            setFilterMode("unassigned");
            setPage(1);
          }}
          className={`dash-kpi-card rounded-2xl border p-4 flex items-center gap-3.5 text-left cursor-pointer ${
            filterMode === "unassigned"
              ? "border-amber-500 bg-slate-900/90 ring-2 ring-amber-500/30"
              : "border-slate-800 bg-slate-900/80"
          }`}
          title="Bấm để lọc các sự kiện chưa có nhân sự"
        >
          <div
            className={`dash-kpi-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              unassignedCount > 0
                ? "border-amber-400/40 bg-amber-500/15 text-amber-500"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-500"
            }`}
          >
            {unassignedCount > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-xs text-slate-400">Sự kiện chưa có nhân sự</p>
            <p className="text-xl font-bold text-white">{unassignedCount}</p>
          </div>
        </button>
      </div>

      {/* Danh bạ toàn bộ Nhân sự STAFF (mở khi bấm vào thẻ Nhân sự STAFF hoạt động) */}
      {showDirectory && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-sky-400" />
              Danh sách toàn bộ Nhân sự STAFF ({staffUsers.length})
            </h2>
            <span className="text-xs text-slate-400">
              Mật khẩu mặc định tài khoản mẫu: <code className="font-mono font-semibold text-blue-600 dark:text-[#F3DFB6]">Staff@123</code>
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {staffUsers.map((s) => {
              const activeCount = events.filter(
                (ev) =>
                  (ev.status === "PUBLISHED" || ev.status === "DRAFT") &&
                  ev.assignedStaff.some((as) => as.id === s.id)
              ).length;
              const isBusy = activeCount >= 3;
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {s.name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {s.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      isBusy
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : activeCount > 0
                        ? "bg-blue-500/15 text-blue-600 dark:text-sky-300"
                        : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {isBusy
                      ? `Đang bận (${activeCount} SK)`
                      : activeCount > 0
                      ? `Đang nhận ${activeCount} SK`
                      : "Đang rảnh"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên sự kiện, địa điểm hoặc tên/email nhân sự..."
            className="pl-9 h-10 rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2">
          {(
            [
              {
                id: "all",
                label: "Tất cả",
                activeCls: "bg-blue-600 border-blue-600 text-white shadow-sm",
                idleCls: "dash-filter-blue border-slate-700/80 bg-slate-900 text-slate-300",
              },
              {
                id: "unassigned",
                label: "Chưa phân công",
                activeCls: "bg-orange-600 border-orange-600 text-white shadow-sm",
                idleCls: "dash-filter-amber border-slate-700/80 bg-slate-900 text-slate-300",
              },
              {
                id: "assigned",
                label: "Đã phân công",
                activeCls: "bg-emerald-600 border-emerald-600 text-white shadow-sm",
                idleCls: "report-btn-excel border-slate-700/80 bg-slate-900 text-slate-300",
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilterMode(tab.id);
                setPage(1);
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all hover:-translate-y-0.5 cursor-pointer ${
                filterMode === tab.id ? tab.activeCls : tab.idleCls
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Event Cards Grid */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-10 text-center">
          <p className="text-sm text-slate-300">
            Không có sự kiện nào phù hợp với bộ lọc hiện tại.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {filteredEvents
              .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
              .map((ev) => {
            const statusInfo = STATUS_BADGE[ev.status] ?? {
              label: ev.status,
              className: "border-slate-700 bg-slate-800 text-slate-300",
            };
            const isCancelled = ev.status === "CANCELLED";

            return (
              <Card
                key={ev.id}
                className="rounded-3xl border-slate-800 bg-slate-900/80 flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-base text-white leading-snug">
                      {ev.title}
                    </CardTitle>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#D4AF6A]" />
                      {ev.venue.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-sky-400" />
                      {formatDateTime(ev.startAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-emerald-400" />
                      {ev._count.registrations} khách xác nhận
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col justify-between gap-4 flex-1">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Nhân sự phụ trách ({ev.assignedStaff.length})
                    </p>
                    {ev.assignedStaff.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/50 px-3.5 py-3 text-xs text-slate-400 italic">
                        Chưa có nhân viên nào được phân công cho sự kiện này.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {ev.assignedStaff.map((s) => (
                          <div
                            key={s.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-950/90 pl-3 pr-1.5 py-1 text-xs text-slate-100"
                          >
                            <span className="font-medium text-white">{s.name}</span>
                            <span className="text-slate-400">({s.email})</span>
                            <button
                              type="button"
                              onClick={() => openNotifyModal(ev, s)}
                              title={`Soạn & gửi email cho ${s.name}`}
                              className="ml-0.5 rounded-full p-1 text-[#D4AF6A] hover:bg-[#D4AF6A]/15 hover:text-[#F3DFB6] transition-colors cursor-pointer"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRemoveReason("");
                                setSendRemoveEmail(true);
                                setRemoveTarget({ event: ev, staff: s });
                              }}
                              title={`Gỡ ${s.name} khỏi sự kiện`}
                              className="rounded-full p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card Actions + Định mức nhân sự */}
                  {(() => {
                    const recommended = getRecommendedStaffCount(ev.capacity);
                    const isEnough = ev.assignedStaff.length >= recommended;
                    return (
                      <div className="space-y-2.5 border-t border-slate-800/90 pt-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">
                            Định mức đề xuất ({ev.capacity ?? 100} khách):{" "}
                            <strong className="text-white">{recommended} nhân sự</strong>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              isEnough
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {isEnough
                              ? `✓ Đủ (${ev.assignedStaff.length}/${recommended})`
                              : `Thiếu ${recommended - ev.assignedStaff.length} người (${ev.assignedStaff.length}/${recommended})`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isCancelled}
                              onClick={() => openAssignModal(ev.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF6A]/45 bg-[#D4AF6A]/10 px-3 py-1.5 text-xs font-semibold text-[#F3DFB6] hover:bg-[#D4AF6A]/20 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Thêm nhân sự
                            </button>

                            {!isEnough && !isCancelled && (
                              <button
                                type="button"
                                onClick={() => openAutoAssignModal(ev)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all cursor-pointer"
                                title="Tự động chọn nhân sự đang rảnh & ít việc nhất"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                Tự động đề xuất
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => openNotifyModal(ev)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Soạn &amp; gửi mail
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            );
          })}
          </div>

          {filteredEvents.length > PAGE_SIZE && (() => {
            const totalPages = Math.ceil(filteredEvents.length / PAGE_SIZE);
            const currentPage = Math.min(page, totalPages);
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs text-slate-400">
                <span>
                  Trang <strong className="text-white">{currentPage}</strong> / {totalPages} · Hiển thị{" "}
                  <strong className="text-white">
                    {Math.min(PAGE_SIZE, filteredEvents.length - (currentPage - 1) * PAGE_SIZE)}
                  </strong>{" "}
                  / {filteredEvents.length} sự kiện
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer"
                  >
                    ← Trang trước
                  </Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        num === currentPage
                          ? "bg-blue-600 text-white"
                          : "border border-slate-700/60 text-slate-300 hover:border-blue-500/60"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="cursor-pointer"
                  >
                    Trang sau →
                  </Button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Modal 1: Tự nhập thêm nhân sự & phân công */}
      {assignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={submittingAssign ? undefined : () => setAssignModalOpen(false)}
          />
          <div className="relative z-10 my-auto w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#D4AF6A]/35 bg-slate-900 p-6 shadow-2xl shadow-black/70">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="font-serif text-xl font-normal text-white">
                  Thêm nhân sự Check-in
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Tự nhập họ tên và email nhân sự (nếu email chưa có tài khoản STAFF hệ thống sẽ tự tạo mới)
                </p>
              </div>
              <button
                type="button"
                disabled={submittingAssign}
                onClick={() => setAssignModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              {/* Chọn sự kiện */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Sự kiện *
                </label>
                <select
                  value={selectedEventId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedEventId(nextId);
                    const ev = assignableEvents.find((item) => item.id === nextId);
                    if (ev) {
                      setAssignEmailSubject(`[Phân công Check-in] ${ev.title}`);
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
                  required
                >
                  <option value="">-- Chọn sự kiện --</option>
                  {assignableEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({formatDateTime(ev.startAt)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Danh sách nhân sự STAFF có sẵn kèm trạng thái Rảnh / Bận / Trùng lịch */}
              <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-950/50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                    <span>Chọn nhiều nhân sự ({staffUsers.length})</span>
                    {selectedStaffIds.length > 0 && (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Đã chọn {selectedStaffIds.length}
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => setOnlyFreeStaff((v) => !v)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      onlyFreeStaff
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        : "bg-slate-800/70 text-slate-300 border border-slate-700 hover:border-slate-500"
                    }`}
                  >
                    {onlyFreeStaff ? "✓ Đang lọc: Người rảnh" : "Chỉ hiện người đang rảnh"}
                  </button>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={staffPickerSearch}
                    onChange={(e) => setStaffPickerSearch(e.target.value)}
                    placeholder="Tìm nhanh theo tên hoặc email nhân sự..."
                    className="h-9 rounded-xl pl-8 text-xs"
                  />
                </div>

                <div className="max-h-72 overflow-y-auto overscroll-contain grid gap-2 sm:grid-cols-2 pr-1">
                  {staffAvailabilityList.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Không tìm thấy nhân sự phù hợp. Bạn có thể tự nhập tên &amp; email bên dưới để cấp tài khoản mới.
                    </p>
                  ) : (
                    staffAvailabilityList.map(({ staff, availability, activeWorkload }) => {
                      const isSelected = selectedStaffIds.includes(staff.id);
                      const badge =
                        availability === "ASSIGNED"
                          ? { label: "Đã phân công", cls: "bg-slate-500/15 text-slate-400" }
                          : availability === "CONFLICT"
                          ? { label: "Trùng lịch", cls: "bg-rose-500/15 text-rose-500" }
                          : availability === "BUSY"
                          ? {
                              label: `Đang bận (${activeWorkload} SK)`,
                              cls: "bg-amber-500/15 text-amber-500",
                            }
                          : { label: "Đang rảnh", cls: "bg-emerald-500/15 text-emerald-500" };
                      return (
                        <button
                          key={staff.id}
                          type="button"
                          disabled={availability === "ASSIGNED"}
                          onClick={() => {
                            setSelectedStaffIds((prev) =>
                              prev.includes(staff.id)
                                ? prev.filter((id) => id !== staff.id)
                                : [...prev, staff.id]
                            );
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                            availability === "ASSIGNED"
                              ? "border-slate-800/50 opacity-50 cursor-not-allowed"
                              : isSelected
                              ? "border-blue-500 bg-blue-500/15 ring-1 ring-blue-500/40 cursor-pointer"
                              : "border-slate-800/70 hover:border-blue-500/50 hover:bg-slate-900/60 cursor-pointer"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate">
                              {isSelected ? "✓ " : ""}
                              {staff.name}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {staff.email}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Tự nhập họ tên + email nhân sự mới (tùy chọn nếu đã chọn từ danh sách trên) */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Hoặc thêm nhân sự mới (Họ tên)
                  </label>
                  <Input
                    value={staffNameInput}
                    onChange={(e) => setStaffNameInput(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn An"
                    className="h-10 rounded-xl text-sm"
                    required={selectedStaffIds.length === 0}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email nhân sự mới
                  </label>
                  <Input
                    type="email"
                    value={staffEmailInput}
                    onChange={(e) => setStaffEmailInput(e.target.value)}
                    placeholder="Ví dụ: an.nguyen@gmail.com"
                    className="h-10 rounded-xl text-sm"
                    required={selectedStaffIds.length === 0}
                  />
                </div>
              </div>

              {/* Tùy chọn gửi email + cho phép tự viết tiêu đề & nội dung */}
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendAssignEmail}
                  onChange={(e) => setSendAssignEmail(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D4AF6A] cursor-pointer"
                />
                <span className="text-xs text-slate-200 leading-relaxed">
                  <strong className="text-white">Gửi email thông báo ngay</strong> kèm lịch sự kiện, link mở trang Quét QR Check-in và thông tin đăng nhập (nếu là nhân sự mới).
                </span>
              </label>

              {sendAssignEmail && (
                <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Tiêu đề email
                    </label>
                    <Input
                      value={assignEmailSubject}
                      onChange={(e) => setAssignEmailSubject(e.target.value)}
                      placeholder="Nhập tiêu đề email..."
                      className="h-9 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Nội dung / lời nhắn gửi kèm email (tự viết)
                    </label>
                    <textarea
                      rows={3}
                      value={assignNote}
                      onChange={(e) => setAssignNote(e.target.value)}
                      placeholder="Nhập ghi chú nhiệm vụ, thời gian có mặt, vị trí quầy trực..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF6A]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submittingAssign}
                  onClick={() => setAssignModalOpen(false)}
                  className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={submittingAssign}
                  className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold hover:brightness-105 cursor-pointer"
                >
                  {submittingAssign ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : sendAssignEmail ? (
                    <Send className="h-4 w-4 mr-1.5" />
                  ) : (
                    <UserPlus className="h-4 w-4 mr-1.5" />
                  )}
                  {sendAssignEmail
                    ? "Thêm phân công & Gửi email"
                    : "Thêm phân công"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Tự soạn & gửi email */}
      {notifyEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={submittingNotify ? undefined : () => setNotifyEvent(null)}
          />
          <div className="relative z-10 my-auto w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-[#D4AF6A]/35 bg-slate-900 p-6 shadow-2xl shadow-black/70">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-serif text-xl font-normal text-white">
                  Soạn &amp; Gửi Email Thông báo
                </h2>
                <p className="text-xs text-slate-400 mt-1">{notifyEvent.title}</p>
              </div>
              <button
                type="button"
                disabled={submittingNotify}
                onClick={() => setNotifyEvent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleNotifySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email người nhận * (nhiều email cách nhau bởi dấu phẩy hoặc xuống dòng)
                </label>
                <textarea
                  rows={2}
                  value={notifyEmailsInput}
                  onChange={(e) => setNotifyEmailsInput(e.target.value)}
                  placeholder="Ví dụ: nhanvien1@gmail.com, nhanvien2@gmail.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF6A]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Tiêu đề email *
                </label>
                <Input
                  value={notifySubject}
                  onChange={(e) => setNotifySubject(e.target.value)}
                  placeholder="Nhập tiêu đề email..."
                  className="h-10 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Nội dung email (tự viết)
                </label>
                <textarea
                  rows={4}
                  value={notifyNote}
                  onChange={(e) => setNotifyNote(e.target.value)}
                  placeholder="Nhập nội dung thông báo, thời gian tập trung, lưu ý cho nhân sự..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF6A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submittingNotify}
                  onClick={() => setNotifyEvent(null)}
                  className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Đóng
                </Button>
                <Button
                  type="submit"
                  disabled={submittingNotify}
                  className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold hover:brightness-105 cursor-pointer"
                >
                  {submittingNotify ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <Send className="h-4 w-4 mr-1.5" />
                  )}
                  Gửi email ngay
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Xác nhận gỡ phân công */}
      {removeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={submittingRemove ? undefined : () => setRemoveTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/35 bg-slate-900 p-6 shadow-2xl shadow-black/70">
            <div className="flex items-start gap-3.5 mb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
                <UserMinus className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-medium text-white">
                  Gỡ phân công nhân sự?
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Gỡ <strong className="text-white">{removeTarget.staff.name}</strong> khỏi sự kiện{" "}
                  <strong className="text-white">{removeTarget.event.title}</strong>. Nhân sự này sẽ không còn quyền quét QR của sự kiện này.
                </p>
              </div>
            </div>

            <form onSubmit={handleRemoveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Lý do / ghi chú (tùy chọn)
                </label>
                <Input
                  value={removeReason}
                  onChange={(e) => setRemoveReason(e.target.value)}
                  placeholder="Ví dụ: Điều chuyển sang sự kiện khác..."
                  className="h-9 rounded-xl text-sm"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendRemoveEmail}
                  onChange={(e) => setSendRemoveEmail(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF6A] cursor-pointer"
                />
                Gửi email thông báo cập nhật lịch cho nhân sự
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submittingRemove}
                  onClick={() => setRemoveTarget(null)}
                  className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={submittingRemove}
                  className="bg-rose-600 text-white hover:bg-rose-500 font-semibold cursor-pointer"
                >
                  {submittingRemove && (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  )}
                  Xác nhận gỡ
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Thông tin tài khoản STAFF mới tạo (chỉ hiển thị 1 lần) */}
      {newCredential && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setNewCredential(null)}
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#D4AF6A]/45 bg-slate-900 p-6 shadow-2xl shadow-black/70 space-y-4">
            <div>
              <h3 className="font-serif text-lg font-medium text-white">
                Tài khoản STAFF mới đã được tạo
              </h3>
              <p className="text-xs text-amber-300 mt-1 leading-relaxed">
                Lưu ý bảo mật: Mật khẩu tạm chỉ hiển thị một lần tại đây (do chưa gửi qua SMTP thực tế). Hãy sao chép và gửi cho nhân sự.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 text-xs space-y-1.5 font-mono text-slate-200">
              <p>
                <span className="text-slate-400">Nhân sự:</span>{" "}
                <strong className="text-white">{newCredential.name}</strong>
              </p>
              <p>
                <span className="text-slate-400">Email:</span>{" "}
                <strong className="text-white">{newCredential.email}</strong>
              </p>
              <p>
                <span className="text-slate-400">Mật khẩu tạm:</span>{" "}
                <strong className="text-[#F3DFB6]">{newCredential.tempPassword}</strong>
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const text = `Tài khoản Nhân sự Check-in (Enterprise Events)\nEmail: ${newCredential.email}\nMật khẩu tạm: ${newCredential.tempPassword}`;
                  navigator.clipboard?.writeText(text);
                  setCopiedCredential(true);
                }}
                className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                {copiedCredential ? "Đã sao chép!" : "Sao chép thông tin"}
              </Button>
              <Button
                type="button"
                onClick={() => setNewCredential(null)}
                className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold cursor-pointer"
              >
                Đã lưu &amp; Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
