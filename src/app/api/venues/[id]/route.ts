import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { venueSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("venue:update");
    const { id } = await params;
    const body = await req.json();
    const parsed = venueSchema.partial().parse(body);

    const venue = await prisma.venue.update({
      where: { id },
      data: {
        name: parsed.name,
        address: parsed.address,
        capacity: parsed.capacity,
        imageUrl: parsed.imageUrl !== undefined ? parsed.imageUrl : undefined,
        mapUrl: parsed.mapUrl !== undefined ? parsed.mapUrl : undefined,
        amenities: parsed.amenities !== undefined ? parsed.amenities : undefined,
      },
      include: {
        _count: { select: { events: true } },
      },
    });

    await logAudit({
      userId: user.id,
      action: "UPDATE_VENUE",
      entity: "Venue",
      entityId: id,
      meta: { name: venue.name },
    });

    return NextResponse.json(venue);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("venue:delete");
    const { id } = await params;

    const eventCount = await prisma.event.count({
      where: { venueId: id },
    });

    if (eventCount > 0) {
      return NextResponse.json(
        {
          error: `Không thể xóa địa điểm này vì đang có ${eventCount} sự kiện liên kết. Vui lòng chuyển địa điểm cho các sự kiện trước.`,
        },
        { status: 409 }
      );
    }

    await prisma.venue.delete({ where: { id } });

    await logAudit({
      userId: user.id,
      action: "DELETE_VENUE",
      entity: "Venue",
      entityId: id,
    });

    return NextResponse.json({ message: "Đã xóa địa điểm" });
  } catch (error) {
    return handleApiError(error);
  }
}
