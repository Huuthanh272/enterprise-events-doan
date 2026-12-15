import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`ticket-lookup:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Bạn đang tra cứu quá nhanh. Vui lòng thử lại sau 1 phút." },
      { status: 429 }
    );
  }

  const raw = (req.nextUrl.searchParams.get("q") || "").trim();
  if (raw.length < 4) {
    return NextResponse.json(
      { error: "Vui lòng nhập đầy đủ Email đã đăng ký hoặc Mã vé QR." },
      { status: 400 }
    );
  }

  const isEmail = raw.includes("@");

  const rows = await prisma.registration.findMany({
    where: isEmail
      ? { email: { equals: raw, mode: "insensitive" } }
      : { code: { equals: raw.toUpperCase(), mode: "insensitive" } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      code: true,
      fullName: true,
      status: true,
      checkedInAt: true,
      ticketType: { select: { name: true } },
      event: {
        select: {
          title: true,
          startAt: true,
          venue: { select: { name: true } },
        },
      },
    },
  });

  return NextResponse.json({
    tickets: rows.map((r) => ({
      code: r.code,
      fullName: r.fullName,
      status: r.status,
      checkedInAt: r.checkedInAt ? r.checkedInAt.toISOString() : null,
      ticketName: r.ticketType?.name ?? "Vé Tiêu chuẩn",
      eventTitle: r.event.title,
      eventStartAt: r.event.startAt.toISOString(),
      venueName: r.event.venue.name,
    })),
  });
}
