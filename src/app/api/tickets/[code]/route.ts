import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { generateQrDataUrl } from "@/lib/qr";
import { getRegistrationByCode } from "@/services/registration.service";
import { ServiceError } from "@/services/event.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const reg = await getRegistrationByCode(code);

    if (!reg) {
      throw new ServiceError("Không tìm thấy thông tin vé", 404);
    }

    const qrDataUrl =
      reg.status === "CONFIRMED" ? await generateQrDataUrl(reg.code) : null;

    return NextResponse.json({
      id: reg.id,
      code: reg.code,
      status: reg.status,
      fullName: reg.fullName,
      email: reg.email,
      company: reg.company,
      jobTitle: reg.jobTitle,
      waitlistPosition: reg.waitlistPosition,
      qrDataUrl,
      event: {
        id: reg.event.id,
        title: reg.event.title,
        startAt: reg.event.startAt.toISOString(),
        venue: {
          name: reg.event.venue.name,
          address: reg.event.venue.address,
        },
      },
      ticketType: {
        name: reg.ticketType.name,
      },
      checkIn: reg.checkIn
        ? {
            checkedAt: reg.checkIn.checkedAt.toISOString(),
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
