"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Calendar,
  MapPin,
  Users,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface PublicEventCardItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  startAt: string;
  endAt: string;
  capacity: number;
  registrationDeadline: string;
  venue: { id: string; name: string; address: string };
  confirmedCount: number;
  minPrice: number;
  currency: string;
}

function inferCategory(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("workshop") || t.includes("đào tạo")) return "WORKSHOP";
  if (t.includes("gala") || t.includes("tổng kết")) return "GALA";
  if (t.includes("summit") || t.includes("diễn đàn")) return "SUMMIT";
  return "CONFERENCE";
}

export function HomeEventsExplorer({
  events,
}: {
  events: PublicEventCardItem[];
}) {
  const [query, setQuery] = useState("");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [timeFilter, setTimeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [now] = useState(() => Date.now());

  const venues = useMemo(() => {
    const map = new Map<string, string>();
    events.forEach((e) => map.set(e.venue.id, e.venue.name));
    return Array.from(map.entries());
  }, [events]);

  const featuredEvent = useMemo(() => {
    return (
      events.find((e) => new Date(e.startAt).getTime() > now) || events[0] || null
    );
  }, [events, now]);

  const filtered = useMemo(() => {
    const in30Days = now + 30 * 24 * 60 * 60 * 1000;

    return events.filter((ev) => {
      const q = query.trim().toLowerCase();
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !ev.description.toLowerCase().includes(q) &&
        !ev.venue.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (venueFilter !== "ALL" && ev.venue.id !== venueFilter) return false;
      if (categoryFilter !== "ALL" && inferCategory(ev.title) !== categoryFilter) {
        return false;
      }
      const startMs = new Date(ev.startAt).getTime();
      if (timeFilter === "UPCOMING" && startMs < now) return false;
      if (timeFilter === "THIS_MONTH" && (startMs < now || startMs > in30Days)) {
        return false;
      }
      return true;
    });
  }, [events, query, venueFilter, timeFilter, categoryFilter, now]);

  return (
    <div id="events" className="space-y-12">
      {/* Thanh tìm kiếm & bộ lọc */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 sm:p-5 shadow-lg shadow-slate-900/5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm hội nghị, workshop, địa điểm..."
              aria-label="Tìm kiếm sự kiện"
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#D4AF6A] focus:outline-none"
            />
          </div>

          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            aria-label="Lọc theo thời gian"
            className="h-11 md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-800 dark:text-slate-100 focus:border-[#D4AF6A] focus:outline-none"
          >
            <option value="ALL">Mọi thời gian</option>
            <option value="UPCOMING">Sắp diễn ra</option>
            <option value="THIS_MONTH">Trong 30 ngày tới</option>
          </select>

          <select
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
            aria-label="Lọc theo địa điểm"
            className="h-11 md:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-800 dark:text-slate-100 focus:border-[#D4AF6A] focus:outline-none"
          >
            <option value="ALL">Tất cả địa điểm</option>
            {venues.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Lọc theo loại sự kiện"
            className="h-11 md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-800 dark:text-slate-100 focus:border-[#D4AF6A] focus:outline-none"
          >
            <option value="ALL">Mọi loại hình</option>
            <option value="CONFERENCE">Hội nghị</option>
            <option value="SUMMIT">Summit / Diễn đàn</option>
            <option value="WORKSHOP">Workshop</option>
            <option value="GALA">Gala</option>
          </select>
        </div>
      </div>

      {/* Sự kiện nổi bật (Spotlight) */}
      {featuredEvent && !query && venueFilter === "ALL" && categoryFilter === "ALL" && (
        <div className="overflow-hidden rounded-3xl border border-[#D4AF6A]/40 bg-slate-950 text-white shadow-2xl">
          <div className="grid lg:grid-cols-12">
            <div className="relative lg:col-span-6 min-h-[260px] bg-slate-900">
              <img
                src={featuredEvent.coverImageUrl || "/images/hero-banner.jpg"}
                alt={featuredEvent.title}
                className="h-full w-full object-cover"
              />
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF6A]/50 bg-slate-950/85 px-3 py-1 text-xs font-semibold text-[#F3DFB6] backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Sự kiện nổi bật
              </span>
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF6A]">
                  Tiêu điểm sắp diễn ra
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-normal leading-snug text-white">
                  {featuredEvent.title}
                </h2>
                <p className="text-sm text-slate-300 line-clamp-3 leading-relaxed">
                  {featuredEvent.description}
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#D4AF6A]" />
                  <span>
                    {new Date(featuredEvent.startAt).toLocaleString("vi-VN")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#D4AF6A]" />
                  <span>{featuredEvent.venue.name}</span>
                </div>
              </div>

              <div>
                <Link
                  href={`/events/${featuredEvent.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-6 py-3 text-sm font-semibold text-slate-950 hover:brightness-105 transition-all"
                >
                  Khám phá & Đăng ký ngay
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Danh sách sự kiện */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-[#9A7835] dark:text-[#D4AF6A]" />
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-slate-900 dark:text-white">
              Sự kiện đang mở đăng ký
            </h2>
          </div>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {filtered.length} sự kiện
          </span>
        </div>

        {filtered.length === 0 ? (
          <Card className="p-12 text-center dark:bg-slate-900 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">
              Không tìm thấy sự kiện nào phù hợp với bộ lọc hiện tại.
            </p>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((event) => {
              const remaining = Math.max(0, event.capacity - event.confirmedCount);
              const fillPct =
                event.capacity > 0
                  ? Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100))
                  : 0;
              const isDeadlinePassed =
                new Date() > new Date(event.registrationDeadline);
              const priceLabel =
                event.minPrice <= 0
                  ? "Miễn phí"
                  : `Từ ${event.minPrice.toLocaleString("vi-VN")} ${event.currency}`;
              const smartTag =
                !isDeadlinePassed && remaining > 0
                  ? fillPct >= 85
                    ? { label: "Sắp đầy", cls: "bg-rose-600/90 text-white" }
                    : fillPct >= 70
                    ? { label: "Hot", cls: "bg-amber-500/95 text-slate-950" }
                    : fillPct < 15
                    ? { label: "Mới mở", cls: "bg-blue-600/90 text-white" }
                    : null
                  : null;
              const barColor =
                fillPct >= 85
                  ? "bg-rose-500"
                  : fillPct >= 70
                  ? "bg-amber-500"
                  : "bg-gradient-to-r from-[#B69049] to-[#E8D2A6]";

              return (
                <Card
                  key={event.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#D4AF6A]/70 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                      <img
                        src={event.coverImageUrl || "/images/hero-banner.jpg"}
                        alt={event.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {smartTag && (
                        <span
                          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-md backdrop-blur-sm ${smartTag.cls}`}
                        >
                          <Sparkles className="h-3 w-3" />
                          {smartTag.label}
                        </span>
                      )}
                      <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-slate-950/85 px-2.5 py-1 text-[11px] font-semibold text-[#F3DFB6] backdrop-blur-sm">
                        {priceLabel}
                      </span>
                    </div>

                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        {isDeadlinePassed ? (
                          <Badge variant="destructive">Hết hạn đăng ký</Badge>
                        ) : remaining > 0 ? (
                          <Badge variant="success">Còn {remaining} chỗ</Badge>
                        ) : (
                          <Badge variant="warning">Hết chỗ (Waitlist)</Badge>
                        )}
                      </div>
                      <CardTitle className="line-clamp-2 font-serif text-xl font-normal text-slate-950 dark:text-white group-hover:text-[#9A7835] dark:group-hover:text-[#F3DFB6] transition-colors">
                        {event.title}
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {event.description}
                      </p>
                      <div className="flex items-center gap-2 pt-1 text-xs">
                        <Calendar className="h-4 w-4 text-[#9A7835] dark:text-[#D4AF6A] shrink-0" />
                        <span>
                          {new Date(event.startAt).toLocaleString("vi-VN")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <MapPin className="h-4 w-4 text-[#9A7835] dark:text-[#D4AF6A] shrink-0" />
                        <span className="line-clamp-1">{event.venue.name}</span>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-[#9A7835] dark:text-[#D4AF6A] shrink-0" />
                            <span>
                              {event.confirmedCount}/{event.capacity} khách
                            </span>
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {fillPct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${Math.max(fillPct, event.confirmedCount > 0 ? 5 : 0)}%` }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </div>

                  <div className="p-6 pt-2">
                    <Link
                      href={`/events/${event.slug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-[#E8D2A6]/15 dark:border dark:border-[#D4AF6A]/40 px-4 py-2.5 text-sm font-medium text-[#F3DFB6] hover:bg-slate-800 dark:hover:bg-[#E8D2A6]/25 transition-colors"
                    >
                      Xem chi tiết & Đăng ký
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
