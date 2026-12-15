import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth";
import { ServiceError } from "@/services/event.service";

export function handleApiError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message || "Dữ liệu không hợp lệ",
        details: error.issues,
      },
      { status: 400 }
    );
  }
  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "Đã xảy ra lỗi hệ thống" },
    { status: 500 }
  );
}
