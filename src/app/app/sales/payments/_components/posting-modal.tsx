"use client";

import { useState } from "react";
import { Modal } from "antd";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { rp } from "@/lib/format";
import { usePostingAccounts } from "@/lib/hooks";
import type { DeductionRow } from "@/components/payment-deductions";

/** Preview jurnal Dr kas/bank + potongan, Cr piutang, Cr uang muka (advance). */
export function PostingModal({
  open,
  onClose,
  onConfirm,
  customerName,
  cashLabel,
  amount,
  allocated,
  unallocated,
  deductions = [],
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (sendReceipt: boolean) => void;
  customerName: string;
  cashLabel: string;
  amount: number;
  allocated: number;
  unallocated: number;
  deductions?: DeductionRow[];
  loading?: boolean;
}) {
  const [sendReceipt, setSendReceipt] = useState(true);
  const { data: accounts } = usePostingAccounts();

  const dedLines = deductions
    .filter((d) => d.amount > 0 && d.account_id)
    .map((d) => {
      const acc = accounts?.find((a) => a.id === d.account_id);
      return { label: acc ? `${acc.code} ${acc.name}` : "Akun potongan", amount: d.amount };
    });
  const drTotal = amount + dedLines.reduce((s, d) => s + d.amount, 0);
  const crTotal = allocated + unallocated;
  const balanced = drTotal === crTotal;
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={500}
      centered
      closable={false}
      styles={{ container: { padding: 0, borderRadius: 16 }, mask: { background: "rgba(23,25,31,0.45)" } }}
    >
      <div className="flex items-start justify-between px-5 pt-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-semibold text-bo-ink">Posting Pembayaran</span>
          <span className="text-xs text-bo-muted">
            {customerName} · {rp(amount)}
          </span>
        </div>
        <button
          onClick={onClose}
          className="grid size-7 place-items-center rounded-full bg-bo-sand text-bo-muted hover:text-bo-ink"
          aria-label="Tutup"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-4 px-5 py-4">
        <div className="rounded-lg border border-bo-border">
          <div className="border-b border-bo-border bg-bo-sand px-3 py-2">
            <span className="text-sm font-semibold text-bo-ink">Jurnal yang akan dibuat</span>
          </div>
          <div className="px-3 pb-0.5 pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-bo-receding">
            Debit
          </div>
          <JournalLine label={cashLabel} value={rp(amount)} main />
          {dedLines.map((d, i) => (
            <JournalLine key={i} label={d.label} value={rp(d.amount)} />
          ))}
          <div className="border-t border-bo-border px-3 pb-0.5 pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-bo-receding">
            Kredit
          </div>
          <JournalLine label="Piutang Usaha" value={rp(allocated)} />
          {unallocated > 0 && (
            <JournalLine label="Pendapatan Diterima Dimuka" value={rp(unallocated)} />
          )}
          <div className="flex items-center justify-end border-t border-bo-border bg-bo-sand px-3 py-2">
            <span
              className={cn(
                "text-[11px] font-medium",
                balanced ? "text-[#2f9e44]" : "text-bo-danger",
              )}
            >
              {balanced ? "✓ Seimbang" : "✗ Tidak seimbang"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSendReceipt((v) => !v)}
          className="flex items-center gap-2.5 text-left"
        >
          <span
            className={cn(
              "grid size-4 shrink-0 place-items-center rounded-sm",
              sendReceipt ? "bg-bo-accent" : "border border-bo-border bg-bo-surface",
            )}
          >
            {sendReceipt && <Check className="size-3 text-white" strokeWidth={3} />}
          </span>
          <span className="text-xs font-medium text-bo-ink">
            Kirim bukti pembayaran ke pelanggan setelah posting
          </span>
        </button>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-bo-border px-5 py-4">
        <button
          onClick={onClose}
          className="flex h-9 items-center rounded-full border border-bo-border-strong bg-bo-surface px-3.5 text-[13px] text-bo-ink hover:bg-bo-canvas"
        >
          Batal
        </button>
        <button
          onClick={() => onConfirm(sendReceipt)}
          disabled={loading}
          className="flex h-9 items-center gap-1.5 rounded-full bg-bo-accent px-3.5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          <Check className="size-[13px]" strokeWidth={2.5} />
          {loading ? "Memproses…" : "Posting Pembayaran"}
        </button>
      </div>
    </Modal>
  );
}

function JournalLine({
  label,
  value,
  main,
}: {
  label: string;
  value: string;
  main?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-3 py-1.5">
      <span className={cn("text-xs", main ? "font-medium text-bo-ink" : "text-bo-muted")}>
        {label}
      </span>
      <span className="font-mono text-xs tabular-nums text-bo-ink">{value}</span>
    </div>
  );
}
