"use client";

import { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Eye,
  Edit3,
} from "lucide-react";

function renderMarkdownPreview(md: string) {
  const lines = md.split("\n");
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;
    if (trimmed.startsWith("### ")) {
      return (
        <h4 key={i} className="text-sm font-semibold text-white mt-2">
          {trimmed.slice(4)}
        </h4>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <h3 key={i} className="text-base font-bold text-[#F3DFB6] mt-3">
          {trimmed.slice(3)}
        </h3>
      );
    }
    if (trimmed.startsWith("> ")) {
      return (
        <blockquote
          key={i}
          className="border-l-2 border-[#D4AF6A] pl-3 italic text-slate-300 my-1.5"
        >
          {trimmed.slice(2)}
        </blockquote>
      );
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      return (
        <li key={i} className="ml-4 list-disc text-sm text-slate-200">
          {trimmed.slice(2)}
        </li>
      );
    }
    if (/^\d+\.\s/.test(trimmed)) {
      return (
        <li key={i} className="ml-4 list-decimal text-sm text-slate-200">
          {trimmed.replace(/^\d+\.\s/, "")}
        </li>
      );
    }
    return (
      <p key={i} className="text-sm text-slate-200 leading-relaxed">
        {trimmed}
      </p>
    );
  });
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Mô tả chi tiết về mục tiêu, đối tượng tham dự và điểm nổi bật của sự kiện...",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");

  function wrapSelection(prefix: string, suffix = "") {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || "nội dung";
    const next =
      value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length
      );
    }, 0);
  }

  return (
    <div className="rounded-2xl border border-slate-700/80 bg-slate-900/80 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => wrapSelection("## ")}
            title="Tiêu đề"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-[#F3DFB6] cursor-pointer"
          >
            <Heading2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("**", "**")}
            title="In đậm"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-[#F3DFB6] cursor-pointer"
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("*", "*")}
            title="In nghiêng"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-[#F3DFB6] cursor-pointer"
          >
            <Italic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("\n- ")}
            title="Danh sách gạch đầu dòng"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-[#F3DFB6] cursor-pointer"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("\n1. ")}
            title="Danh sách đánh số"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-[#F3DFB6] cursor-pointer"
          >
            <ListOrdered className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("\n> ")}
            title="Trích dẫn"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-[#F3DFB6] cursor-pointer"
          >
            <Quote className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
              tab === "write"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Edit3 className="h-3 w-3" />
            Soạn thảo
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
              tab === "preview"
                ? "bg-slate-800 text-[#F3DFB6]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Eye className="h-3 w-3" />
            Xem trước
          </button>
        </div>
      </div>

      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={6}
          placeholder={placeholder}
          className="w-full bg-transparent p-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none resize-y"
        />
      ) : (
        <div className="min-h-[156px] p-4 space-y-1">
          {value.trim() ? (
            renderMarkdownPreview(value)
          ) : (
            <p className="text-xs text-slate-500 italic">Chưa có nội dung mô tả.</p>
          )}
        </div>
      )}
    </div>
  );
}
