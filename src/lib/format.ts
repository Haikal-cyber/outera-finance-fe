import dayjs from "dayjs";
import "dayjs/locale/id";

dayjs.locale("id");

const num = (v: string | number | null | undefined) => {
  const n = typeof v === "string" ? Number(v) : (v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

export const toNum = num;

/** Format Rupiah tanpa desimal: rp(12500000) → "Rp 12.500.000" */
export const rp = (v: string | number | null | undefined) =>
  `Rp ${num(v).toLocaleString("id-ID", { maximumFractionDigits: 0 })}`;

export const dateFmt = (v: string | Date | null | undefined) =>
  v ? dayjs(v).format("DD/MM/YYYY") : "—";

export const dateTime = (v: string | Date | null | undefined) =>
  v ? dayjs(v).format("DD/MM/YYYY HH:mm") : "—";

const BUCKET_LABELS: Record<string, string> = {
  current: "Belum jatuh tempo",
  b1_30: "1–30 hari",
  b31_60: "31–60 hari",
  b61_90: "61–90 hari",
  over90: ">90 hari",
};

export const bucketLabel = (b: string) => BUCKET_LABELS[b] ?? b;
