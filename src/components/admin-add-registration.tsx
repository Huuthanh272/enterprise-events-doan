"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TicketTypeOption {
  id: string;
  name: string;
  quota: number;
}

export function AdminAddRegistration({
  eventId,
  eventStatus,
  ticketTypes,
}: {
  eventId: string;
  eventStatus: string;
  ticketTypes: TicketTypeOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [ticketTypeId, setTicketTypeId] = useState(ticketTypes[0]?.id || "");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/events/${eventId}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketTypeId,
          fullName,
          email,
          phone,
          company,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể đăng ký");
        setLoading(false);
        return;
      }

      setSuccess(
        `Đã đăng ký thành công cho ${data.fullName} (Trạng thái: ${data.status})`
      );
      setFullName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setOpen(false);
      router.refresh();
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setOpen(!open)} size="sm">
          <UserPlus className="h-4 w-4" />
          {open ? "Đóng form đăng ký" : "Đăng ký tham dự"}
        </Button>
        {success && (
          <span className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            {success}
          </span>
        )}
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Thêm đăng ký mới</CardTitle>
          </CardHeader>
          <CardContent>
            {eventStatus !== "PUBLISHED" ? (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                Sự kiện hiện đang ở trạng thái <strong>{eventStatus}</strong>. Vui lòng{" "}
                <strong>Xuất bản (PUBLISHED)</strong> sự kiện ở trang Quản lý Sự kiện trước khi nhận đăng ký.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
                {error && (
                  <div className="sm:col-span-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Loại vé
                  </label>
                  <select
                    value={ticketTypeId}
                    onChange={(e) => setTicketTypeId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    required
                  >
                    {ticketTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Số lượng: {t.quota})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Họ và tên *
                  </label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Email *
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="khach@congty.vn"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Số điện thoại *
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901234567"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Công ty / Tổ chức *
                  </label>
                  <Input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Công ty Cổ phần ABC"
                    required
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" disabled={loading}>
                    {loading ? "Đang xử lý..." : "Xác nhận Đăng ký"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
