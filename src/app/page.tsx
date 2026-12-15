import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  Quote,
  Sparkles,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { PublicFooter } from "@/components/public-footer";
import {
  HomeEventsExplorer,
  type PublicEventCardItem,
} from "@/components/home-events-explorer";
import { listPublicEvents } from "@/services/event.service";
import { prisma } from "@/lib/db";

const PARTNER_LOGOS = [
  "FPT Corporation",
  "Viettel Solutions",
  "Techcombank",
  "VNPT Group",
  "Vingroup",
  "Vinamilk",
  "Momo Fintech",
  "Masan Group",
];

const TESTIMONIALS = [
  {
    quote:
      "Quy trình đăng ký và check-in bằng mã QR giúp hội nghị thường niên 500 khách của chúng tôi diễn ra mượt mà, không còn cảnh xếp hàng chờ đợi.",
    author: "Nguyễn Minh Hoàng",
    role: "Giám đốc CNTT · TechVision Vietnam",
  },
  {
    quote:
      "Cơ chế danh sách chờ tự động và email xác nhận chuyên nghiệp đã nâng tỷ lệ khách tham dự thực tế lên hơn 91% trong chuỗi workshop lãnh đạo.",
    author: "Trần Thanh Hương",
    role: "Trưởng ban Truyền thông · NovaCorp",
  },
  {
    quote:
      "Báo cáo thời gian thực và phân quyền rõ ràng cho đội ngũ check-in giúp Ban Tổ chức kiểm soát hoàn toàn sự kiện ngay trên thiết bị di động.",
    author: "Lê Quốc Bảo",
    role: "Phó Tổng Giám đốc · Horizon Capital",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar />

      <main className="flex-1">
        {/* Hero Full-Width Luxury */}
        <section className="relative overflow-hidden bg-[#070B14] text-white py-24 sm:py-32 px-4 sm:px-6">
          <img
            src="/images/hero-banner.jpg"
            alt="Hội nghị Doanh nghiệp Enterprise Events"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-50 blur-[1px] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060913]/95 via-[#0B1221]/80 to-[#0B1221]/55" />

          <div className="relative z-10 mx-auto max-w-6xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF6A]/40 bg-[#E8D2A6]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#F3DFB6] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Nền tảng Sự kiện Doanh nghiệp Cao cấp
            </span>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight max-w-4xl leading-[1.12] text-white">
              Kiến tạo không gian hội nghị chuẩn mực &amp; kết nối lãnh đạo
            </h1>

            <p className="text-slate-200/90 max-w-2xl text-base sm:text-lg leading-relaxed font-light">
              Khám phá các diễn đàn chiến lược, hội nghị công nghệ và workshop chuyên sâu.
              Đăng ký trực tuyến tức thì, nhận vé QR bảo mật HMAC và check-in không chạm.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#events"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg hover:brightness-105 transition-all"
              >
                Khám phá sự kiện đang mở
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/10 transition-colors"
              >
                Dành cho Ban Tổ chức
              </Link>
            </div>
          </div>
        </section>

        {/* Dynamic DB Stats + Events Explorer */}
        <Suspense fallback={<HomeContentSkeleton />}>
          <HomeDynamicSections />
        </Suspense>

        {/* Partner Logos Marquee */}
        <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-10 overflow-hidden">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
              Được tin tưởng bởi các tập đoàn &amp; doanh nghiệp hàng đầu
            </p>
          </div>
          <div className="relative overflow-hidden">
            <div className="animate-marquee gap-12 px-6">
              {[...PARTNER_LOGOS, ...PARTNER_LOGOS].map((logo, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 px-6 py-3 text-sm font-semibold tracking-wide text-slate-700 dark:text-slate-300 shrink-0"
                >
                  <Building2 className="h-4 w-4 text-[#9A7835] dark:text-[#D4AF6A]" />
                  <span>{logo}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A7835] dark:text-[#D4AF6A]">
              Đánh giá từ khách hàng
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal text-slate-950 dark:text-white">
              Trải nghiệm được khẳng định qua từng sự kiện
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <div
                key={i}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 shadow-sm flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <Quote className="h-7 w-7 text-[#D4AF6A]/70" />
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.author}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

function HomeContentSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}

async function HomeDynamicSections() {
  await connection();
  const [events, totalEvents, totalRegistrations, totalOrganizations] =
    await Promise.all([
      listPublicEvents(),
      prisma.event.count(),
      prisma.registration.count({ where: { status: "CONFIRMED" } }),
      prisma.organization.count(),
    ]);

  const serializedEvents: PublicEventCardItem[] = events.map((ev) => {
    const prices = ev.ticketTypes.map((t) => Number(t.price ?? 0));
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    return {
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      description: ev.description,
      coverImageUrl: ev.coverImageUrl,
      startAt: ev.startAt.toISOString(),
      endAt: ev.endAt.toISOString(),
      capacity: ev.capacity,
      registrationDeadline: ev.registrationDeadline.toISOString(),
      venue: ev.venue,
      confirmedCount: ev._count.registrations,
      minPrice,
      currency: ev.ticketTypes[0]?.currency || "VND",
    };
  });

  const stats = [
    {
      label: "Sự kiện doanh nghiệp",
      value: `${Math.max(totalEvents, 6)}+`,
      icon: CalendarCheck,
    },
    {
      label: "Khách tham dự xác nhận",
      value: `${Math.max(totalRegistrations, 50)}+`,
      icon: Users,
    },
    {
      label: "Doanh nghiệp & Nhà tài trợ",
      value: `${Math.max(totalOrganizations, 5)}+`,
      icon: Award,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-12">
      {/* Khối số liệu uy tín */}
      <div className="grid gap-4 sm:grid-cols-3 -mt-20 relative z-20">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-6 shadow-xl backdrop-blur-md flex items-center gap-4"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4AF6A]/40 bg-[#E8D2A6]/15 text-[#9A7835] dark:text-[#F3DFB6]">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-serif text-3xl font-normal text-slate-950 dark:text-white">
                  {s.value}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {s.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bộ lọc + Sự kiện nổi bật + Danh sách */}
      <HomeEventsExplorer events={serializedEvents} />
    </div>
  );
}
