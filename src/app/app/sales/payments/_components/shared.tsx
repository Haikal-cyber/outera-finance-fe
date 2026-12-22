import { cn } from "@/lib/cn";

/** Label metode pembayaran — transfer digabung nama bank bila ada ("Transfer BCA"). */
export function methodLabel(method?: string | null, bankName?: string | null) {
  switch (method) {
    case "transfer":
      return bankName ? `Transfer ${bankName}` : "Transfer Bank";
    case "cash":
      return "Tunai";
    case "giro":
      return "Cek/Giro";
    case "other":
      return "QRIS";
    default:
      return method ?? "—";
  }
}

const PILL_STYLES: Record<string, string> = {
  confirmed: "bg-[#e6f4ea] text-[#2f9e44]",
  posted: "bg-[#e6f4ea] text-[#2f9e44]",
  paid: "bg-[#e6f4ea] text-[#2f9e44]",
  partial: "bg-[#fff4e5] text-bo-warning",
  partially_paid: "bg-[#fff4e5] text-bo-warning",
  overdue: "bg-[#fdeaea] text-bo-danger",
  void: "bg-[#fdeaea] text-bo-danger",
  cancelled: "bg-[#fdeaea] text-bo-danger",
  draft: "bg-bo-sand text-bo-muted",
};

const PILL_LABELS: Record<string, string> = {
  confirmed: "Posted",
  cancelled: "Void",
  paid: "Lunas",
  partial: "Sebagian",
  partially_paid: "Sebagian",
  overdue: "Jatuh Tempo",
  posted: "Posted",
  draft: "Draft",
};

/** Status pill ala Wonder: rounded-full 11px — dipakai tabel pembayaran & alokasi. */
export function PayStatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-[11px]",
        PILL_STYLES[status] ?? "bg-bo-sand text-bo-muted",
      )}
    >
      {PILL_LABELS[status] ?? status}
    </span>
  );
}
