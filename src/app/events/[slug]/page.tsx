import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Sparkles,
  Award,
  HelpCircle,
  Building2,
  ShieldCheck,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { Navbar } from "@/components/navbar";
import { PublicFooter } from "@/components/public-footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RegisterForm } from "@/components/register-form";
import { EventCountdown } from "@/components/event-countdown";
import { EventShareCalendar } from "@/components/event-share-calendar";
import { getPublicEventBySlug } from "@/services/event.service";
import { formatDateTime } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "Tôi sẽ nhận vé QR bằng cách nào sau khi đăng ký?",
    a: "Ngay sau khi đăng ký thành công, hệ thống hiển thị vé QR trực tiếp trên trình duyệt và đồng thời gửi email kèm mã QR có chữ ký bảo mật HMAC tới hộp thư của bạn.",
  },
  {
    q: "Nếu sự kiện đã hết chỗ, Danh sách chờ (Waitlist) hoạt động ra sao?",
    a: "Bạn sẽ nhận được số thứ tự hàng chờ. Khi có khách mời hủy vé, hệ thống tự động đôn người đứng đầu danh sách chờ lên trạng thái Xác nhận và gửi vé QR qua email.",
  },
  {
    q: "Tôi có thể tự hủy đăng ký nếu bận đột xuất không?",
    a: "Có. Bạn chỉ cần mở đường dẫn vé QR của mình và nhấn nút Hủy đăng ký trước thời điểm check-in.",
  },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) {
    return { title: "Không tìm thấy sự kiện | Enterprise Events" };
  }

  const desc = event.description.slice(0, 160);
  const image = event.coverImageUrl || "/images/hero-banner.jpg";

  return {
    title: `${event.title} | Enterprise Events`,
    description: desc,
    openGraph: {
      title: event.title,
      description: desc,
      type: "website",
      images: [{ url: image, width: 1280, height: 720, alt: event.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: event.title,
      description: desc,
      images: [image],
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const confirmed = event._count.registrations;
  const remaining = Math.max(0, event.capacity - confirmed);
  const fillPct =
    event.capacity > 0
      ? Math.min(100, Math.round((confirmed / event.capacity) * 100))
      : 0;
  const isDeadlinePassed = new Date() > new Date(event.registrationDeadline);

  // Thống kê công khai an toàn (không lộ thông tin cá nhân) đồng bộ từ Dashboard
  const [waitlistCount, checkedInCount, companyGroups, ticketGroups] =
    await Promise.all([
      prisma.registration.count({
        where: { eventId: event.id, status: "WAITLIST" },
      }),
      prisma.registration.count({
        where: { eventId: event.id, checkedInAt: { not: null } },
      }),
      prisma.registration.groupBy({
        by: ["company"],
        where: {
          eventId: event.id,
          status: { in: ["CONFIRMED", "WAITLIST"] },
        },
        _count: { _all: true },
        orderBy: { _count: { company: "desc" } },
        take: 10,
      }),
      prisma.registration.groupBy({
        by: ["ticketTypeId"],
        where: { eventId: event.id, status: "CONFIRMED" },
        _count: { _all: true },
      }),
    ]);

  const participatingCompanies = companyGroups
    .map((c) => ({ name: c.company?.trim(), count: c._count._all }))
    .filter((c): c is { name: string; count: number } => Boolean(c.name));

  const ticketCountMap = new Map(
    ticketGroups.map((tg) => [tg.ticketTypeId, tg._count._all])
  );
  const ticketStats = event.ticketTypes.map((t) => {
    const sold = ticketCountMap.get(t.id) ?? 0;
    const pct = confirmed > 0 ? Math.round((sold / confirmed) * 100) : 0;
    return {
      id: t.id,
      name: t.name,
      sold,
      quota: t.quota,
      pct,
    };
  });

  const agendaItems = Array.isArray(event.agenda)
    ? (event.agenda as Array<{
        time?: string;
        title?: string;
        speaker?: string;
        description?: string;
      }>)
    : [];

  const sponsorsByTier = {
    DIAMOND: event.sponsors.filter((s) => s.tier === "DIAMOND"),
    GOLD: event.sponsors.filter((s) => s.tier === "GOLD"),
    SILVER: event.sponsors.filter((s) => s.tier === "SILVER"),
  };

  const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    event.venue.address
  )}&output=embed`;

  // JSON-LD Event structured data cho SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: event.startAt.toISOString(),
    endDate: event.endAt.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    image: event.coverImageUrl || "/images/hero-banner.jpg",
    location: {
      "@type": "Place",
      name: event.venue.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.venue.address,
      },
    },
  };

  const serializedTickets = event.ticketTypes.map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    price: Number(t.price ?? 0),
    currency: t.currency || "VND",
    benefits: t.benefits ?? [],
    quota: t.quota,
    saleStartAt: t.saleStartAt ? t.saleStartAt.toISOString() : null,
    saleEndAt: t.saleEndAt ? t.saleEndAt.toISOString() : null,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />

      {/* Cover Hero */}
      <section className="relative overflow-hidden bg-[#070B14] text-white">
        <img
          src={event.coverImageUrl || "/images/hero-banner.jpg"}
          alt={event.title}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#0B1221]/80 to-[#0B1221]/50" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-[#F3DFB6] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại danh sách sự kiện
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {isDeadlinePassed ? (
              <Badge variant="destructive">Đã hết hạn đăng ký</Badge>
            ) : remaining > 0 ? (
              <Badge variant="success">Còn {remaining} suất trống</Badge>
            ) : (
              <Badge variant="warning">
                Đã hết chỗ — Mở Danh sách chờ (Waitlist)
              </Badge>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal max-w-4xl leading-tight">
            {event.title}
          </h1>

          <div className="flex flex-wrap items-center justify-between gap-6 pt-2">
            <EventCountdown targetIso={event.startAt.toISOString()} />
            <EventShareCalendar
              eventId={event.id}
              title={event.title}
              startAt={event.startAt.toISOString()}
              endAt={event.endAt.toISOString()}
              location={`${event.venue.name}, ${event.venue.address}`}
              slug={event.slug}
            />
          </div>
        </div>
      </section>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-10">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Key Info + Progress Bar */}
            <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
              <CardContent className="p-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div className="flex items-start gap-3">
                    <Calendar className="h-5 w-5 text-[#9A7835] dark:text-[#D4AF6A] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Thời gian diễn ra
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {formatDateTime(event.startAt)} —{" "}
                        {formatDateTime(event.endAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-[#9A7835] dark:text-[#D4AF6A] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Hạn chót đăng ký
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {formatDateTime(event.registrationDeadline)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-[#9A7835] dark:text-[#D4AF6A] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {event.venue.name}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {event.venue.address}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="h-5 w-5 text-[#9A7835] dark:text-[#D4AF6A] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Tình trạng chỗ ngồi
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        Đã xác nhận {confirmed} / {event.capacity} suất ({fillPct}%)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress bar số chỗ còn lại */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Tiến độ đăng ký
                    </span>
                    <span className="font-semibold text-[#9A7835] dark:text-[#F3DFB6]">
                      {remaining > 0 ? `Còn ${remaining} chỗ` : "Đã đầy — Nhận Waitlist"}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B69049] to-[#E8D2A6] transition-all"
                      style={{ width: `${Math.max(fillPct, confirmed > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Executive Live Insights & Social Proof cho Khách tham dự */}
            <Card className="rounded-3xl overflow-hidden border-[#D4AF6A]/35 bg-gradient-to-br from-white via-[#FFFDF8] to-[#F8FAFC] dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="font-serif text-xl sm:text-2xl font-normal flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-[#9A7835] dark:text-[#D4AF6A]" />
                    Thống kê Trực tiếp &amp; Cộng đồng Tham dự
                  </CardTitle>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Dữ liệu thời gian thực
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* 4 chỉ số trực quan */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/60 hover:shadow-md">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Đã xác nhận
                    </p>
                    <p className="mt-1 font-serif text-2xl text-slate-900 dark:text-white">
                      {confirmed}
                      <span className="text-xs font-sans text-slate-400">/{event.capacity}</span>
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-md">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Doanh nghiệp
                    </p>
                    <p className="mt-1 font-serif text-2xl text-emerald-700 dark:text-emerald-400">
                      {participatingCompanies.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-md">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Danh sách chờ
                    </p>
                    <p className="mt-1 font-serif text-2xl text-amber-600 dark:text-amber-400">
                      {waitlistCount}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF6A] hover:shadow-md">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Đã Check-in
                    </p>
                    <p className="mt-1 font-serif text-2xl text-[#9A7835] dark:text-[#F3DFB6]">
                      {checkedInCount}
                    </p>
                  </div>
                </div>

                {/* Cơ cấu hạng vé trực tiếp */}
                {ticketStats.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Ticket className="h-3.5 w-3.5 text-[#9A7835] dark:text-[#D4AF6A]" />
                      Tình trạng đăng ký theo Hạng vé
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {ticketStats.map((t) => {
                        const quotaLeft =
                          t.quota !== null ? Math.max(0, t.quota - t.sold) : null;
                        return (
                          <div
                            key={t.id}
                            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-950/50 p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {t.name}
                              </span>
                              <span className="font-semibold text-[#9A7835] dark:text-[#F3DFB6]">
                                {t.sold} khách ({t.pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#D4AF6A]"
                                style={{ width: `${Math.max(t.pct, t.sold > 0 ? 6 : 0)}%` }}
                              />
                            </div>
                            {quotaLeft !== null && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {quotaLeft > 0
                                  ? `Còn ${quotaLeft} suất cho hạng vé này`
                                  : "Hạng vé này đã hết suất"}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Doanh nghiệp tiêu biểu đã đăng ký */}
                {participatingCompanies.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-[#9A7835] dark:text-[#D4AF6A]" />
                      Doanh nghiệp &amp; Tổ chức tiêu biểu đã đăng ký
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {participatingCompanies.slice(0, 8).map((c) => (
                        <span
                          key={c.name}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:border-[#D4AF6A] hover:text-[#9A7835] dark:hover:text-[#F3DFB6]"
                        >
                          <Building2 className="h-3 w-3 text-slate-400" />
                          <span>{c.name}</span>
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 text-[10px] font-bold text-slate-500 dark:text-slate-300">
                            {c.count}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cam kết trải nghiệm số */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    Vé QR bảo mật HMAC-SHA256
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-[#9A7835] dark:text-[#D4AF6A]" />
                    Cấp Chứng nhận Tham dự (PDF) sau Check-in
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Description */}
            <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-normal">
                  Giới thiệu sự kiện
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
                  {event.description}
                </p>
              </CardContent>
            </Card>

            {/* Agenda Timeline */}
            {agendaItems.length > 0 && (
              <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
                <CardHeader>
                  <CardTitle className="font-serif text-2xl font-normal">
                    Chương trình &amp; Lịch trình (Agenda)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="relative border-l-2 border-[#D4AF6A]/40 ml-3 space-y-6">
                    {agendaItems.map((item, idx) => (
                      <li key={idx} className="pl-6 relative">
                        <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-[#D4AF6A] bg-white dark:bg-slate-950" />
                        <span className="inline-block rounded-md bg-[#E8D2A6]/20 px-2.5 py-0.5 text-xs font-semibold text-[#8F6D2B] dark:text-[#F3DFB6]">
                          {item.time}
                        </span>
                        <h3 className="mt-1.5 font-semibold text-base text-slate-900 dark:text-white">
                          {item.title}
                        </h3>
                        {item.speaker && (
                          <p className="text-xs font-medium text-[#9A7835] dark:text-[#D4AF6A] mt-0.5">
                            Diễn giả: {item.speaker}
                          </p>
                        )}
                        {item.description && (
                          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                            {item.description}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )}

            {/* Speakers */}
            {event.speakers.length > 0 && (
              <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
                <CardHeader>
                  <CardTitle className="font-serif text-2xl font-normal">
                    Diễn giả &amp; Khách mời
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  {event.speakers.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
                    >
                      <div className="h-12 w-12 shrink-0 rounded-full border border-[#D4AF6A]/40 bg-slate-900 text-[#F3DFB6] flex items-center justify-center font-serif text-lg overflow-hidden">
                        {sp.avatarUrl ? (
                          <img
                            src={sp.avatarUrl}
                            alt={sp.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          sp.name.slice(0, 1)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 dark:text-white">
                          {sp.name}
                        </p>
                        <p className="text-xs text-[#9A7835] dark:text-[#D4AF6A] font-medium">
                          {sp.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sp.company}
                        </p>
                        {sp.bio && (
                          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {sp.bio}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Sponsors by Tier */}
            {event.sponsors.length > 0 && (
              <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
                <CardHeader>
                  <CardTitle className="font-serif text-2xl font-normal flex items-center gap-2">
                    <Award className="h-5 w-5 text-[#D4AF6A]" />
                    Nhà tài trợ &amp; Đối tác đồng hành
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {(
                    [
                      { key: "DIAMOND", label: "Tài trợ Kim cương" },
                      { key: "GOLD", label: "Tài trợ Vàng" },
                      { key: "SILVER", label: "Tài trợ Bạc" },
                    ] as const
                  ).map(({ key, label }) => {
                    const list = sponsorsByTier[key];
                    if (list.length === 0) return null;
                    return (
                      <div key={key} className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7835] dark:text-[#D4AF6A]">
                          {label}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {list.map((sp) => (
                            <div
                              key={sp.organization.id}
                              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200"
                            >
                              {sp.organization.name}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Venue + Map */}
            <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-normal">
                  Địa điểm &amp; Bản đồ chỉ đường
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {event.venue.name}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {event.venue.address}
                  </p>
                </div>

                {event.venue.amenities?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {event.venue.amenities.map((am) => (
                      <span
                        key={am}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs text-slate-600 dark:text-slate-300"
                      >
                        <Sparkles className="h-3 w-3 text-[#D4AF6A]" />
                        {am}
                      </span>
                    ))}
                  </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                  <iframe
                    title={`Bản đồ ${event.venue.name}`}
                    src={mapEmbedUrl}
                    className="h-64 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </CardContent>
            </Card>

            {/* FAQ */}
            <Card className="rounded-3xl dark:bg-slate-900 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-normal flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-[#D4AF6A]" />
                  Câu hỏi thường gặp (FAQ)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {FAQ_ITEMS.map((item, idx) => (
                  <details
                    key={idx}
                    className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
                  >
                    <summary className="cursor-pointer font-semibold text-sm text-slate-900 dark:text-white">
                      {item.q}
                    </summary>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.a}
                    </p>
                  </details>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Sticky Registration Sidebar (cuộn độc lập trên màn hình lớn) */}
          <div id="register-section" className="scroll-mt-24 lg:self-start lg:sticky lg:top-20">
            <Card className="lg:max-h-[calc(100vh-6rem)] lg:flex lg:flex-col rounded-3xl border-[#D4AF6A]/40 dark:bg-slate-900 shadow-xl overflow-hidden">
              <CardHeader className="shrink-0 border-b border-slate-100 dark:border-slate-800">
                <CardTitle className="font-serif text-2xl font-normal">
                  Đăng ký tham dự
                </CardTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nhận vé QR bảo mật ngay sau khi hoàn tất
                </p>
              </CardHeader>
              <CardContent className="pt-5 lg:overflow-y-auto lg:overscroll-contain">
                {isDeadlinePassed ? (
                  <p className="text-sm text-rose-600 dark:text-rose-400">
                    Thời gian đăng ký cho sự kiện này đã kết thúc.
                  </p>
                ) : (
                  <RegisterForm
                    eventId={event.id}
                    ticketTypes={serializedTickets}
                    disabled={isDeadlinePassed}
                    isFull={remaining === 0}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <PublicFooter />

      {/* Mobile Sticky Register CTA Bar */}
      {!isDeadlinePassed && (
        <div className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.12)]">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {remaining > 0
                  ? `Còn ${remaining} suất trống (${fillPct}%)`
                  : "Đã đầy — Mở Danh sách chờ"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Nhận vé QR bảo mật ngay lập tức
              </p>
            </div>
            <a
              href="#register-section"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-slate-950 dark:bg-gradient-to-r dark:from-[#D4AF6A] dark:to-[#E8D2A6] px-4 py-2.5 text-xs font-semibold text-[#F3DFB6] dark:text-slate-950 shadow-md"
            >
              {remaining > 0 ? "Đăng ký ngay" : "Vào danh sách chờ"}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
