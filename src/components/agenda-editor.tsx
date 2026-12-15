"use client";

import { useState } from "react";
import { GripVertical, Plus, Trash2, Clock, ArrowUp, ArrowDown } from "lucide-react";

export interface AgendaItemDraft {
  id: string;
  time: string;
  title: string;
  speaker: string;
  description: string;
}

export function AgendaEditor({
  items,
  onChange,
}: {
  items: AgendaItemDraft[];
  onChange: (next: AgendaItemDraft[]) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function addItem() {
    onChange([
      ...items,
      {
        id: `ag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: "09:00 - 10:00",
        title: "",
        speaker: "",
        description: "",
      },
    ]);
  }

  function updateItem(idx: number, patch: Partial<AgendaItemDraft>) {
    const next = [...items];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  }

  function removeItem(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  function moveItem(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          Kéo thả biểu tượng <GripVertical className="inline h-3.5 w-3.5" /> để sắp xếp thứ tự các phiên trong chương trình.
        </p>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF6A]/45 bg-[#E8D2A6]/15 px-3 py-1.5 text-xs font-medium text-[#F3DFB6] hover:bg-[#E8D2A6]/25 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm phiên
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
          Chưa có lịch trình (Agenda). Nhấn &ldquo;Thêm phiên&rdquo; để tạo timeline cho sự kiện.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) {
                  moveItem(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              className={`group rounded-2xl border p-3.5 transition-all ${
                dragIndex === idx
                  ? "border-[#D4AF6A] bg-slate-800/90 opacity-75"
                  : "border-slate-700/80 bg-slate-900/70 hover:border-slate-600"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex flex-col items-center gap-1 pt-1 text-slate-500">
                  <GripVertical className="h-4 w-4 cursor-grab active:cursor-grabbing text-[#D4AF6A]" />
                  <button
                    type="button"
                    onClick={() => moveItem(idx, idx - 1)}
                    disabled={idx === 0}
                    className="p-0.5 hover:text-white disabled:opacity-25 cursor-pointer"
                    title="Đưa lên"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, idx + 1)}
                    disabled={idx === items.length - 1}
                    className="p-0.5 hover:text-white disabled:opacity-25 cursor-pointer"
                    title="Đưa xuống"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex-1 grid gap-2.5 sm:grid-cols-3">
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={item.time}
                      onChange={(e) => updateItem(idx, { time: e.target.value })}
                      placeholder="08:30 - 09:30"
                      className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/80 pl-8 pr-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                    placeholder="Tiêu đề phiên (VD: Khai mạc & Keynote)"
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#D4AF6A] focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={item.speaker}
                    onChange={(e) => updateItem(idx, { speaker: e.target.value })}
                    placeholder="Diễn giả phụ trách (tùy chọn)"
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#D4AF6A] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    placeholder="Mô tả ngắn nội dung phiên..."
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#D4AF6A] focus:outline-none sm:col-span-2"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                  title="Xóa phiên"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
