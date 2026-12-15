import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import {
  exportAuditLogsCsv,
  queryAuditLogs,
} from "@/services/audit.service";

export async function GET(req: NextRequest) {
  try {
    await requirePermission("audit:view");
    const sp = req.nextUrl.searchParams;
    const filters = {
      userId: sp.get("userId") || undefined,
      action: sp.get("action") || undefined,
      entity: sp.get("entity") || undefined,
      from: sp.get("from") || undefined,
      to: sp.get("to") || undefined,
      page: Number(sp.get("page") || 1),
      pageSize: Number(sp.get("pageSize") || 20),
    };

    if (sp.get("format") === "csv") {
      const csv = await exportAuditLogsCsv(filters);
      return new NextResponse(Buffer.from(csv, "utf-8"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="audit-logs-${Date.now()}.csv"`,
        },
      });
    }

    const result = await queryAuditLogs(filters);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
