import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { bulkEventActionSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import { bulkEventAction } from "@/services/event.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("event:update");
    const body = await req.json();
    const { ids, action } = bulkEventActionSchema.parse(body);
    const result = await bulkEventAction(ids, action, user);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
