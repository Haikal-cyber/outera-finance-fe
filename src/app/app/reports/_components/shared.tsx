"use client";

import { toNum } from "@/lib/format";

/** Angka laporan tanpa simbol mata uang: 1250000 → "1.250.000"; negatif → "(1.250.000)". */
export const amt = (v: string | number | null | undefined, parens = false) => {
  const n = toNum(v);
  const abs = Math.abs(n).toLocaleString("id-ID", { maximumFractionDigits: 0 });
  if (n < 0) return parens ? `(${abs})` : `-${abs}`;
  return abs;
};

/** Dengan prefix Rp; negatif → "(Rp x)". */
export const rpAmt = (v: string | number | null | undefined) => {
  const n = toNum(v);
  const abs = `Rp ${Math.abs(n).toLocaleString("id-ID", { maximumFractionDigits: 0 })}`;
  return n < 0 ? `(${abs})` : abs;
};

export function ReportBreadcrumb({ trail }: { trail: string }) {
  return (
    <div className="text-xs text-bo-muted">
      Reports <span className="mx-1 text-bo-receding">/</span> {trail}
    </div>
  );
}
