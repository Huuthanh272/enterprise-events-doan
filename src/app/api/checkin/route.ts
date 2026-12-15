import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import {
  CheckInDuplicateError,
  performCheckIn,
} from "@/services/checkin.service";

const checkInBodySchema = z.object({
  code: z.string().min(6, "Mã vé không hợp lệ"),
  eventId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("checkin:perform");
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await checkRateLimitAsync(`checkin:${user.id}:${ip}`, 60, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Tốc độ quét quá nhanh. Vui lòng thử lại sau giây lát." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const { code, eventId } = checkInBodySchema.parse(body);
    const result = await performCheckIn(code, user, eventId);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CheckInDuplicateError) {
      return NextResponse.json(
        {
          error: error.message,
          statusCode: "ALREADY_CHECKED_IN",
          registration: error.registration,
        },
        { status: 409 }
      );
    }
    return handleApiError(error);
  }
}
