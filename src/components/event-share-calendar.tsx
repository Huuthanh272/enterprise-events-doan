"use client";

import { useState } from "react";
import { CalendarPlus, Share2, Check, Copy } from "lucide-react";

function toGoogleDate(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function EventShareCalendar({
  eventId,
  title,
  startAt,
  endAt,
  location,
  slug,
}: {
  eventId: string;
  title: string;
  startAt: string;
  endAt: string;
  location: string;
  slug: string;
}) {
  const [copied, setCopied] = useState(false);

  const googleCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title
  )}&dates=${toGoogleDate(startAt)}/${toGoogleDate(
    endAt
  )}&location=${encodeURIComponent(location)}`;

  async function handleCopyLink() {
    const url = `${window.location.origin}/events/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  }

  function shareTo(platform: "facebook" | "linkedin") {
    const url = encodeURIComponent(`${window.location.origin}/events/${slug}`);
    const shareUrl =
      platform === "facebook"
        ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer,width=600,height=500");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`/api/events/${eventId}/calendar`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF6A]/45 bg-[#E8D2A6]/15 px-3.5 py-2 text-xs font-semibold text-[#8F6D2B] dark:text-[#F3DFB6] hover:bg-[#E8D2A6]/25 transition-colors"
      >
        <CalendarPlus className="h-3.5 w-3.5" />
        Tải lịch (.ics)
      </a>

      <a
        href={googleCalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4AF6A] transition-colors"
      >
        Google Calendar
      </a>

      <button
        type="button"
        onClick={handleCopyLink}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4AF6A] transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-500" />
            Đã sao chép
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Sao chép link
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => shareTo("linkedin")}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4AF6A] transition-colors cursor-pointer"
      >
        <Share2 className="h-3.5 w-3.5" />
        LinkedIn
      </button>

      <button
        type="button"
        onClick={() => shareTo("facebook")}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4AF6A] transition-colors cursor-pointer"
      >
        Facebook
      </button>
    </div>
  );
}
