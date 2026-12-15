"use client";

import { useRef, useState } from "react";
import { Upload, Crop, X, Loader2, ImageIcon, Check } from "lucide-react";

export function CoverImageUploader({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn tệp hình ảnh hợp lệ");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Dung lượng ảnh tối đa 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setRawImage(reader.result as string);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    };
    reader.readAsDataURL(file);
  }

  async function handleCropAndUpload() {
    if (!rawImage) return;
    setUploading(true);
    setError(null);

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Không thể đọc ảnh"));
        img.src = rawImage;
      });

      // Render ảnh tỷ lệ 16:9 chuẩn (1280x720)
      const targetW = 1280;
      const targetH = 720;
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Trình duyệt không hỗ trợ Canvas");

      const baseScale = Math.max(targetW / img.width, targetH / img.height);
      const drawW = img.width * baseScale * zoom;
      const drawH = img.height * baseScale * zoom;
      const maxShiftX = Math.max(0, (drawW - targetW) / 2);
      const maxShiftY = Math.max(0, (drawH - targetH) / 2);

      const dx = (targetW - drawW) / 2 + (offsetX / 100) * maxShiftX;
      const dy = (targetH - drawH) / 2 + (offsetY / 100) * maxShiftY;

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
      );
      if (!blob) throw new Error("Không thể xuất ảnh đã cắt");

      const formData = new FormData();
      formData.append("file", new File([blob], "cover-16x9.jpg", { type: "image/jpeg" }));

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Tải ảnh lên thất bại");
      }

      onChange(data.url);
      setRawImage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tải ảnh lên");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF6A]/45 bg-[#E8D2A6]/15 px-3.5 py-2 text-xs font-medium text-[#F3DFB6] hover:bg-[#E8D2A6]/25 transition-colors cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" />
          Tải ảnh lên & Crop 16:9
        </button>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Hoặc dán URL ảnh bìa (https://... hoặc /uploads/...)"
          className="flex-1 min-w-[220px] h-9 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs text-white placeholder:text-slate-400 focus:border-[#D4AF6A] focus:outline-none"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-rose-400 cursor-pointer"
            title="Xóa ảnh bìa"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* Interactive 16:9 Cropper */}
      {rawImage && (
        <div className="rounded-2xl border border-[#D4AF6A]/40 bg-slate-950/90 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3DFB6]">
              <Crop className="h-3.5 w-3.5" />
              Căn chỉnh khung ảnh tỷ lệ 16:9
            </span>
            <button
              type="button"
              onClick={() => setRawImage(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Hủy
            </button>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
            <img
              src={rawImage}
              alt="Xem trước crop 16:9"
              className="h-full w-full object-cover transition-transform duration-75"
              style={{
                transform: `scale(${zoom}) translate(${offsetX * 0.25}%, ${offsetY * 0.25}%)`,
              }}
            />
            <div className="pointer-events-none absolute inset-0 border-2 border-[#E2C58A]/40 rounded-xl" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-xs text-slate-300">
            <label className="space-y-1">
              <span>Thu phóng: {Math.round(zoom * 100)}%</span>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#D4AF6A]"
              />
            </label>
            <label className="space-y-1">
              <span>Dịch ngang: {offsetX}%</span>
              <input
                type="range"
                min={-100}
                max={100}
                step={2}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full accent-[#D4AF6A]"
              />
            </label>
            <label className="space-y-1">
              <span>Dịch dọc: {offsetY}%</span>
              <input
                type="range"
                min={-100}
                max={100}
                step={2}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="w-full accent-[#D4AF6A]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCropAndUpload}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-105 cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang tải lên...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Cắt 16:9 & Lưu ảnh
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Saved Cover Preview */}
      {!rawImage && value && (
        <div className="relative aspect-video w-full max-w-lg overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
          <img
            src={value}
            alt="Ảnh bìa sự kiện"
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-2 right-2 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-[#F3DFB6] border border-[#D4AF6A]/30">
            16:9 Cover
          </span>
        </div>
      )}

      {!rawImage && !value && (
        <div className="flex aspect-video w-full max-w-lg flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40 text-slate-400">
          <ImageIcon className="h-8 w-8 mb-2 opacity-60" />
          <p className="text-xs">Chưa có ảnh bìa (khuyến nghị tỷ lệ 16:9)</p>
        </div>
      )}
    </div>
  );
}
