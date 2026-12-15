import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { undoCheckIn } from "@/services/checkin.service";

const undoSchema = z.object({
  registrationId: z.string().min(1, "Thiếu registrationId"),
  reason: z.string().trim().min(3, "Vui lòng nhập lý do hoàn tác (tối thiểu 3 ký tự)"),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("event:update");
    const body = await req.json();
    const { registrationId, reason } = undoSchema.parse(body);
    const result = await undoCheckIn(registrationId, reason, user);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
