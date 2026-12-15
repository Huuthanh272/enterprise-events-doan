import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { getCheckInStats } from "@/services/checkin.service";

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermission("checkin:perform");
    const eventId = req.nextUrl.searchParams.get("eventId");
    if (!eventId) {
      return NextResponse.json(
        { error: "Thiếu tham số eventId" },
        { status: 400 }
      );
    }
    const stats = await getCheckInStats(eventId, user);
    return NextResponse.json(stats);
  } catch (error) {
    return handleApiError(error);
  }
}
