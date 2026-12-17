"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Plus,
  Trash2,
  Sparkles,
  Calendar,
  MapPin,
  Ticket,
  Users,
  Eye,
  Loader2,
  Save,
  Send,
  X,
} from "lucide-react";
import { createEventSchema } from "@/lib/validators";
import { CoverImageUploader } from "@/components/cover-image-uploader";
import { MarkdownEditor } from "@/components/markdown-editor";
import { AgendaEditor, type AgendaItemDraft } from "@/components/agenda-editor";
import { useToast } from "@/components/ui/toast";

export interface WizardVenue {
  id: string;
  name: string;
  address: string;
  capacity: number;
}

export interface WizardSpeaker {
  id: string;
  name: string;
  title: string;
  company: string;
  avatarUrl?: string | null;
}

export interface WizardTicketDraft {
  id?: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  benefitsText: string;
  quota: number;
  saleStartAt: string;
  saleEndAt: string;
}

export interface WizardInitialEvent {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImageUrl?: string | null;
  agenda?: unknown;
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  venueId: string;
  capacity: number;
  status: string;
  speakers?: WizardSpeaker[];
  ticketTypes: Array<{
    id: string;
    name: string;
    description?: string | null;
    price: string | number;
    currency: string;
    benefits: string[];
    quota: number;
    saleStartAt?: string | null;
    saleEndAt?: string | null;
  }>;
}

const STEPS = [
  { id: 1, title: "Thông tin chung", icon: Sparkles },
  { id: 2, title: "Thời gian & Địa điểm", icon: MapPin },
  { id: 3, title: "Loại vé & Giá", icon: Ticket },
  { id: 4, title: "Diễn giả & Agenda", icon: Users },
  { id: 5, title: "Xem trước & Xuất bản", icon: Eye },
];

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function defaultFutureDate(daysAhead: number, hour = 9): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return toDatetimeLocal(d.toISOString());
}

