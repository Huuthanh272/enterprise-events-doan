import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { speakerSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { logAudit } from "@/services/audit.service";

export async function GET() {
  try {
    await requirePermission("event:list_admin");
    const speakers = await prisma.speaker.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        title: true,
        company: true,
        avatarUrl: true,
        bio: true,
      },
    });
    return NextResponse.json(speakers);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("event:create");
    const body = await req.json();
    const parsed = speakerSchema.parse(body);

    const speaker = await prisma.speaker.create({
      data: {
        name: parsed.name,
        title: parsed.title,
        company: parsed.company,
        avatarUrl: parsed.avatarUrl ?? null,
        bio: parsed.bio ?? null,
      },
    });

    await logAudit({
      userId: user.id,
      action: "CREATE_SPEAKER",
      entity: "Speaker",
      entityId: speaker.id,
      meta: { name: speaker.name, company: speaker.company },
    });

    return NextResponse.json(speaker, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
