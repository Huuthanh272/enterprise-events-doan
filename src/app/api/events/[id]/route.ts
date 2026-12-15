import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { updateEventSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import {
  cancelEvent,
  getEventByIdForUser,
  updateEvent,
} from "@/services/event.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requirePermission("event:view");
    const event = await getEventByIdForUser(id, user);
    return NextResponse.json(event);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requirePermission("event:update");
    const body = await req.json();
    const parsed = updateEventSchema.parse(body);
    const updated = await updateEvent(id, parsed, user);
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requirePermission("event:cancel");
    const cancelled = await cancelEvent(id, user);
    return NextResponse.json(cancelled);
  } catch (error) {
    return handleApiError(error);
  }
}
