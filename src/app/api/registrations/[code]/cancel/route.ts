import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { cancelRegistrationByCode } from "@/services/registration.service";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const { cancelled } = await cancelRegistrationByCode(code);
    return NextResponse.json({
      message: "Hủy đăng ký thành công",
      status: cancelled.status,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
