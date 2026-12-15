import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { searchCheckInAttendees } from "@/services/checkin.service";

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermission("checkin:perform");
    const eventId = req.nextUrl.searchParams.get("eventId");
    const q = req.nextUrl.searchParams.get("q") || "";
    if (!eventId) {
      return NextResponse.json(
        { error: "Thiếu tham số eventId" },
        { status: 400 }
      );
    }
    const results = await searchCheckInAttendees(eventId, q, user);
    return NextResponse.json(results);
  } catch (error) {
    return handleApiError(error);
  }
}
