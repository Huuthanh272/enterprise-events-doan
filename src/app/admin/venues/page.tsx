"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  MapPin,
  Users,
  Pencil,
  Map,
  Sparkles,
  CalendarDays,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { CoverImageUploader } from "@/components/cover-image-uploader";
import { useToast } from "@/components/ui/toast";

interface VenueItem {
  id: string;
  name: string;
  address: string;
  capacity: number;
  imageUrl?: string | null;
  mapUrl?: string | null;
  amenities: string[];
  _count?: { events: number };
}

const PRESET_AMENITIES = [
  "Wifi tốc độ cao",
  "Màn hình LED / Máy chiếu 4K",
  "Âm thanh hội trường",
  "Bãi đỗ xe VIP",
  "Khu vực Teabreak",
  "Phòng chờ Diễn giả",
];

export default function AdminVenuesPage() {
  const { toast } = useToast();
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [capacity, setCapacity] = useState("200");
  const [imageUrl, setImageUrl] = useState("");
  const [amenitiesText, setAmenitiesText] = useState(
    "Wifi tốc độ cao, Âm thanh hội trường, Khu vực Teabreak"
  );
  const [saving, setSaving] = useState(false);

  const [openMapId, setOpenMapId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VenueItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadVenues() {
    setLoading(true);
    try {
      const res = await fetch("/api/venues");
      if (res.ok) setVenues(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVenues();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setAddress("");
    setCapacity("200");
    setImageUrl("");
    setAmenitiesText("Wifi tốc độ cao, Âm thanh hội trường, Khu vực Teabreak");
  }

  function startEdit(v: VenueItem) {
    setEditingId(v.id);
    setName(v.name);
    setAddress(v.address);
    setCapacity(String(v.capacity));
    setImageUrl(v.imageUrl || "");
    setAmenitiesText((v.amenities || []).join(", "));
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const amenities = amenitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const url = editingId ? `/api/venues/${editingId}` : "/api/venues";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          address,
          capacity: Number(capacity),
          imageUrl: imageUrl || null,
          amenities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          type: "error",
          title: "Lưu địa điểm thất bại",
          description: data.error,
        });
        return;
      }

      toast({
        type: "success",
        title: editingId ? "Đã cập nhật địa điểm" : "Đã thêm địa điểm mới",
        description: data.name,
      });
      resetForm();
      setShowForm(false);
      loadVenues();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/venues/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          type: "error",
          title: "Không thể xóa địa điểm",
          description: data.error,
        });
      } else {
        toast({
          type: "success",
          title: "Đã xóa địa điểm",
          description: deleteTarget.name,
        });
        loadVenues();
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <MapPin className="h-6 w-6 text-[#D4AF6A]" />
            Quản lý Địa điểm
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Quản lý hội trường, hình ảnh, tiện ích và bản đồ chỉ đường Google Maps
          </p>
        </div>

        <Button
          onClick={() => {
            if (showForm) {
              resetForm();
              setShowForm(false);
            } else {
              setShowForm(true);
            }
          }}
          className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold hover:brightness-105"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Đóng biểu mẫu" : "Thêm địa điểm"}
        </Button>
      </div>

      {showForm && (
        <Card className="rounded-3xl border-[#D4AF6A]/35">
          <CardHeader>
            <CardTitle>
              {editingId ? "Chỉnh sửa Địa điểm" : "Thêm Địa điểm Mới"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Tên địa điểm *
                  </label>
                  <Input
                    placeholder="VD: GEM Center - Hội trường Grand"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Địa chỉ (dùng để nhúng Google Maps) *
                  </label>
                  <Input
                    placeholder="08 Nguyễn Bỉnh Khiêm, Quận 1, TP.HCM"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Sức chứa tối đa *
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Ảnh địa điểm (16:9)
                </label>
                <CoverImageUploader value={imageUrl} onChange={setImageUrl} />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  Tiện ích (phân cách bằng dấu phẩy)
                </label>
                <Input
                  value={amenitiesText}
                  onChange={(e) => setAmenitiesText(e.target.value)}
                  placeholder="Wifi tốc độ cao, Máy chiếu 4K, Bãi đỗ xe VIP..."
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_AMENITIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        const current = amenitiesText
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        if (!current.includes(item)) {
                          setAmenitiesText([...current, item].join(", "));
                        }
                      }}
                      className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300 hover:border-[#D4AF6A] hover:text-[#F3DFB6] cursor-pointer"
                    >
                      + {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold"
                >
                  {saving
                    ? "Đang lưu..."
                    : editingId
                    ? "Cập nhật địa điểm"
                    : "Lưu địa điểm"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : venues.length === 0 ? (
        <EmptyState
          title="Chưa có địa điểm tổ chức nào"
          description="Thêm hội trường, trung tâm hội nghị hoặc không gian tổ chức sự kiện kèm tiện ích và bản đồ chỉ đường."
          action={
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold"
            >
              <Plus className="h-4 w-4" />
              Thêm địa điểm đầu tiên
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {venues.map((v) => {
            const eventCount = v._count?.events ?? 0;
            const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(
              v.address
            )}&output=embed`;

            return (
              <Card
                key={v.id}
                className="overflow-hidden rounded-3xl border-slate-800 bg-slate-900/80"
              >
                {v.imageUrl && (
                  <div className="aspect-video w-full max-h-44 overflow-hidden border-b border-slate-800 bg-slate-950">
                    <img
                      src={v.imageUrl}
                      alt={v.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="font-semibold text-lg text-white">
                        {v.name}
                      </h3>
                      <p className="text-xs text-slate-400 flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#D4AF6A] shrink-0 mt-0.5" />
                        <span>{v.address}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(v)}
                        title="Chỉnh sửa"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={eventCount > 0}
                        onClick={() => setDeleteTarget(v)}
                        title={
                          eventCount > 0
                            ? `Không thể xóa vì đang có ${eventCount} sự kiện liên kết`
                            : "Xóa địa điểm"
                        }
                      >
                        <Trash2
                          className={`h-4 w-4 ${
                            eventCount > 0 ? "text-slate-600" : "text-rose-400"
                          }`}
                        />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="outline" className="gap-1">
                      <Users className="h-3 w-3 text-[#D4AF6A]" />
                      Sức chứa: {v.capacity}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <CalendarDays className="h-3 w-3 text-emerald-400" />
                      {eventCount} sự kiện
                    </Badge>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMapId(openMapId === v.id ? null : v.id)
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#D4AF6A]/40 bg-[#E8D2A6]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#F3DFB6] hover:bg-[#E8D2A6]/20 cursor-pointer"
                    >
                      <Map className="h-3 w-3" />
                      {openMapId === v.id ? "Ẩn bản đồ" : "Xem Google Maps"}
                    </button>
                  </div>

                  {v.amenities?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {v.amenities.map((am) => (
                        <span
                          key={am}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          <Sparkles className="h-2.5 w-2.5 text-[#D4AF6A]" />
                          {am}
                        </span>
                      ))}
                    </div>
                  )}

                  {openMapId === v.id && (
                    <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
                      <iframe
                        title={`Bản đồ ${v.name}`}
                        src={mapSrc}
                        className="h-48 w-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa địa điểm"
        description={`Bạn có chắc muốn xóa địa điểm "${deleteTarget?.name}" khỏi hệ thống?`}
        confirmLabel="Xóa địa điểm"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
