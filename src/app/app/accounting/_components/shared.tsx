import dayjs from "dayjs";
import { cn } from "@/lib/cn";

export const SOURCE_TYPE_LABELS: Record<string, string> = {
  sales_invoice: "Invoice",
  purchase_invoice: "Tagihan",
  customer_payment: "Pembayaran",
  supplier_payment: "Pembayaran",
  expense: "Pengeluaran",
  cash_transaction: "Kas",
  bank_transfer: "Transfer",
  manual: "Manual",
  journal_reversal: "Reversal",
};

export const SOURCE_TYPE_ROUTES: Record<string, string> = {
  sales_invoice: "/app/sales/invoices",
  purchase_invoice: "/app/purchases/bills",
  customer_payment: "/app/sales/payments",
  supplier_payment: "/app/purchases/payments",
};

export function sourceLabel(t?: string | null): string {
  return SOURCE_TYPE_LABELS[t ?? "manual"] ?? "Manual";
}

export const PERIOD_MONTH = (v: string) => dayjs(v).format("MMMM YYYY");

export function JournalStatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    posted: { label: "Posted", cls: "bg-[#e6f4ea] text-[#2f9e44]" },
    draft: { label: "Draft", cls: "bg-bo-sand text-bo-muted" },
    reversed: { label: "Reversed", cls: "bg-[#fde8e8] text-bo-danger" },
  };
  const m = map[status] ?? { label: status, cls: "bg-bo-sand text-bo-muted" };
  return (
    <span className={cn("rounded-full px-3 py-1 text-xs font-medium", m.cls)}>{m.label}</span>
  );
}

export function PeriodStatusPill({ status }: { status: string }) {
  const open = status === "open";
  return (
    <span
      className={cn(
        "rounded-full px-3 py-1 text-xs font-medium",
        open ? "bg-[#e6f4ea] text-[#2f9e44]" : "bg-bo-sand text-bo-muted",
      )}
    >
      {open ? "Open" : "Closed"}
    </span>
  );
}

export function Chip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
      {children}
    </div>
  );
}

export function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink", className)}>
      {children}
    </th>
  );
}

export function PageBtn({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs",
        active ? "bg-bo-accent text-white" : "border border-bo-border bg-bo-surface text-bo-muted hover:bg-bo-canvas",
        disabled && "opacity-40",
      )}
    >
      {children}
    </button>
  );
}
