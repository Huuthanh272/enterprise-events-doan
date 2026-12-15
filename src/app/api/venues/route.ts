import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { venueSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function GET() {
  try {
    await requirePermission("venue:view");
    const venues = await prisma.venue.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { events: true },
        },
      },
    });
    return NextResponse.json(venues);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("venue:create");
    const body = await req.json();
    const parsed = venueSchema.parse(body);

    const venue = await prisma.venue.create({
      data: {
        name: parsed.name,
        address: parsed.address,
        capacity: parsed.capacity,
        imageUrl: parsed.imageUrl ?? null,
        mapUrl: parsed.mapUrl ?? null,
        amenities: parsed.amenities ?? [],
      },
      include: {
        _count: { select: { events: true } },
      },
    });

    await logAudit({
      userId: user.id,
      action: "CREATE_VENUE",
      entity: "Venue",
      entityId: venue.id,
      meta: { name: venue.name },
    });

    return NextResponse.json(venue, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
