"use client";

import { useEffect, useState } from "react";

export function EventCountdown({ targetIso }: { targetIso: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    ended: boolean;
  } | null>(null);

  useEffect(() => {
    function calc() {
      const diff = new Date(targetIso).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: true });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds, ended: false });
    }
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!timeLeft) {
    return (
      <div className="grid grid-cols-4 gap-2 max-w-xs">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-white/10 animate-pulse" />
        ))}
      </div>
    );
  }

  if (timeLeft.ended) {
    return (
      <span className="inline-flex rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
        Sự kiện đang diễn ra / đã bắt đầu
      </span>
    );
  }

  const units = [
    { label: "Ngày", value: timeLeft.days },
    { label: "Giờ", value: timeLeft.hours },
    { label: "Phút", value: timeLeft.minutes },
    { label: "Giây", value: timeLeft.seconds },
  ];

  return (
    <div className="grid grid-cols-4 gap-2.5 max-w-xs">
      {units.map((u) => (
        <div
          key={u.label}
          className="rounded-xl border border-[#D4AF6A]/35 bg-slate-950/75 px-2.5 py-2 text-center backdrop-blur-md"
        >
          <span className="block font-serif text-xl sm:text-2xl font-normal text-[#F3DFB6] tabular-nums">
            {String(u.value).padStart(2, "0")}
          </span>
          <span className="block text-[10px] uppercase tracking-wider text-slate-300">
            {u.label}
          </span>
        </div>
      ))}
    </div>
  );
}
