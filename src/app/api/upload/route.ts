import path from "path";
import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

export async function POST(req: NextRequest) {
  try {
    await requirePermission("event:create");

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp ảnh để tải lên" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh định dạng JPG, PNG, WebP hoặc AVIF" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Dung lượng ảnh tối đa là 5MB" },
        { status: 400 }
      );
    }

    const uploadDir =
      process.env.UPLOAD_DIR ||
      path.join(process.cwd(), "public", "uploads");
    const publicPrefix = process.env.UPLOAD_PUBLIC_URL_PREFIX || "/uploads";

    await mkdir(uploadDir, { recursive: true });

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const targetPath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(targetPath, buffer);

    const url = `${publicPrefix.replace(/\/$/, "")}/${filename}`;
    return NextResponse.json({ url, filename, size: file.size }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
