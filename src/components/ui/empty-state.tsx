import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-700/80 bg-slate-900/50 px-6 py-14 text-center">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-4 opacity-90"
        aria-hidden="true"
      >
        <rect
          x="14"
          y="22"
          width="68"
          height="54"
          rx="12"
          fill="#0F172A"
          stroke="#D4AF6A"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <path
          d="M14 36H82"
          stroke="#D4AF6A"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <circle cx="28" cy="29" r="3" fill="#D4AF6A" fillOpacity="0.7" />
        <circle cx="40" cy="29" r="3" fill="#64748B" fillOpacity="0.6" />
        <rect
          x="26"
          y="46"
          width="44"
          height="6"
          rx="3"
          fill="#334155"
        />
        <rect
          x="26"
          y="58"
          width="28"
          height="6"
          rx="3"
          fill="#1E293B"
        />
        <circle
          cx="70"
          cy="64"
          r="12"
          fill="#1E293B"
          stroke="#E2C58A"
          strokeWidth="2"
        />
        <path
          d="M66 64H74M70 60V68"
          stroke="#E2C58A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
