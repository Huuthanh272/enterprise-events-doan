import { NextRequest, NextResponse } from "next/server";
import { registerEventSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { registerForEvent } from "@/services/registration.service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = await checkRateLimitAsync(`register:${ip}:${id}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau 1 phút." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerEventSchema.parse(body);

    // Chống spam honeypot: trường ẩn `website` phải rỗng
    if (parsed.website && parsed.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Yêu cầu không hợp lệ." },
        { status: 400 }
      );
    }

    if (parsed.consentAccepted === false) {
      return NextResponse.json(
        {
          error:
            "Vui lòng đồng ý với điều khoản và chính sách xử lý dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP).",
        },
        { status: 400 }
      );
    }

    const registration = await registerForEvent(id, parsed);

    return NextResponse.json(
      {
        id: registration.id,
        status: registration.status,
        code: registration.code,
        fullName: registration.fullName,
        ticketType: registration.ticketType.name,
        waitlistPosition: registration.waitlistPosition,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
