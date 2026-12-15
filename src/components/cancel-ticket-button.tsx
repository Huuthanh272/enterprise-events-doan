"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function CancelTicketButton({
  code,
  onCancelled,
}: {
  code: string;
  onCancelled?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel() {
    if (!confirm("Bạn có chắc chắn muốn hủy đăng ký vé này không?")) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/registrations/${code}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể hủy đăng ký");
        setLoading(false);
        return;
      }
      router.refresh();
      onCancelled?.();
    } catch {
      setError("Lỗi kết nối máy chủ");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-red-600">{error}</p>}
      <Button
        variant="destructive"
        className="w-full"
        onClick={handleCancel}
        disabled={loading}
      >
        {loading ? "Đang hủy..." : "Hủy đăng ký"}
      </Button>
    </div>
  );
}
