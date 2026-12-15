"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  CalendarDays,
  Users,
  CheckCircle2,
  Clock,
  TrendingUp,
  TrendingDown,
  Filter,
  FileBarChart2,
  Loader2,
  ChevronDown,
  Check,
  Printer,
  Maximize2,
  Minimize2,
  Sparkles,
  Activity,
  Trophy,
  Building2,
  AlertTriangle,
  BarChart3,
  Radio,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminTheme } from "@/components/admin-theme-shell";

export interface ExecutiveDashboardData {
  kpis: {
    totalEvents: number;
    eventsDeltaPct: number;
    totalRegistrations: number;
    registrationsDeltaPct: number;
    totalConfirmed: number;
    totalWaitlist: number;
    totalCheckedIn: number;
    attendanceRate: number;
    attendanceDeltaPct?: number;
    estimatedRevenue: number;
    revenueDeltaPct?: number;
    sparklineRegistrations: number[];
  };
  registrationsByDay: Array<{ date: string; count: number }>;
  funnel: Array<{ stage: string; count: number }>;
  ticketBreakdown: Array<{ name: string; count: number; revenue: number }>;
  topCompanies: Array<{ company: string; count: number }>;
  checkInsByHour: Array<{ hour: string; count: number }>;
  chartData: Array<{
    id: string;
    title: string;
    capacity: number;
    confirmed: number;
    waitlist: number;
    checkedIn: number;
  }>;
  recentActivities?: Array<{
    id: string;
    fullName: string;
    company: string;
    eventId: string;
    eventTitle: string;
    ticketName: string;
    type: "CHECKIN" | "REGISTER" | "WAITLIST" | "CANCELLED";
    timestamp: string;
  }>;
  filterOptions: {
    events: Array<{ id: string; title: string }>;
    organizers: Array<{ id: string; name: string }>;
  };
}

const PIE_COLORS = ["#D4AF6A", "#38BDF8", "#10B981", "#A78BFA", "#FB7185"];

const TOOLTIP_CONTENT_STYLE = {
  backgroundColor: "#0f172a",
  border: "1px solid #334155",
  borderRadius: 12,
  color: "#f8fafc",
  boxShadow: "0 10px 25px rgba(0, 0, 0, 0.45)",
};

const TOOLTIP_LABEL_STYLE = {
  color: "#ffffff",
  fontWeight: 600,
  marginBottom: 4,
};

const TOOLTIP_ITEM_STYLE = {
  color: "#F3DFB6",
  fontWeight: 600,
};

function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = value;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }
    const duration = 550;
    const startTime = performance.now();
    let rafId = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <>
      {display.toLocaleString("vi-VN")}
      {suffix}
    </>
  );
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  if (mins < 1) return "Vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}

interface FilterOption {
  value: string;
  label: string;
}

