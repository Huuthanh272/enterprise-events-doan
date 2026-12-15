import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { send24hReminderEmails } from "@/services/registration.service";

export async function POST(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get("authorization");

    const authorizedBySecret =
      Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

    if (!authorizedBySecret) {
      await requirePermission("audit:view");
    }

    const result = await send24hReminderEmails();
    return NextResponse.json({
      message: "Đã hoàn tất gửi email nhắc lịch trước 24 giờ",
      ...result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
