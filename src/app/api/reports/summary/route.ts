import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { getExecutiveDashboard } from "@/services/report.service";

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermission("dashboard:view");
    const sp = req.nextUrl.searchParams;
    const rangeParam = sp.get("range");
    const range =
      rangeParam === "7d" ||
      rangeParam === "30d" ||
      rangeParam === "90d" ||
      rangeParam === "all"
        ? rangeParam
        : "30d";

    const summary = await getExecutiveDashboard(user, {
      range,
      eventId: sp.get("eventId") || undefined,
      organizerId: sp.get("organizerId") || undefined,
    });
    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
