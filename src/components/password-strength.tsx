"use client";

import { Check, Circle } from "lucide-react";
import { PASSWORD_REQUIREMENTS } from "@/lib/validators";

export function PasswordStrengthChecklist({
  password,
  variant = "light",
}: {
  password: string;
  variant?: "light" | "dark";
}) {
  const passedCount = PASSWORD_REQUIREMENTS.filter((r) => r.test(password)).length;
  const pct = Math.round((passedCount / PASSWORD_REQUIREMENTS.length) * 100);

  const barColor =
    passedCount <= 2
      ? "bg-rose-500"
      : passedCount <= 4
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div
      className={
        variant === "dark"
          ? "rounded-xl border border-slate-700/80 bg-slate-900/60 p-3.5 space-y-2.5"
          : "rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-2.5"
      }
    >
      <div className="flex items-center justify-between text-xs">
        <span
          className={
            variant === "dark" ? "text-slate-300 font-medium" : "text-slate-600 font-medium"
          }
        >
          Độ mạnh mật khẩu
        </span>
        <span
          className={
            passedCount === PASSWORD_REQUIREMENTS.length
              ? "text-emerald-500 font-semibold"
              : variant === "dark"
              ? "text-slate-400"
              : "text-slate-500"
          }
        >
          {passedCount}/{PASSWORD_REQUIREMENTS.length} tiêu chí
        </span>
      </div>

      <div
        className={
          variant === "dark"
            ? "h-1.5 w-full rounded-full bg-slate-800 overflow-hidden"
            : "h-1.5 w-full rounded-full bg-slate-200 overflow-hidden"
        }
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${password.length === 0 ? 0 : Math.max(pct, 12)}%` }}
        />
      </div>

      <ul className="space-y-1.5 pt-0.5">
        {PASSWORD_REQUIREMENTS.map((rule) => {
          const ok = rule.test(password);
          return (
            <li key={rule.id} className="flex items-center gap-2 text-xs">
              {ok ? (
                <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              ) : (
                <Circle
                  className={
                    variant === "dark"
                      ? "h-3 w-3 text-slate-600 shrink-0"
                      : "h-3 w-3 text-slate-300 shrink-0"
                  }
                />
              )}
              <span
                className={
                  ok
                    ? variant === "dark"
                      ? "text-emerald-300"
                      : "text-emerald-700"
                    : variant === "dark"
                    ? "text-slate-400"
                    : "text-slate-500"
                }
              >
                {rule.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
