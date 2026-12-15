import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { exportEventRegistrations } from "@/services/report.service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requirePermission("registration:export");
    const formatParam = req.nextUrl.searchParams.get("format");
    const format = formatParam === "csv" ? "csv" : "xlsx";

    const { buffer, contentType, filename } = await exportEventRegistrations(
      id,
      format,
      user
    );

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
