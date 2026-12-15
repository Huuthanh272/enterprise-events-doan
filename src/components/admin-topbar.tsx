"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CalendarDays,
  CheckCheck,
  Mail,
  Moon,
  RefreshCw,
  Search,
  Sun,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { useAdminTheme } from "@/components/admin-theme-shell";
import { formatDateTime } from "@/lib/utils";

interface EventSearchItem {
  id: string;
  title: string;
  status: string;
  venue?: { name: string };
}

interface NotificationItem {
  id: string;
  type: "ASSIGNED" | "UNASSIGNED" | "EMAIL";
  title: string;
  eventId: string;
  eventTitle: string;
  message: string;
  senderName: string;
  recipients: string[];
  createdAt: string;
  href: string;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (diffMs < 60_000) return "Vừa xong";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return formatDateTime(iso);
}

export function AdminTopbar({ userRole }: { userRole?: string }) {
  const router = useRouter();
  const { theme, toggleTheme } = useAdminTheme();
  const isLight = theme === "light";
  const inputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const showNotifications = userRole === "STAFF";

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<EventSearchItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifUserId, setNotifUserId] = useState<string>("");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [lastReadAllAt, setLastReadAllAt] = useState<number>(0);

  const readStorageKey = notifUserId
    ? `ee_notif_state_${notifUserId}`
    : "";

  const loadReadState = useCallback((uid: string) => {
    try {
      const raw = localStorage.getItem(`ee_notif_state_${uid}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        readIds?: string[];
        lastReadAllAt?: number;
      };
      if (Array.isArray(parsed.readIds)) setReadIds(parsed.readIds);
      if (typeof parsed.lastReadAllAt === "number") {
        setLastReadAllAt(parsed.lastReadAllAt);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistReadState = useCallback(
    (nextIds: string[], nextAllAt: number) => {
      if (!readStorageKey) return;
      try {
        localStorage.setItem(
          readStorageKey,
          JSON.stringify({
            readIds: nextIds.slice(-100),
            lastReadAllAt: nextAllAt,
          })
        );
      } catch {
        // ignore storage errors
      }
    },
    [readStorageKey]
  );

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events?scope=admin");
      if (res.ok) {
        setEvents(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!showNotifications) return;
    setNotifLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          userId?: string;
          notifications?: NotificationItem[];
        };
        if (data.userId) {
          setNotifUserId((prev) => {
            if (prev !== data.userId) {
              loadReadState(data.userId!);
            }
            return data.userId!;
          });
        }
        if (Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setNotifLoading(false);
    }
  }, [loadReadState, showNotifications]);

  useEffect(() => {
    loadEvents();
    if (!showNotifications) return;

    loadNotifications();
    const interval = setInterval(loadNotifications, 20_000);
    const handleCustomUpdate = () => loadNotifications();
    window.addEventListener("ee:notifications-updated", handleCustomUpdate);

    return () => {
      clearInterval(interval);
      window.removeEventListener("ee:notifications-updated", handleCustomUpdate);
    };
  }, [loadEvents, loadNotifications, showNotifications]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        loadEvents();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === "Escape") {
        setOpen(false);
        setNotifOpen(false);
      }
    }
    function handlePointerDown(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [loadEvents]);

  const isUnread = useCallback(
    (item: NotificationItem) => {
      if (readIds.includes(item.id)) return false;
      const createdTs = new Date(item.createdAt).getTime();
      return createdTs > lastReadAllAt;
    },
    [readIds, lastReadAllAt]
  );

  const unreadCount = notifications.filter(isUnread).length;

  function markAllAsRead() {
    const now = Date.now();
    const allIds = Array.from(
      new Set([...readIds, ...notifications.map((n) => n.id)])
    );
    setLastReadAllAt(now);
    setReadIds(allIds);
    persistReadState(allIds, now);
  }

  function handleSelectNotification(item: NotificationItem) {
    if (!readIds.includes(item.id)) {
      const nextIds = [...readIds, item.id];
      setReadIds(nextIds);
      persistReadState(nextIds, lastReadAllAt);
    }
    setNotifOpen(false);
    router.push(item.href);
  }

  const filtered = events.filter((ev) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      ev.title.toLowerCase().includes(q) ||
      (ev.venue?.name.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <header
      className={`no-print sticky top-0 z-40 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4 border-b px-3 sm:px-6 backdrop-blur-md transition-colors ${
        isLight
          ? "border-slate-200/90 bg-white/95 text-slate-900"
          : "border-slate-800/80 bg-slate-950/85 text-slate-100"
      }`}
    >
      <div
        className={`flex items-center gap-2 text-sm font-semibold shrink-0 ${
          isLight ? "text-slate-900" : "text-amber-400"
        }`}
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
            isLight
              ? "bg-slate-900 border-slate-800 text-[#F3DFB6]"
              : "bg-amber-500/15 border-amber-400/30 text-amber-400"
          }`}
        >
          <Building2 className="h-4 w-4" />
        </span>
        <span className="hidden md:inline tracking-wide">Enterprise Management</span>
      </div>

      <div className="relative w-full max-w-md">
        <div
          className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-sm focus-within:ring-1 ${
            isLight
              ? "border-slate-200 bg-slate-50 text-slate-900 focus-within:border-blue-600 focus-within:ring-blue-600/30"
              : "border-slate-700/80 bg-slate-900/90 text-slate-200 focus-within:border-amber-400/60 focus-within:ring-amber-400/40"
          }`}
        >
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
              loadEvents();
              setOpen(true);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 180)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Tìm kiếm sự kiện..."
            className={`w-full bg-transparent text-sm focus:outline-none ${
              isLight
                ? "text-slate-900 placeholder:text-slate-400"
                : "text-white placeholder:text-slate-400"
            }`}
          />
          <kbd
            className={`hidden sm:inline-flex shrink-0 whitespace-nowrap items-center rounded border px-1.5 py-0.5 text-[11px] font-mono ${
              isLight
                ? "border-slate-200 bg-white text-slate-500"
                : "border-slate-700 bg-slate-800 text-slate-400"
            }`}
          >
            Ctrl K
          </kbd>
        </div>

        {open && (
          <div
            className={`absolute left-0 right-0 mt-2 max-h-72 overflow-y-auto overscroll-contain rounded-xl border p-1.5 shadow-xl ${
              isLight
                ? "border-slate-200 bg-white"
                : "border-slate-700 bg-slate-900"
            }`}
          >
            {loading && events.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">
                Đang tải danh sách sự kiện...
              </p>
            ) : filtered.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">
                Không tìm thấy sự kiện nào phù hợp.
              </p>
            ) : (
              filtered.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onMouseDown={() => {
                    router.push(`/admin/events/${ev.id}/registrations`);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                    isLight
                      ? "text-slate-700 hover:bg-slate-100 hover:text-blue-700"
                      : "text-slate-200 hover:bg-slate-800 hover:text-amber-300"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <CalendarDays
                      className={`h-4 w-4 shrink-0 ${
                        isLight ? "text-blue-600" : "text-amber-400"
                      }`}
                    />
                    <span className="truncate">{ev.title}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium border ${
                      isLight
                        ? "bg-slate-100 text-slate-600 border-slate-200"
                        : "bg-slate-800 text-slate-300 border-slate-700"
                    }`}
                  >
                    {ev.status}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Right actions: Chuyển Sáng/Tối + Chuông thông báo (chỉ STAFF) + Làm mới */}
      <div className="flex items-center justify-end gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          title={
            isLight
              ? "Chuyển sang chế độ Tối (Midnight Dark)"
              : "Chuyển sang chế độ Sáng (Corporate Light)"
          }
          aria-label="Chuyển đổi giao diện Sáng / Tối"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer ${
            isLight
              ? "border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-600"
              : "border-slate-700/80 bg-slate-900/90 text-amber-300 hover:border-amber-400/60"
          }`}
        >
          {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
        {showNotifications && (
          <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) loadNotifications();
            }}
            aria-label="Thông báo phân công & email"
            title="Thông báo phân công & email"
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer ${
              notifOpen
                ? "border-[#D4AF6A]/70 bg-slate-800 text-[#F3DFB6]"
                : "border-slate-700/80 bg-slate-900/90 text-slate-200 hover:border-amber-400/60 hover:text-amber-300"
            }`}
          >
            <Bell
              className={`h-4 w-4 ${
                unreadCount > 0 ? "text-[#F3DFB6]" : ""
              }`}
            />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-md ring-2 ring-slate-950">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-[340px] sm:w-[390px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-950/98 shadow-2xl shadow-black/70 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#D4AF6A]" />
                  <span className="text-sm font-semibold text-white">
                    Thông báo
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                      {unreadCount} mới
                    </span>
                  )}
                </div>

                {notifications.length > 0 && unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#D4AF6A] hover:text-[#F3DFB6] transition-colors cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Đánh dấu đã đọc
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/80">
                {notifLoading && notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-400">
                    Đang tải thông báo...
                  </p>
                ) : notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center space-y-1.5">
                    <Bell className="h-7 w-7 text-slate-600 mx-auto" />
                    <p className="text-xs font-medium text-slate-300">
                      Chưa có thông báo mới
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Khi có phân công mới hoặc email nhắc lịch, thông báo sẽ hiện tại đây.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const unread = isUnread(item);
                    const iconWrap =
                      item.type === "ASSIGNED"
                        ? "border-[#D4AF6A]/40 bg-[#D4AF6A]/15 text-[#F3DFB6]"
                        : item.type === "EMAIL"
                        ? "border-sky-400/40 bg-sky-500/15 text-sky-300"
                        : "border-rose-400/40 bg-rose-500/15 text-rose-300";

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNotification(item)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                          unread
                            ? "bg-slate-900/95 hover:bg-slate-800/90"
                            : "bg-transparent hover:bg-slate-900/60"
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${iconWrap}`}
                        >
                          {item.type === "ASSIGNED" ? (
                            <UserPlus className="h-4 w-4" />
                          ) : item.type === "EMAIL" ? (
                            <Mail className="h-4 w-4" />
                          ) : (
                            <UserMinus className="h-4 w-4" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-white leading-snug">
                              {item.title}
                            </p>
                            {unread && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                            )}
                          </div>

                          <p className="text-[11px] font-medium text-[#E2C58A] truncate">
                            {item.eventTitle}
                          </p>

                          <p className="text-xs text-slate-300 leading-relaxed line-clamp-3 whitespace-pre-line">
                            {item.message}
                          </p>

                          <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-slate-500">
                            <span className="truncate">
                              Từ: {item.senderName}
                            </span>
                            <span className="shrink-0">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
          </div>
        )}

        {/* Refresh button */}
        <button
          type="button"
          onClick={() => {
            loadEvents();
            loadNotifications();
            router.refresh();
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all hover:scale-105 active:scale-95 cursor-pointer ${
            isLight
              ? "border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-600"
              : "border-slate-700/80 bg-slate-900/90 text-slate-200 hover:border-amber-400/60 hover:text-amber-300"
          }`}
          title="Làm mới toàn bộ dữ liệu"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              loading || notifLoading ? "animate-spin text-amber-400" : ""
            }`}
          />
          <span className="hidden sm:inline">Làm mới</span>
        </button>
      </div>
    </header>
  );
}
