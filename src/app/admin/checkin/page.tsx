"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  QrCode,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Camera,
  Search,
  RotateCcw,
  WifiOff,
  Wifi,
  RefreshCw,
  Printer,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

interface EventOption {
  id: string;
  title: string;
  startAt: string;
}

interface AttendeeDetail {
  id?: string;
  fullName: string;
  email: string;
  company: string;
  ticketType: string;
  eventTitle: string;
  checkedAt?: string;
}

interface CheckInFeedback {
  type: "success" | "duplicate" | "error";
  message: string;
  detail?: AttendeeDetail;
}

interface RecentCheckInItem {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  company: string;
  code: string;
  ticketType: string;
  staffName: string;
  checkedAt: string;
}

interface CheckInStats {
  totalConfirmed: number;
  checkedInCount: number;
  rate: number;
  recentCheckIns: RecentCheckInItem[];
}

interface SearchAttendee {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  code: string;
  ticketType: string;
  checkedAt: string | null;
}

interface OfflineQueueItem {
  id: string;
  code: string;
  eventId: string;
  scannedAt: string;
}

const OFFLINE_QUEUE_KEY = "ee-offline-checkin-queue";

function playBeep(type: "success" | "duplicate" | "error") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      osc.frequency.value = 880;
      osc.type = "sine";
      gain.gain.value = 0.18;
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } else if (type === "duplicate") {
      osc.frequency.value = 520;
      osc.type = "triangle";
      gain.gain.value = 0.2;
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else {
      osc.frequency.value = 240;
      osc.type = "sawtooth";
      gain.gain.value = 0.2;
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {
    // ignore audio block
  }
}

function triggerVibrate(type: "success" | "duplicate" | "error") {
  try {
    if (!navigator.vibrate) return;
    if (type === "success") navigator.vibrate(120);
    else if (type === "duplicate") navigator.vibrate([100, 60, 100]);
    else navigator.vibrate([200, 80, 200]);
  } catch {
    // ignore
  }
}

function escapeBadgeHtml(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printAttendeeBadge(detail: AttendeeDetail) {
  const isVip = detail.ticketType.toLowerCase().includes("vip");
  const safeName = escapeBadgeHtml(detail.fullName);
  const safeCompany = escapeBadgeHtml(detail.company);
  const safeEvent = escapeBadgeHtml(detail.eventTitle);
  const safeTier = escapeBadgeHtml(detail.ticketType);
  const w = window.open("", "_blank", "width=460,height=620");
  if (!w) return;
  w.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Thẻ đeo - ${safeName}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 24px; background: #f8fafc; display: flex; justify-content: center; }
  .badge { width: 340px; border-radius: 20px; overflow: hidden; border: 2px solid ${isVip ? "#D4AF6A" : "#0f172a"}; background: #fff; box-shadow: 0 10px 30px rgba(0,0,0,0.1); }
  .top { background: ${isVip ? "linear-gradient(135deg,#070b14,#1a243b)" : "#0f172a"}; color: #fff; padding: 22px; text-align: center; border-bottom: 4px solid ${isVip ? "#D4AF6A" : "#38bdf8"}; }
  .tier { display: inline-block; padding: 4px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; background: ${isVip ? "#D4AF6A" : "#38bdf8"}; color: #070b14; margin-bottom: 10px; }
  .event { font-size: 13px; color: #cbd5e1; margin: 0; }
  .body { padding: 28px 22px; text-align: center; }
  .name { font-size: 26px; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
  .company { font-size: 15px; color: #475569; margin: 0; }
  .foot { border-top: 1px dashed #cbd5e1; padding: 14px; text-align: center; font-size: 11px; color: #64748b; }
</style>
</head>
<body>
  <div class="badge">
    <div class="top">
      <div class="tier">${safeTier}</div>
      <p class="event">${safeEvent}</p>
    </div>
    <div class="body">
      <h1 class="name">${safeName}</h1>
      <p class="company">${safeCompany}</p>
    </div>
    <div class="foot">Enterprise Events · Verified Attendee Pass</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
  w.document.close();
}

export default function CheckInPage() {
  const { toast } = useToast();
  const { data: session } = useSession();
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const canUndo = userRole === "ADMIN" || userRole === "ORGANIZER";

  const [events, setEvents] = useState<EventOption[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<CheckInFeedback | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef<{ clear: () => Promise<void> } | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  // Realtime stats
  const [stats, setStats] = useState<CheckInStats>({
    totalConfirmed: 0,
    checkedInCount: 0,
    rate: 0,
    recentCheckIns: [],
  });

  // Manual search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchAttendee[]>([]);
  const [searching, setSearching] = useState(false);

  // Offline queue
  const [isOnline, setIsOnline] = useState(true);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>([]);
  const [syncingOffline, setSyncingOffline] = useState(false);

  // Undo modal
  const [undoTarget, setUndoTarget] = useState<RecentCheckInItem | null>(null);
  const [undoReason, setUndoReason] = useState("");
  const [undoing, setUndoing] = useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    try {
      const saved = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (saved) setOfflineQueue(JSON.parse(saved));
    } catch {
      // ignore
    }

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    fetch("/api/events?scope=admin")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: EventOption[]) => {
        setEvents(list);
        if (list.length > 0) setSelectedEventId(list[0].id);
      });
  }, []);

  const loadStats = useCallback(async () => {
    if (!selectedEventId || !navigator.onLine) return;
    try {
      const res = await fetch(`/api/checkin/stats?eventId=${selectedEventId}`);
      if (res.ok) setStats(await res.json());
    } catch {
      // ignore offline
    }
  }, [selectedEventId]);

  useEffect(() => {
    loadStats();
    const id = setInterval(loadStats, 4000);
    return () => clearInterval(id);
  }, [loadStats]);

  function saveQueue(next: OfflineQueueItem[]) {
    setOfflineQueue(next);
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  const submitCheckIn = useCallback(
    async (qrCode: string) => {
      const trimmed = qrCode.trim();
      if (!trimmed) return;

      // Chống quét lặp liên tiếp trong 2.5 giây từ camera
      const now = Date.now();
      if (
        lastScannedRef.current.code === trimmed &&
        now - lastScannedRef.current.at < 2500
      ) {
        return;
      }
      lastScannedRef.current = { code: trimmed, at: now };

      if (!navigator.onLine) {
        const queued: OfflineQueueItem = {
          id: `${Date.now()}`,
          code: trimmed,
          eventId: selectedEventId,
          scannedAt: new Date().toISOString(),
        };
        saveQueue([...offlineQueue, queued]);
        playBeep("duplicate");
        triggerVibrate("duplicate");
        setFeedback({
          type: "duplicate",
          message:
            "Đang ngoại tuyến — Đã lưu mã vé vào hàng đợi để tự động đồng bộ khi có mạng.",
        });
        setCode("");
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: trimmed,
            eventId: selectedEventId || undefined,
          }),
        });
        const data = await res.json();

        if (res.ok) {
          playBeep("success");
          triggerVibrate("success");
          setFeedback({
            type: "success",
            message: "Check-in thành công!",
            detail: data.registration,
          });
          setCode("");
          loadStats();
        } else if (res.status === 409) {
          playBeep("duplicate");
          triggerVibrate("duplicate");
          setFeedback({
            type: "duplicate",
            message: data.error || "Vé này đã check-in trước đó",
            detail: data.registration,
          });
        } else {
          playBeep("error");
          triggerVibrate("error");
          setFeedback({
            type: "error",
            message: data.error || "Mã vé không hợp lệ",
          });
        }
      } catch {
        const queued: OfflineQueueItem = {
          id: `${Date.now()}`,
          code: trimmed,
          eventId: selectedEventId,
          scannedAt: new Date().toISOString(),
        };
        saveQueue([...offlineQueue, queued]);
        playBeep("duplicate");
        setFeedback({
          type: "duplicate",
          message: "Mất kết nối — Đã lưu vào hàng đợi đồng bộ offline.",
        });
      } finally {
        setLoading(false);
      }
    },
    [selectedEventId, offlineQueue, loadStats]
  );

  const syncOfflineQueue = useCallback(async () => {
    if (offlineQueue.length === 0 || !navigator.onLine) return;
    setSyncingOffline(true);
    let synced = 0;
    const remaining: OfflineQueueItem[] = [];

    for (const item of offlineQueue) {
      try {
        const res = await fetch("/api/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: item.code,
            eventId: item.eventId || undefined,
          }),
        });
        if (res.ok || res.status === 409) {
          synced += 1;
        } else {
          remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }

    saveQueue(remaining);
    setSyncingOffline(false);
    loadStats();
    if (synced > 0) {
      toast({
        type: "success",
        title: "Đã đồng bộ hàng đợi offline",
        description: `Đồng bộ thành công ${synced} lượt check-in.`,
      });
    }
  }, [offlineQueue, loadStats, toast]);

  useEffect(() => {
    if (isOnline && offlineQueue.length > 0) {
      syncOfflineQueue();
    }
  }, [isOnline, offlineQueue.length, syncOfflineQueue]);

  // Camera scanner
  useEffect(() => {
    if (!cameraActive) return;

    let mounted = true;
    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (!mounted) return;
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 12, qrbox: { width: 280, height: 280 } },
        false
      );
      scanner.render(
        (decodedText) => {
          submitCheckIn(decodedText);
        },
        () => {}
      );
      scannerRef.current = scanner;
    });

    return () => {
      mounted = false;
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [cameraActive, submitCheckIn]);

  // Manual search debounce
  useEffect(() => {
    if (!selectedEventId || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/checkin/search?eventId=${selectedEventId}&q=${encodeURIComponent(
            searchQuery.trim()
          )}`
        );
        if (res.ok) setSearchResults(await res.json());
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [selectedEventId, searchQuery]);

  async function handleUndoConfirm() {
    if (!undoTarget || undoReason.trim().length < 3) {
      toast({
        type: "warning",
        title: "Thiếu lý do hoàn tác",
        description: "Vui lòng nhập lý do tối thiểu 3 ký tự.",
      });
      return;
    }
    setUndoing(true);
    try {
      const res = await fetch("/api/checkin/undo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationId: undoTarget.registrationId,
          reason: undoReason.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          type: "success",
          title: "Đã hoàn tác check-in",
          description: undoTarget.fullName,
        });
        setUndoTarget(null);
        setUndoReason("");
        loadStats();
      } else {
        toast({
          type: "error",
          title: "Hoàn tác thất bại",
          description: data.error,
        });
      }
    } finally {
      setUndoing(false);
    }
  }

  const isVipFeedback = feedback?.detail?.ticketType
    .toLowerCase()
    .includes("vip");

  return (
    <div className="space-y-6">
      {/* Top Bar: Event Selector + Online/Offline Status */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <QrCode className="h-6 w-6 text-[#D4AF6A]" />
            Trạm Check-in QR Thông minh
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Tối ưu cho Tablet &amp; Điện thoại · Xác thực chữ ký HMAC · Chống quét trùng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
              isOnline
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/40 bg-amber-500/15 text-amber-300"
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {isOnline ? "Trực tuyến" : "Ngoại tuyến"}
          </span>

          {offlineQueue.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={!isOnline || syncingOffline}
              onClick={syncOfflineQueue}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingOffline ? "animate-spin" : ""}`} />
              Đồng bộ ({offlineQueue.length})
            </Button>
          )}
        </div>
      </div>

      {/* Chọn sự kiện + Thanh số liệu Realtime */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 rounded-2xl border-slate-800">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#D4AF6A] shrink-0">
              Sự kiện check-in:
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setFeedback(null);
              }}
              className="h-10 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({new Date(ev.startAt).toLocaleDateString("vi-VN")})
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#D4AF6A]/35">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Đã Check-in / Tổng xác nhận</p>
              <p className="text-2xl font-bold text-white">
                {stats.checkedInCount}{" "}
                <span className="text-sm font-normal text-slate-400">
                  / {stats.totalConfirmed}
                </span>
              </p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-sm font-bold text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                {stats.rate}%
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Instant Full-Color Feedback Card */}
      {feedback && (
        <div
          className={`rounded-3xl border-2 p-6 shadow-2xl transition-all ${
            feedback.type === "success"
              ? "border-emerald-400 bg-emerald-950/90 text-emerald-50"
              : feedback.type === "duplicate"
              ? "border-amber-400 bg-amber-950/90 text-amber-50"
              : "border-rose-500 bg-rose-950/90 text-rose-50"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-400 shrink-0" />
              ) : feedback.type === "duplicate" ? (
                <AlertTriangle className="h-10 w-10 text-amber-400 shrink-0" />
              ) : (
                <AlertCircle className="h-10 w-10 text-rose-400 shrink-0" />
              )}

              <div className="space-y-1.5">
                <p className="text-xl font-bold">{feedback.message}</p>
                {feedback.detail && (
                  <div className="space-y-1 text-sm pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-semibold text-white">
                        {feedback.detail.fullName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold ${
                          isVipFeedback
                            ? "border border-[#D4AF6A] bg-gradient-to-r from-[#D4AF6A] to-[#F3DFB6] text-slate-950"
                            : "border border-white/25 bg-white/15 text-white"
                        }`}
                      >
                        {isVipFeedback && <Sparkles className="h-3 w-3" />}
                        {feedback.detail.ticketType}
                      </span>
                    </div>
                    <p className="text-slate-200">{feedback.detail.company}</p>
                    <p className="text-xs text-slate-300">
                      {feedback.detail.eventTitle}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {feedback.detail && (
              <Button
                type="button"
                onClick={() => printAttendeeBadge(feedback.detail!)}
                className="bg-white text-slate-950 hover:bg-slate-100 font-semibold"
              >
                <Printer className="h-4 w-4" />
                In thẻ đeo (Badge)
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Main 2-column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Large Camera + Manual Code + Attendee Search */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="rounded-3xl border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Camera className="h-5 w-5 text-[#D4AF6A]" />
                Camera Quét QR
              </CardTitle>
              <Button
                variant={cameraActive ? "destructive" : "default"}
                size="sm"
                onClick={() => setCameraActive((v) => !v)}
              >
                {cameraActive ? "Tắt Camera" : "Bật Camera Quét QR"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {cameraActive ? (
                <div
                  id="qr-reader"
                  className="w-full min-h-[300px] overflow-hidden rounded-2xl border border-[#D4AF6A]/40 bg-slate-950"
                />
              ) : (
                <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 text-slate-400">
                  <QrCode className="h-10 w-10 mb-2 opacity-60 text-[#D4AF6A]" />
                  <p className="text-xs">
                    Nhấn &ldquo;Bật Camera Quét QR&rdquo; để bắt đầu check-in trên Tablet/Mobile
                  </p>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitCheckIn(code);
                }}
                className="flex gap-2"
              >
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Nhập mã vé hoặc payload QR (EE1.xxx)..."
                  disabled={loading}
                />
                <Button type="submit" disabled={loading || !code.trim()}>
                  {loading ? "Đang quét..." : "Check-in"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Tìm kiếm thủ công khi khách quên vé */}
          <Card className="rounded-3xl border-slate-800">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-5 w-5 text-[#D4AF6A]" />
                Tìm kiếm thủ công (khi khách quên vé)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập họ tên, email, SĐT hoặc tên công ty..."
              />

              {searching && (
                <p className="text-xs text-slate-400">Đang tìm kiếm...</p>
              )}

              {searchResults.length > 0 && (
                <div className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-950/60">
                  {searchResults.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-3 p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {att.fullName}{" "}
                          <span className="text-xs font-normal text-[#F3DFB6]">
                            ({att.ticketType})
                          </span>
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {att.email} · {att.phone} · {att.company}
                        </p>
                      </div>
                      {att.checkedAt ? (
                        <Badge variant="success">Đã check-in</Badge>
                      ) : (
                        <Button
                          size="sm"
                          disabled={loading}
                          onClick={() => submitCheckIn(att.code)}
                        >
                          Check-in
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: 10 lượt check-in gần nhất */}
        <div className="lg:col-span-5">
          <Card className="rounded-3xl border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">
                10 lượt Check-in gần nhất
              </CardTitle>
              <span className="text-[11px] text-emerald-400">● Realtime 4s</span>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {stats.recentCheckIns.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Chưa có lượt check-in nào cho sự kiện này.
                </p>
              ) : (
                stats.recentCheckIns.map((ci) => {
                  const isVip = ci.ticketType.toLowerCase().includes("vip");
                  return (
                    <div
                      key={ci.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/60 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-white truncate">
                            {ci.fullName}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isVip
                                ? "bg-[#E8D2A6]/20 text-[#F3DFB6] border border-[#D4AF6A]/40"
                                : "bg-slate-800 text-slate-300"
                            }`}
                          >
                            {ci.ticketType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate">
                          {ci.company} ·{" "}
                          {new Date(ci.checkedAt).toLocaleTimeString("vi-VN")}
                        </p>
                      </div>

                      {canUndo && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUndoTarget(ci)}
                          title="Hoàn tác check-in"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-rose-400" />
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Undo Check-in Modal (ADMIN / ORGANIZER) */}
      {undoTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => !undoing && setUndoTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#D4AF6A]/35 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-white">
                Hoàn tác Check-in
              </h3>
              <button
                type="button"
                onClick={() => setUndoTarget(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Hoàn tác trạng thái check-in cho khách{" "}
              <strong className="text-white">{undoTarget.fullName}</strong>. Thao
              tác này sẽ được ghi vào Nhật ký Hệ thống (Audit Log).
            </p>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Lý do hoàn tác *
              </label>
              <Input
                value={undoReason}
                onChange={(e) => setUndoReason(e.target.value)}
                placeholder="VD: Quét nhầm mã vé của đồng nghiệp"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUndoTarget(null)}
                disabled={undoing}
              >
                Đóng
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleUndoConfirm}
                disabled={undoing}
              >
                {undoing ? "Đang xử lý..." : "Xác nhận hoàn tác"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
