import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { getEventByIdForUser } from "@/services/event.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requirePermission("registration:view");
    await getEventByIdForUser(id, user);

    const registrations = await prisma.registration.findMany({
      where: { eventId: id },
      orderBy: { createdAt: "desc" },
      include: {
        ticketType: { select: { id: true, name: true } },
        checkIn: {
          select: {
            id: true,
            checkedAt: true,
            staff: { select: { name: true } },
          },
        },
      },
    });

    return NextResponse.json(registrations);
  } catch (error) {
    return handleApiError(error);
  }
}
