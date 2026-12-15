import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requirePermission } from "@/lib/auth";
import { createEventSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";
import {
  createEvent,
  listAdminEvents,
  listAdminEventsPaginated,
  listPublicEvents,
} from "@/services/event.service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const scope = sp.get("scope");

    if (scope === "admin") {
      const user = await requirePermission("event:list_admin");
      const paginated = sp.get("paginated") === "true" || sp.has("page");

      if (paginated) {
        const result = await listAdminEventsPaginated(user, {
          search: sp.get("search") || undefined,
          status: sp.get("status") || undefined,
          sortBy: sp.get("sortBy") || undefined,
          sortOrder: sp.get("sortOrder") === "asc" ? "asc" : "desc",
          page: Number(sp.get("page") || 1),
          pageSize: Number(sp.get("pageSize") || 10),
        });
        return NextResponse.json(result);
      }

      const events = await listAdminEvents(user);
      return NextResponse.json(events);
    }

    const user = await getCurrentUser();
    if (user && scope === "manage") {
      const events = await listAdminEvents(user);
      return NextResponse.json(events);
    }

    const events = await listPublicEvents();
    return NextResponse.json(events);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("event:create");
    const body = await req.json();
    const parsed = createEventSchema.parse(body);
    const event = await createEvent(parsed, user);
    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
