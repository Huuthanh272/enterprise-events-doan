import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { duplicateEvent } from "@/services/event.service";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requirePermission("event:create");
    const cloned = await duplicateEvent(id, user);
    return NextResponse.json(cloned, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