export function EventWizard({
  venues,
  speakers: initialSpeakers,
  initialEvent,
  onClose,
  onSaved,
}: {
  venues: WizardVenue[];
  speakers: WizardSpeaker[];
  initialEvent?: WizardInitialEvent | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const isEditing = Boolean(initialEvent);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 1
  const [title, setTitle] = useState(initialEvent?.title ?? "");
  const [slug, setSlug] = useState(initialEvent?.slug ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(
    initialEvent?.coverImageUrl ?? ""
  );
  const [description, setDescription] = useState(
    initialEvent?.description ?? ""
  );

  // Step 2
  const [venueId, setVenueId] = useState(
    initialEvent?.venueId ?? venues[0]?.id ?? ""
  );
  const [capacity, setCapacity] = useState(
    String(initialEvent?.capacity ?? 150)
  );
  const [startAt, setStartAt] = useState(
    initialEvent ? toDatetimeLocal(initialEvent.startAt) : defaultFutureDate(14, 8)
  );
  const [endAt, setEndAt] = useState(
    initialEvent ? toDatetimeLocal(initialEvent.endAt) : defaultFutureDate(14, 17)
  );
  const [registrationDeadline, setRegistrationDeadline] = useState(
    initialEvent
      ? toDatetimeLocal(initialEvent.registrationDeadline)
      : defaultFutureDate(12, 23)
  );

  // Step 3
  const [tickets, setTickets] = useState<WizardTicketDraft[]>(() => {
    if (initialEvent?.ticketTypes?.length) {
      return initialEvent.ticketTypes.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description ?? "",
        price: Number(t.price ?? 0),
        currency: t.currency || "VND",
        benefitsText: (t.benefits ?? []).join("\n"),
        quota: t.quota,
        saleStartAt: toDatetimeLocal(t.saleStartAt),
        saleEndAt: toDatetimeLocal(t.saleEndAt),
      }));
    }
    return [
      {
        name: "Vé Tiêu chuẩn",
        description: "Tham dự toàn bộ phiên hội nghị và nhận tài liệu điện tử",
        price: 0,
        currency: "VND",
        benefitsText: "Tham dự toàn bộ phiên chính\nTài liệu hội nghị & Teabreak",
        quota: 100,
        saleStartAt: "",
        saleEndAt: "",
      },
      {
        name: "Vé VIP",
        description: "Khu vực ghế VIP hàng đầu và tiệc trưa kết nối lãnh đạo",
        price: 1500000,
        currency: "VND",
        benefitsText:
          "Ghế ngồi VIP khu vực trung tâm\nTiệc trưa Networking cùng diễn giả\nBộ quà tặng doanh nghiệp",
        quota: 50,
        saleStartAt: "",
        saleEndAt: "",
      },
    ];
  });

  // Step 4
  const [speakers, setSpeakers] = useState<WizardSpeaker[]>(initialSpeakers);
  const [selectedSpeakerIds, setSelectedSpeakerIds] = useState<string[]>(
    initialEvent?.speakers?.map((s) => s.id) ?? []
  );
  const [showNewSpeaker, setShowNewSpeaker] = useState(false);
  const [newSpeakerName, setNewSpeakerName] = useState("");
  const [newSpeakerTitle, setNewSpeakerTitle] = useState("");
  const [newSpeakerCompany, setNewSpeakerCompany] = useState("");
  const [creatingSpeaker, setCreatingSpeaker] = useState(false);

  const [agenda, setAgenda] = useState<AgendaItemDraft[]>(() => {
    if (Array.isArray(initialEvent?.agenda)) {
      return (initialEvent.agenda as Array<Record<string, string>>).map(
        (a, idx) => ({
          id: a.id || `ag-${idx}`,
          time: a.time || "",
          title: a.title || "",
          speaker: a.speaker || "",
          description: a.description || "",
        })
      );
    }
    return [
      {
        id: "ag-1",
        time: "08:30 - 09:00",
        title: "Đón tiếp khách mời & Check-in QR",
        speaker: "Ban Tổ chức",
        description: "Quét mã QR nhận thẻ tham dự và teabreak chào mừng",
      },
      {
        id: "ag-2",
        time: "09:00 - 10:30",
        title: "Phiên khai mạc & Keynote chính",
        speaker: "",
        description: "Chia sẻ chiến lược và xu hướng trọng tâm năm 2026",
      },
    ];
  });

  const selectedVenue = useMemo(
    () => venues.find((v) => v.id === venueId),
    [venues, venueId]
  );

  const numericCapacity = Number(capacity) || 0;
  const totalQuota = useMemo(
    () => tickets.reduce((sum, t) => sum + (Number(t.quota) || 0), 0),
    [tickets]
  );
  const quotaExceedsCapacity = totalQuota > numericCapacity && numericCapacity > 0;
  const capacityExceedsVenue =
    selectedVenue && numericCapacity > selectedVenue.capacity;
  const quotaExceedsVenue =
    selectedVenue && totalQuota > selectedVenue.capacity;

  function validateStep(currentStep: number): boolean {
    setStepError(null);
    if (currentStep === 1) {
      if (title.trim().length < 3) {
        setStepError("Tiêu đề sự kiện phải có tối thiểu 3 ký tự.");
        return false;
      }
      if (description.trim().length < 10) {
        setStepError("Mô tả sự kiện phải có tối thiểu 10 ký tự.");
        return false;
      }
    }
    if (currentStep === 2) {
      if (!venueId) {
        setStepError("Vui lòng chọn địa điểm tổ chức.");
        return false;
      }
      if (!startAt || !endAt || !registrationDeadline) {
        setStepError("Vui lòng nhập đầy đủ thời gian bắt đầu, kết thúc và hạn đăng ký.");
        return false;
      }
      if (new Date(endAt) <= new Date(startAt)) {
        setStepError("Thời gian kết thúc phải sau thời gian bắt đầu.");
        return false;
      }
      if (numericCapacity <= 0) {
        setStepError("Sức chứa sự kiện phải lớn hơn 0.");
        return false;
      }
    }
    if (currentStep === 3) {
      if (tickets.length === 0) {
        setStepError("Cần ít nhất 1 loại vé.");
        return false;
      }
      for (const t of tickets) {
        if (!t.name.trim()) {
          setStepError("Tên loại vé không được để trống.");
          return false;
        }
        if ((Number(t.quota) || 0) <= 0) {
          setStepError(`Số lượng vé của "${t.name}" phải lớn hơn 0.`);
          return false;
        }
        if ((Number(t.price) || 0) < 0) {
          setStepError(`Giá vé của "${t.name}" không được âm.`);
          return false;
        }
      }
    }
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(5, s + 1));
  }

  async function handleCreateSpeaker() {
    if (!newSpeakerName.trim() || !newSpeakerTitle.trim() || !newSpeakerCompany.trim()) {
      toast({
        type: "warning",
        title: "Thiếu thông tin diễn giả",
        description: "Vui lòng nhập đủ họ tên, chức danh và công ty.",
      });
      return;
    }
    setCreatingSpeaker(true);
    try {
      const res = await fetch("/api/speakers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSpeakerName.trim(),
          title: newSpeakerTitle.trim(),
          company: newSpeakerCompany.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: "Lỗi tạo diễn giả", description: data.error });
        return;
      }
      setSpeakers((prev) => [...prev, data]);
      setSelectedSpeakerIds((prev) => [...prev, data.id]);
      setNewSpeakerName("");
      setNewSpeakerTitle("");
      setNewSpeakerCompany("");
      setShowNewSpeaker(false);
      toast({ type: "success", title: "Đã thêm diễn giả mới", description: data.name });
    } finally {
      setCreatingSpeaker(false);
    }
  }

  async function handleSubmit(targetStatus: "DRAFT" | "PUBLISHED") {
    setStepError(null);
    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      description: description.trim(),
      coverImageUrl: coverImageUrl.trim() || null,
      agenda: agenda
        .filter((a) => a.time.trim() && a.title.trim())
        .map((a) => ({
          id: a.id,
          time: a.time.trim(),
          title: a.title.trim(),
          speaker: a.speaker.trim(),
          description: a.description.trim(),
        })),
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      registrationDeadline: new Date(registrationDeadline).toISOString(),
      venueId,
      capacity: numericCapacity,
      status: targetStatus,
      speakerIds: selectedSpeakerIds,
      ticketTypes: tickets.map((t) => ({
        id: t.id,
        name: t.name.trim(),
        description: t.description.trim() || null,
        price: Number(t.price) || 0,
        currency: t.currency || "VND",
        benefits: t.benefitsText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        quota: Number(t.quota) || 1,
        saleStartAt: t.saleStartAt ? new Date(t.saleStartAt).toISOString() : null,
        saleEndAt: t.saleEndAt ? new Date(t.saleEndAt).toISOString() : null,
      })),
    };

    // Validate Zod phía client trước khi gửi server
    const parsed = createEventSchema.safeParse(payload);
    if (!parsed.success) {
      setStepError(parsed.error.issues[0]?.message || "Dữ liệu sự kiện chưa hợp lệ.");
      return;
    }

    setSubmitting(true);
    try {
      const url = isEditing ? `/api/events/${initialEvent!.id}` : "/api/events";
      const method = isEditing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setStepError(data.error || "Không thể lưu sự kiện.");
        toast({ type: "error", title: "Lưu sự kiện thất bại", description: data.error });
        return;
      }

      toast({
        type: "success",
        title: isEditing
          ? "Đã cập nhật sự kiện"
          : targetStatus === "PUBLISHED"
          ? "Đã xuất bản sự kiện thành công"
          : "Đã lưu bản nháp sự kiện",
        description: data.title,
      });
      onSaved();
    } catch {
      setStepError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#D4AF6A]/35 bg-slate-900/95 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF6A]">
            {isEditing ? "Chỉnh sửa sự kiện" : "Trình khởi tạo sự kiện"}
          </p>
          <h2 className="font-serif text-xl font-normal text-white mt-0.5">
            {STEPS[step - 1].title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-700 bg-slate-800/80 p-2 text-slate-300 hover:text-white cursor-pointer"
          aria-label="Đóng wizard"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step || validateStep(step)) setStep(s.id);
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                active
                  ? "border-[#D4AF6A] bg-[#E8D2A6]/15 text-[#F3DFB6]"
                  : done
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  active
                    ? "bg-[#D4AF6A] text-slate-950"
                    : done
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : s.id}
              </span>
              <span className="hidden lg:flex items-center gap-1.5 text-xs font-medium truncate">
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.title}</span>
              </span>
            </button>
          );
        })}
      </div>

      {stepError && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{stepError}</span>
        </div>
      )}

      {/* Step 1: Thông tin chung */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Tiêu đề sự kiện *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Diễn đàn Chuyển đổi số Doanh nghiệp 2026"
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Đường dẫn (Slug - tùy chọn)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="Tự động tạo từ tiêu đề nếu để trống"
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2 items-start">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Ảnh bìa sự kiện (Tỷ lệ 16:9)
              </label>
              <CoverImageUploader
                value={coverImageUrl}
                onChange={setCoverImageUrl}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Mô tả chi tiết (Hỗ trợ Markdown) *
              </label>
              <MarkdownEditor value={description} onChange={setDescription} />
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Thời gian & Địa điểm */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Thời gian bắt đầu *
              </label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Thời gian kết thúc *
              </label>
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Hạn chót đăng ký *
              </label>
              <input
                type="datetime-local"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Địa điểm tổ chức *
              </label>
              <select
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (Sức chứa tối đa: {v.capacity} người)
                  </option>
                ))}
              </select>
              {selectedVenue && (
                <p className="mt-1.5 text-xs text-slate-400">
                  Địa chỉ: {selectedVenue.address}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Sức chứa sự kiện (số khách tối đa) *
              </label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 text-sm text-white focus:border-[#D4AF6A] focus:outline-none"
              />
            </div>
          </div>

          {capacityExceedsVenue && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <span>
                Cảnh báo: Sức chứa sự kiện ({numericCapacity}) đang vượt quá sức chứa
                của địa điểm {selectedVenue?.name} ({selectedVenue?.capacity} người).
              </span>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Loại vé & Giá */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              Tổng quota vé:{" "}
              <strong
                className={
                  quotaExceedsCapacity || quotaExceedsVenue
                    ? "text-amber-400"
                    : "text-emerald-400"
                }
              >
                {totalQuota}
              </strong>{" "}
              / Sức chứa sự kiện: <strong>{numericCapacity}</strong>
              {selectedVenue ? (
                <> / Sức chứa địa điểm: <strong>{selectedVenue.capacity}</strong></>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() =>
                setTickets((prev) => [
                  ...prev,
                  {
                    name: `Hạng vé ${prev.length + 1}`,
                    description: "",
                    price: 0,
                    currency: "VND",
                    benefitsText: "",
                    quota: 50,
                    saleStartAt: "",
                    saleEndAt: "",
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF6A]/45 bg-[#E8D2A6]/15 px-3 py-1.5 text-xs font-medium text-[#F3DFB6] hover:bg-[#E8D2A6]/25 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm loại vé
            </button>
          </div>

          {(quotaExceedsCapacity || quotaExceedsVenue) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <div>
                {quotaExceedsCapacity && (
                  <p>
                    Cảnh báo: Tổng quota các loại vé ({totalQuota}) đang lớn hơn sức
                    chứa sự kiện ({numericCapacity}).
                  </p>
                )}
                {quotaExceedsVenue && (
                  <p>
                    Cảnh báo: Tổng quota các loại vé ({totalQuota}) đang vượt quá sức
                    chứa địa điểm ({selectedVenue?.capacity}).
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {tickets.map((t, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F3DFB6]">
                    Loại vé #{idx + 1}
                  </span>
                  {tickets.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setTickets((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Tên loại vé *
                    </label>
                    <input
                      type="text"
                      value={t.name}
                      onChange={(e) => {
                        const next = [...tickets];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setTickets(next);
                      }}
                      className="h-9 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Giá vé ({t.currency})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={t.price}
                      onChange={(e) => {
                        const next = [...tickets];
                        next[idx] = { ...next[idx], price: Number(e.target.value) };
                        setTickets(next);
                      }}
                      className="h-9 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Quota (số vé) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={t.quota}
                      onChange={(e) => {
                        const next = [...tickets];
                        next[idx] = { ...next[idx], quota: Number(e.target.value) };
                        setTickets(next);
                      }}
                      className="h-9 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Mô tả ngắn
                    </label>
                    <input
                      type="text"
                      value={t.description}
                      onChange={(e) => {
                        const next = [...tickets];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setTickets(next);
                      }}
                      placeholder="VD: Dành cho khách mời doanh nghiệp"
                      className="h-9 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Mở bán từ
                      </label>
                      <input
                        type="datetime-local"
                        value={t.saleStartAt}
                        onChange={(e) => {
                          const next = [...tickets];
                          next[idx] = { ...next[idx], saleStartAt: e.target.value };
                          setTickets(next);
                        }}
                        className="h-9 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 text-[11px] text-white focus:border-[#D4AF6A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Đóng bán lúc
                      </label>
                      <input
                        type="datetime-local"
                        value={t.saleEndAt}
                        onChange={(e) => {
                          const next = [...tickets];
                          next[idx] = { ...next[idx], saleEndAt: e.target.value };
                          setTickets(next);
                        }}
                        className="h-9 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 text-[11px] text-white focus:border-[#D4AF6A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Quyền lợi đi kèm (mỗi dòng 1 quyền lợi)
                  </label>
                  <textarea
                    rows={2}
                    value={t.benefitsText}
                    onChange={(e) => {
                      const next = [...tickets];
                      next[idx] = { ...next[idx], benefitsText: e.target.value };
                      setTickets(next);
                    }}
                    placeholder="Tham dự toàn bộ hội nghị&#10;Nhận bộ tài liệu chuyên sâu"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-xs text-white focus:border-[#D4AF6A] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 4: Diễn giả & Agenda */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Diễn giả tham gia ({selectedSpeakerIds.length} đã chọn)
              </label>
              <button
                type="button"
                onClick={() => setShowNewSpeaker((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:border-[#D4AF6A]/50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm diễn giả mới
              </button>
            </div>

            {showNewSpeaker && (
              <div className="grid gap-2.5 sm:grid-cols-4 rounded-2xl border border-[#D4AF6A]/35 bg-slate-950/80 p-3.5">
                <input
                  type="text"
                  placeholder="Họ tên diễn giả *"
                  value={newSpeakerName}
                  onChange={(e) => setNewSpeakerName(e.target.value)}
                  className="h-9 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Chức danh (VD: CTO) *"
                  value={newSpeakerTitle}
                  onChange={(e) => setNewSpeakerTitle(e.target.value)}
                  className="h-9 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Công ty / Tổ chức *"
                  value={newSpeakerCompany}
                  onChange={(e) => setNewSpeakerCompany(e.target.value)}
                  className="h-9 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleCreateSpeaker}
                  disabled={creatingSpeaker}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#D4AF6A] text-xs font-semibold text-slate-950 hover:brightness-105 cursor-pointer disabled:opacity-50"
                >
                  {creatingSpeaker && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu diễn giả
                </button>
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 max-h-56 overflow-y-auto pr-1">
              {speakers.map((sp) => {
                const checked = selectedSpeakerIds.includes(sp.id);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() =>
                      setSelectedSpeakerIds((prev) =>
                        checked ? prev.filter((id) => id !== sp.id) : [...prev, sp.id]
                      )
                    }
                    className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      checked
                        ? "border-[#D4AF6A] bg-[#E8D2A6]/15"
                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-[#F3DFB6] overflow-hidden">
                      {sp.avatarUrl ? (
                        <img
                          src={sp.avatarUrl}
                          alt={sp.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        sp.name.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {sp.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {sp.title} · {sp.company}
                      </p>
                    </div>
                    {checked && <Check className="h-4 w-4 text-[#D4AF6A] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Lịch trình sự kiện (Agenda Timeline)
            </label>
            <AgendaEditor items={agenda} onChange={setAgenda} />
          </div>
        </div>
      )}

      {/* Step 5: Xem trước & Xuất bản */}
      {step === 5 && (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/80">
            {coverImageUrl ? (
              <div className="aspect-video w-full max-h-64 overflow-hidden bg-slate-900">
                <img
                  src={coverImageUrl}
                  alt={title}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="h-32 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center text-xs text-slate-400">
                Chưa có ảnh bìa
              </div>
            )}

            <div className="p-5 space-y-4">
              <div>
                <h3 className="font-serif text-2xl text-white">{title}</h3>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#D4AF6A]" />
                    {startAt ? new Date(startAt).toLocaleString("vi-VN") : "—"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#D4AF6A]" />
                    {selectedVenue?.name || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#D4AF6A]" />
                    Sức chứa: {numericCapacity} khách
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-300 whitespace-pre-line line-clamp-4">
                {description}
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {tickets.map((t, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{t.name}</p>
                      <p className="text-[11px] text-slate-400">Quota: {t.quota} vé</p>
                    </div>
                    <span className="text-xs font-bold text-[#F3DFB6]">
                      {Number(t.price) === 0
                        ? "Miễn phí"
                        : `${Number(t.price).toLocaleString("vi-VN")} ${t.currency}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={() => (step === 1 ? onClose() : setStep((s) => s - 1))}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 cursor-pointer disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" />
          {step === 1 ? "Hủy bỏ" : "Quay lại"}
        </button>

        <div className="flex items-center gap-2.5">
          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-5 py-2 text-sm font-semibold text-slate-950 hover:brightness-105 cursor-pointer"
            >
              Tiếp theo
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit("DRAFT")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Lưu nháp
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit("PUBLISHED")}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-5 py-2 text-sm font-semibold text-slate-950 hover:brightness-105 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {isEditing ? "Cập nhật & Xuất bản" : "Xuất bản sự kiện"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