function HoverFilterSelect({
  value,
  options,
  onChange,
  maxWidthClass = "min-w-[140px]",
  align = "left",
  toneClass = "",
}: {
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  maxWidthClass?: string;
  align?: "left" | "right";
  toneClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedLabel =
    options.find((opt) => opt.value === value)?.label ?? options[0]?.label ?? "";

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpen(false), 120);
  };

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearCloseTimer();
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-9 items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold text-white transition-all cursor-pointer ${maxWidthClass} ${toneClass} ${
          open
            ? "border-[#D4AF6A]/70 bg-slate-900 shadow-[0_0_0_1px_rgba(212,175,106,0.25)]"
            : "border-slate-700 bg-slate-950 hover:border-[#D4AF6A]/50"
        }`}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-300 transition-transform duration-150 ${
            open ? "rotate-180 text-[#F3DFB6]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 pt-1.5 min-w-full w-max max-w-[min(380px,calc(100vw-3rem))] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div
            role="listbox"
            className="max-h-72 overflow-y-auto rounded-xl border border-slate-700/90 bg-slate-950/98 p-1.5 shadow-2xl backdrop-blur-md"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#D4AF6A]/18 font-semibold text-[#F3DFB6]"
                      : "text-slate-200 hover:bg-slate-800/90 hover:text-white"
                  }`}
                >
                  <span className="whitespace-normal leading-snug">{opt.label}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#D4AF6A]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function ExecutiveDashboard({
  initialData,
  isAdmin,
  isStaff = false,
  hideFilters = false,
}: {
  initialData: ExecutiveDashboardData;
  isAdmin?: boolean;
  isStaff?: boolean;
  hideFilters?: boolean;
}) {
  const { theme } = useAdminTheme();
  const isLight = theme === "light";
  const [data, setData] = useState<ExecutiveDashboardData>(initialData);
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "all">("all");
  const [eventId, setEventId] = useState("");
  const [organizerId, setOrganizerId] = useState("");
  const [loading, setLoading] = useState(false);
  const [trendChartType, setTrendChartType] = useState<"area" | "bar">("area");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [presentationMode, setPresentationMode] = useState(false);
  const [liveClock, setLiveClock] = useState("");

  useEffect(() => {
    const updateClock = () =>
      setLiveClock(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("presentation-mode", presentationMode);
    return () => {
      document.body.classList.remove("presentation-mode");
    };
  }, [presentationMode]);

  useEffect(() => {
    if (!autoRefresh || hideFilters) return;
    const id = setInterval(async () => {
      try {
        const params = new URLSearchParams({ range });
        if (eventId) params.set("eventId", eventId);
        if (organizerId) params.set("organizerId", organizerId);
        const res = await fetch(`/api/reports/summary?${params.toString()}`);
        if (res.ok) setData(await res.json());
      } catch {
        // Bỏ qua lỗi mạng tạm thời khi tự động làm mới
      }
    }, 15_000);
    return () => clearInterval(id);
  }, [autoRefresh, hideFilters, range, eventId, organizerId]);

  function togglePresentation() {
    setPresentationMode((prev) => {
      const next = !prev;
      if (next && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }

  const pieColors = isLight
    ? ["#2563EB", "#B45309", "#059669", "#7C3AED", "#E11D48"]
    : PIE_COLORS;
  const gridStroke = isLight ? "#e2e8f0" : "#1e293b";
  const axisStroke = isLight ? "#64748b" : "#94a3b8";
  const cursorFill = isLight
    ? "rgba(37, 99, 235, 0.06)"
    : "rgba(255, 255, 255, 0.06)";
  const tooltipContentStyle = isLight
    ? {
        backgroundColor: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: 12,
        color: "#0f172a",
        boxShadow: "0 10px 25px rgba(15, 23, 42, 0.12)",
      }
    : TOOLTIP_CONTENT_STYLE;
  const tooltipLabelStyle = isLight
    ? { color: "#0f172a", fontWeight: 600, marginBottom: 4 }
    : TOOLTIP_LABEL_STYLE;
  const tooltipItemStyle = isLight
    ? { color: "#1d4ed8", fontWeight: 600 }
    : TOOLTIP_ITEM_STYLE;

  async function applyFilters(next: {
    range?: "7d" | "30d" | "90d" | "all";
    eventId?: string;
    organizerId?: string;
  }) {
    const r = next.range ?? range;
    const ev = next.eventId !== undefined ? next.eventId : eventId;
    const org = next.organizerId !== undefined ? next.organizerId : organizerId;

    setRange(r);
    setEventId(ev);
    setOrganizerId(org);
    setLoading(true);

    try {
      const params = new URLSearchParams({ range: r });
      if (ev) params.set("eventId", ev);
      if (org) params.set("organizerId", org);
      const res = await fetch(`/api/reports/summary?${params.toString()}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }

  const sparkData = data.kpis.sparklineRegistrations.map((v, i) => ({ i, v }));

  const singleEvent = hideFilters ? data.chartData[0] : undefined;
  const fillPct =
    singleEvent && singleEvent.capacity > 0
      ? Math.min(100, Math.round((singleEvent.confirmed / singleEvent.capacity) * 100))
      : 0;

  const kpiCards = [
    singleEvent
      ? {
          id: "cap",
          label: "Sức chứa & Lấp đầy",
          value: `${singleEvent.confirmed} / ${singleEvent.capacity}`,
          numericValue: null as number | null,
          suffix: "",
          sub: `${fillPct}% sức chứa đã xác nhận`,
          delta: fillPct,
          icon: CalendarDays,
          accent: isLight
            ? "text-blue-700 bg-blue-50 border-blue-200"
            : "text-[#F3DFB6] bg-[#E8D2A6]/15 border-[#D4AF6A]/40",
          stroke: isLight ? "#2563EB" : "#D4AF6A",
        }
      : {
          id: "events",
          label: "Tổng số Sự kiện",
          value: String(data.kpis.totalEvents),
          numericValue: data.kpis.totalEvents,
          suffix: "",
          sub: "Sự kiện đang theo dõi",
          delta: data.kpis.eventsDeltaPct,
          icon: CalendarDays,
          accent: isLight
            ? "text-blue-700 bg-blue-50 border-blue-200"
            : "text-[#F3DFB6] bg-[#E8D2A6]/15 border-[#D4AF6A]/40",
          stroke: isLight ? "#2563EB" : "#D4AF6A",
        },
    {
      id: "regs",
      label: "Lượt Đăng ký",
      value: String(data.kpis.totalRegistrations),
      numericValue: data.kpis.totalRegistrations,
      suffix: "",
      sub: `${data.kpis.totalConfirmed} đã xác nhận`,
      delta: data.kpis.registrationsDeltaPct,
      icon: Users,
      accent: isLight
        ? "text-sky-700 bg-sky-50 border-sky-200"
        : "text-sky-300 bg-sky-500/15 border-sky-400/40",
      stroke: isLight ? "#0284C7" : "#38BDF8",
    },
    {
      id: "att",
      label: "Tỷ lệ Tham dự",
      value: `${data.kpis.attendanceRate}%`,
      numericValue: data.kpis.attendanceRate,
      suffix: "%",
      sub: `${data.kpis.totalCheckedIn} lượt đã check-in`,
      delta: data.kpis.attendanceDeltaPct ?? 0,
      icon: CheckCircle2,
      accent: isLight
        ? "text-emerald-700 bg-emerald-50 border-emerald-200"
        : "text-emerald-300 bg-emerald-500/15 border-emerald-400/40",
      stroke: isLight ? "#059669" : "#10B981",
    },
    {
      id: "wl",
      label: "Danh sách chờ (Waitlist)",
      value: String(data.kpis.totalWaitlist),
      numericValue: data.kpis.totalWaitlist,
      suffix: "",
      sub: "Tự động đôn khi có hủy",
      delta: data.kpis.totalWaitlist > 0 ? data.kpis.totalWaitlist : 0,
      icon: Clock,
      accent: isLight
        ? "text-amber-700 bg-amber-50 border-amber-200"
        : "text-amber-300 bg-amber-500/15 border-amber-400/40",
      stroke: isLight ? "#D97706" : "#F59E0B",
    },
  ];

  // Smart Insights: 1) Sự kiện sắp đầy chỗ (>=85%), 2) Tỷ lệ No-show & Overbooking, 3) Khung giờ check-in cao điểm
  const nearFullEvent = data.chartData.find(
    (e) => e.capacity > 0 && e.confirmed / e.capacity >= 0.85
  );
  const peakHour = data.checkInsByHour.reduce<{ hour: string; count: number } | null>(
    (best, cur) => (!best || cur.count > best.count ? cur : best),
    null
  );
  const topEvents = [...data.chartData]
    .sort((a, b) => b.confirmed - a.confirmed)
    .slice(0, 5);
  const noShowPct = Math.max(0, 100 - data.kpis.attendanceRate);
  const overbookPct = Math.min(20, Math.max(5, Math.round(noShowPct * 0.6)));

  return (
    <div className="space-y-6">
      {/* Thanh tiêu đề khi bật Chế độ Trình chiếu Toàn màn hình */}
      {presentationMode && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-slate-900/90 px-5 py-3 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              LIVE EXECUTIVE VIEW
            </span>
            <h2 className="text-sm sm:text-base font-bold text-white">
              Enterprise Events — Trung tâm Điều hành Sự kiện
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-slate-300">
              {liveClock}
            </span>
            <button
              type="button"
              onClick={togglePresentation}
              className="dash-action-btn inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-white cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Thoát trình chiếu</span>
            </button>
          </div>
        </div>
      )}

      {/* Executive Filter Bar */}
      {!hideFilters && (
        <div className="no-print presentation-hide relative z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF6A]">
            <Filter className="h-4 w-4" />
            <span>Bộ lọc phân tích</span>
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <HoverFilterSelect
              value={range}
              onChange={(val) =>
                applyFilters({
                  range: val as "7d" | "30d" | "90d" | "all",
                })
              }
              options={[
                { value: "all", label: "Toàn thời gian" },
                { value: "7d", label: "7 ngày qua" },
                { value: "30d", label: "30 ngày qua" },
                { value: "90d", label: "90 ngày qua" },
              ]}
              maxWidthClass="min-w-[140px]"
              toneClass="dash-filter-blue"
            />

            <HoverFilterSelect
              value={eventId}
              onChange={(val) => applyFilters({ eventId: val })}
              options={[
                { value: "", label: "Tất cả sự kiện" },
                ...data.filterOptions.events.map((ev) => ({
                  value: ev.id,
                  label: ev.title,
                })),
              ]}
              maxWidthClass="min-w-[170px] max-w-[240px]"
              align="right"
              toneClass="dash-filter-indigo"
            />

            {isAdmin && data.filterOptions.organizers.length > 0 && (
              <HoverFilterSelect
                value={organizerId}
                onChange={(val) =>
                  applyFilters({ organizerId: val, eventId: "" })
                }
                options={[
                  { value: "", label: "Tất cả Organizer" },
                  ...data.filterOptions.organizers.map((o) => ({
                    value: o.id,
                    label: o.name,
                  })),
                ]}
                maxWidthClass="min-w-[155px] max-w-[200px]"
                align="right"
                toneClass="dash-filter-amber"
              />
            )}

            {!isStaff && (
              <>
                <button
                  type="button"
                  onClick={togglePresentation}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 text-xs font-semibold text-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
                  title="Chế độ Trình chiếu toàn màn hình (TV / Hội trường)"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Trình chiếu</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 text-xs font-semibold text-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
                  title="In / Xuất PDF Dashboard hiện tại"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Xuất PDF</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 4 Luxury KPI Cards with Delta % & Sparkline */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          const positive = kpi.delta >= 0;
          return (
            <Card
              key={kpi.label}
              style={{ ["--kpi-accent" as string]: kpi.stroke }}
              className="dash-kpi-card group cursor-pointer rounded-3xl border-slate-800 bg-slate-900/80 backdrop-blur-md shadow-xl"
            >
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div
                    className={`dash-kpi-icon flex h-11 w-11 items-center justify-center rounded-2xl border ${kpi.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      positive
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {positive ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {positive ? "+" : ""}
                    {kpi.delta}%
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">{kpi.label}</p>
                    <p className="font-serif text-2xl sm:text-3xl font-normal text-white mt-0.5">
                      {kpi.numericValue !== null ? (
                        <AnimatedNumber value={kpi.numericValue} suffix={kpi.suffix} />
                      ) : (
                        kpi.value
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      {kpi.sub}
                    </p>
                  </div>
                  <div className="h-12 w-24 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparkData} margin={{ top: 4, right: 2, bottom: 2, left: 2 }}>
                        <defs>
                          <linearGradient id={`spark-${kpi.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={kpi.stroke} stopOpacity={0.35} />
                            <stop offset="95%" stopColor={kpi.stroke} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area
                          type="natural"
                          dataKey="v"
                          stroke={kpi.stroke}
                          fill={`url(#spark-${kpi.id})`}
                          strokeWidth={2.2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Row 2: 3 thẻ Khuyến nghị thông minh (Smart Insights) — chỉ hiện cho Admin/Organizer */}
      {!isStaff && data.kpis.totalConfirmed > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {/* Insight 1: Cảnh báo sắp đầy chỗ */}
          <div className="dash-panel-card flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-semibold text-white">Cảnh báo Sức chứa</p>
              {nearFullEvent ? (
                <p className="mt-1 text-slate-400 leading-relaxed">
                  <strong className="text-white">{nearFullEvent.title}</strong> đã đạt{" "}
                  <strong className="text-rose-500">
                    {Math.round((nearFullEvent.confirmed / nearFullEvent.capacity) * 100)}%
                  </strong>{" "}
                  sức chứa.{" "}
                  <Link
                    href={`/admin/events/${nearFullEvent.id}/registrations`}
                    className="font-semibold text-blue-600 dark:text-[#F3DFB6] hover:underline"
                  >
                    Xem danh sách →
                  </Link>
                </p>
              ) : (
                <p className="mt-1 text-slate-400 leading-relaxed">
                  Tất cả sự kiện đang ở mức sức chứa an toàn (&lt; 85%).
                </p>
              )}
            </div>
          </div>

          {/* Insight 2: Overbooking & No-show */}
          <div className="dash-panel-card flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-semibold text-white">Tối ưu Overbooking</p>
              <p className="mt-1 text-slate-400 leading-relaxed">
                Tỷ lệ vắng mặt ước tính{" "}
                <strong className="text-amber-600 dark:text-amber-300">{noShowPct}%</strong> — gợi ý mở
                thêm <strong className="text-blue-600 dark:text-[#F3DFB6]">+{overbookPct}%</strong> suất dự
                phòng cho sự kiện tới.
              </p>
            </div>
          </div>

          {/* Insight 3: Khung giờ cao điểm */}
          <div className="dash-panel-card flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-semibold text-white">Khung giờ Check-in Cao điểm</p>
              {peakHour && peakHour.count > 0 ? (
                <p className="mt-1 text-slate-400 leading-relaxed">
                  Đông nhất lúc{" "}
                  <strong className="text-emerald-600 dark:text-emerald-400">{peakHour.hour}</strong> (
                  {peakHour.count} lượt) — nên bố trí thêm nhân sự quét QR.
                </p>
              ) : (
                <p className="mt-1 text-slate-400 leading-relaxed">
                  Chưa ghi nhận khung giờ check-in cao điểm trong khoảng lọc này.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Row 2: Đăng ký theo ngày (2 cols) + Phễu chuyển đổi (1 col) */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="dash-panel-card lg:col-span-2 rounded-3xl border-slate-800 bg-slate-900/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base text-white">
              Xu hướng Đăng ký 14 ngày gần nhất
            </CardTitle>
            <div className="no-print inline-flex items-center rounded-xl border border-slate-700/60 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setTrendChartType("area")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                  trendChartType === "area"
                    ? isLight
                      ? "bg-blue-600 text-white"
                      : "bg-[#D4AF6A] text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Miền
              </button>
              <button
                type="button"
                onClick={() => setTrendChartType("bar")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                  trendChartType === "bar"
                    ? isLight
                      ? "bg-blue-600 text-white"
                      : "bg-[#D4AF6A] text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BarChart3 className="h-3 w-3" />
                Cột
              </button>
            </div>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              {trendChartType === "area" ? (
                <AreaChart data={data.registrationsByDay}>
                  <defs>
                    <linearGradient id="goldArea" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={isLight ? "#2563EB" : "#D4AF6A"}
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor={isLight ? "#2563EB" : "#D4AF6A"}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="date" stroke={axisStroke} fontSize={11} />
                  <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={tooltipContentStyle}
                    labelStyle={tooltipLabelStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Lượt đăng ký"
                    stroke={isLight ? "#2563EB" : "#D4AF6A"}
                    strokeWidth={2.5}
                    fill="url(#goldArea)"
                  />
                </AreaChart>
              ) : (
                <BarChart data={data.registrationsByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="date" stroke={axisStroke} fontSize={11} />
                  <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: cursorFill }}
                    contentStyle={tooltipContentStyle}
                    labelStyle={tooltipLabelStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Bar
                    dataKey="count"
                    name="Lượt đăng ký"
                    fill={isLight ? "#2563EB" : "#D4AF6A"}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">
              Phễu Đăng ký → Xác nhận → Check-in
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis type="number" stroke={axisStroke} fontSize={11} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="stage"
                  stroke={axisStroke}
                  fontSize={11}
                  width={90}
                />
                <Tooltip
                  cursor={{ fill: cursorFill }}
                  contentStyle={tooltipContentStyle}
                  labelStyle={tooltipLabelStyle}
                  itemStyle={tooltipItemStyle}
                />
                <Bar dataKey="count" name="Số lượng" fill={pieColors[0]} radius={[0, 8, 8, 0]}>
                  {data.funnel.map((_, idx) => (
                    <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Cơ cấu Vé VIP & Vé Thường + Top công ty + Phân bố Check-in theo giờ */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">
              Cơ cấu Vé VIP &amp; Vé Thường
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2 space-y-3">
            {data.ticketBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-20">
                Chưa có dữ liệu hạng vé.
              </p>
            ) : (
              <>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.ticketBreakdown}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={44}
                        outerRadius={74}
                        paddingAngle={3}
                      >
                        {data.ticketBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipContentStyle}
                        labelStyle={tooltipLabelStyle}
                        itemStyle={tooltipItemStyle}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {data.ticketBreakdown.map((tb, idx) => (
                    <span
                      key={tb.name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-950/80 px-2.5 py-1 text-[11px] text-slate-200"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: pieColors[idx % pieColors.length] }}
                      />
                      <span>{tb.name}:</span>
                      <strong className="text-white">{tb.count}</strong>
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">
              Top Công ty tham dự
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {data.topCompanies.length === 0 ? (
              <p className="text-xs text-slate-400 text-center pt-20">
                Chưa có dữ liệu doanh nghiệp.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topCompanies} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis type="number" stroke={axisStroke} fontSize={11} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="company"
                    stroke={axisStroke}
                    fontSize={10}
                    width={105}
                  />
                  <Tooltip
                    cursor={{ fill: cursorFill }}
                    contentStyle={tooltipContentStyle}
                    labelStyle={tooltipLabelStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Bar dataKey="count" name="Khách" fill={isLight ? "#2563EB" : "#38BDF8"} radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">
              Phân bố Check-in theo giờ
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.checkInsByHour}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="hour" stroke={axisStroke} fontSize={10} />
                <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: cursorFill }}
                  contentStyle={tooltipContentStyle}
                  labelStyle={tooltipLabelStyle}
                  itemStyle={tooltipItemStyle}
                />
                <Bar dataKey="count" name="Check-in" fill={isLight ? "#059669" : "#10B981"} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Live Activity Feed + Bảng xếp hạng Top Sự kiện & Top Doanh nghiệp */}
      {!hideFilters && (
        <div className={`grid gap-5 ${isStaff ? "lg:grid-cols-1" : "lg:grid-cols-3"}`}>
          {/* Live Activity Feed */}
          <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base text-white flex items-center gap-2">
                <Activity className="h-4.5 w-4.5 text-emerald-500" />
                Hoạt động Trực tiếp
              </CardTitle>
              <button
                type="button"
                onClick={() => setAutoRefresh((v) => !v)}
                className={`no-print inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                  autoRefresh
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                    : "bg-slate-500/15 text-slate-400"
                }`}
                title="Tự động cập nhật dữ liệu mỗi 15 giây"
              >
                <Radio className={`h-3 w-3 ${autoRefresh ? "animate-pulse" : ""}`} />
                {autoRefresh ? "Live 15s" : "Tạm dừng"}
              </button>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {data.recentActivities && data.recentActivities.length > 0 ? (
                data.recentActivities.map((act) => {
                  const badge =
                    act.type === "CHECKIN"
                      ? { label: "Check-in", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" }
                      : act.type === "WAITLIST"
                      ? { label: "Chờ chỗ", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-300" }
                      : act.type === "CANCELLED"
                      ? { label: "Đã hủy", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-300" }
                      : { label: "Đăng ký", cls: "bg-blue-500/15 text-blue-600 dark:text-sky-300" };
                  return (
                    <div
                      key={act.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-800/60 bg-slate-950/40 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {act.fullName}{" "}
                          <span className="font-normal text-slate-400">
                            · {act.ticketName}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {act.eventTitle}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {formatRelativeTime(act.timestamp)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-400 text-center py-8">
                  Chưa có hoạt động gần đây.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Top Sự kiện hút khách nhất — chỉ hiện cho Admin/Organizer */}
          {!isStaff && (
            <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-white flex items-center gap-2">
                <Trophy className="h-4.5 w-4.5 text-amber-500" />
                Top Sự kiện Hút khách
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {topEvents.map((ev, idx) => {
                const medal =
                  idx === 0
                    ? "bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/40"
                    : idx === 1
                    ? "bg-slate-400/20 text-slate-600 dark:text-slate-200 border-slate-400/40"
                    : idx === 2
                    ? "bg-orange-500/20 text-orange-600 dark:text-orange-300 border-orange-500/40"
                    : "bg-slate-800/40 text-slate-400 border-slate-700/40";
                const pct =
                  ev.capacity > 0
                    ? Math.min(100, Math.round((ev.confirmed / ev.capacity) * 100))
                    : 0;
                return (
                  <Link
                    key={ev.id}
                    href={`/admin/events/${ev.id}/registrations`}
                    className="dash-event-card flex items-center gap-3 rounded-xl border border-slate-800/60 bg-slate-950/40 px-3 py-2 text-xs"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${medal}`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-white truncate">{ev.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {ev.confirmed}/{ev.capacity} khách ({pct}%)
                      </p>
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
          )}

          {/* Top Doanh nghiệp tham dự nhiều nhất — chỉ hiện cho Admin/Organizer */}
          {!isStaff && (
            <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-white flex items-center gap-2">
                <Building2 className="h-4.5 w-4.5 text-blue-500" />
                Top Doanh nghiệp Tham dự
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.topCompanies.slice(0, 5).map((c, idx) => {
                const maxCount = data.topCompanies[0]?.count || 1;
                const widthPct = Math.max(12, Math.round((c.count / maxCount) * 100));
                return (
                  <div key={c.company} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-white truncate">
                        {idx + 1}. {c.company || "Khách tự do"}
                      </span>
                      <span className="shrink-0 font-bold text-blue-600 dark:text-[#F3DFB6]">
                        {c.count} khách
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-600 dark:bg-[#D4AF6A]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
          )}
        </div>
      )}

      {/* Tiến độ lấp đầy & Truy cập nhanh từng sự kiện */}
      {!hideFilters && data.chartData.length > 0 && (
        <Card className="dash-panel-card rounded-3xl border-slate-800 bg-slate-900/80">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base text-white flex items-center gap-2">
              <FileBarChart2 className="h-5 w-5 text-[#D4AF6A]" />
              {isStaff
                ? "Tiến độ Sự kiện được phân công"
                : "Tiến độ lấp đầy & Báo cáo từng sự kiện"}
            </CardTitle>
            {!isStaff && (
              <Link
                href="/admin/reports"
                className="no-print text-xs font-medium text-[#F3DFB6] hover:underline"
              >
                Xem tất cả báo cáo →
              </Link>
            )}
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.chartData.map((ev) => {
              const pct =
                ev.capacity > 0
                  ? Math.min(100, Math.round((ev.confirmed / ev.capacity) * 100))
                  : 0;
              const barColor =
                pct >= 90
                  ? "bg-rose-500"
                  : pct >= 70
                  ? "bg-amber-500"
                  : "bg-emerald-500";
              return (
                <Link
                  key={ev.id}
                  href={`/admin/events/${ev.id}/registrations`}
                  className="dash-event-card group rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-white line-clamp-1">
                      {ev.title}
                    </p>
                    <span className="shrink-0 text-[11px] font-bold text-slate-300">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400">
                    Xác nhận: <strong className="text-emerald-600 dark:text-emerald-400">{ev.confirmed}</strong>/{ev.capacity}
                    {" · "}Check-in: <strong className="text-[#9A6B16] dark:text-[#F3DFB6]">{ev.checkedIn}</strong>
                    {ev.waitlist > 0 && (
                      <>
                        {" · "}Chờ: <strong className="text-amber-600 dark:text-amber-400">{ev.waitlist}</strong>
                      </>
                    )}
                  </p>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
