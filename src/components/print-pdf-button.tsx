"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintPdfButton({ label = "Xuất báo cáo PDF" }: { label?: string }) {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="no-print bg-gradient-to-r from-[#D4AF6A] to-[#E8D2A6] text-slate-950 font-semibold hover:brightness-105"
    >
      <Printer className="h-4 w-4" />
      {label}
    </Button>
  );
}
