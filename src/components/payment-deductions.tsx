"use client";

import { InputNumber, Select } from "antd";
import { Plus, X } from "lucide-react";
import { usePostingAccounts } from "@/lib/hooks";
import type { PaymentDeduction } from "@/lib/api";

export interface DeductionRow {
  kind: string;
  account_id?: string;
  amount: number;
}

export interface DeductionKind {
  value: string;
  label: string;
  /** Kode akun bawaan yang otomatis dipilih saat jenis ini dipilih. */
  hintCode?: string;
  /** Kategori akun yang boleh dipilih — undefined = semua kategori. */
  categories?: string[];
}

/** Jenis potongan untuk pembayaran pelanggan (sisi debit — beban/aset/potongan penjualan). */
export const CUSTOMER_DEDUCTION_KINDS: DeductionKind[] = [
  { value: "admin_fee", label: "Biaya Admin Bank", hintCode: "6-1600", categories: ["EXPENSE", "OTHER_EXPENSE"] },
  { value: "fx_diff", label: "Selisih Kurs", categories: ["EXPENSE", "OTHER_EXPENSE"] },
  { value: "tax_withholding", label: "Pajak Dipotong (PPh)", categories: ["ASSET"] },
  { value: "discount", label: "Diskon Pelunasan", hintCode: "4-1300", categories: ["REVENUE"] },
  { value: "other", label: "Lainnya" },
];

/** Jenis potongan untuk pembayaran pemasok (sisi kredit — kewajiban/pendapatan). */
export const SUPPLIER_DEDUCTION_KINDS: DeductionKind[] = [
  { value: "tax_withholding", label: "Pajak Dipotong (PPh 23/26)", hintCode: "2-1400", categories: ["LIABILITY"] },
  { value: "admin_fee", label: "Biaya Admin Bank", hintCode: "6-1600", categories: ["LIABILITY", "EXPENSE", "OTHER_EXPENSE"] },
  { value: "fx_diff", label: "Selisih Kurs", categories: ["OTHER_INCOME", "REVENUE"] },
  { value: "discount", label: "Diskon / Potongan", categories: ["EXPENSE", "OTHER_EXPENSE", "OTHER_INCOME"] },
  { value: "other", label: "Lainnya" },
];

const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const deductionKindLabel = (
  kinds: DeductionKind[],
  kind: string | null | undefined,
) => kinds.find((k) => k.value === kind)?.label ?? "Potongan";

export const deductionTotal = (deductions?: PaymentDeduction[]) =>
  deductions?.reduce((s, d) => s + (Number(d.amount) || 0), 0) ?? 0;

/**
 * Baris potongan pembayaran — potongan menambah kapasitas pelunasan:
 * total alokasi boleh melebihi uang diterima/dibayar sebesar Σ potongan.
 */
export function DeductionRows({
  rows,
  onChange,
  kinds,
}: {
  rows: DeductionRow[];
  onChange: (rows: DeductionRow[]) => void;
  kinds: DeductionKind[];
}) {
  const { data: accounts } = usePostingAccounts();

  const sorted = accounts?.slice().sort((a, b) => a.code.localeCompare(b.code));

  /** Opsi akun untuk jenis potongan tertentu; akun terpilih tetap tampil walau di luar filter. */
  const optionsFor = (kind: string, selectedId?: string) => {
    const cats = kinds.find((k) => k.value === kind)?.categories;
    return sorted
      ?.filter((a) => !cats || cats.includes(a.category.code) || a.id === selectedId)
      .map((a) => ({ value: a.id, label: `${a.code} ${a.name}`, category: a.category.name }));
  };

  const accountAllowed = (kind: string, accountId?: string) => {
    const cats = kinds.find((k) => k.value === kind)?.categories;
    if (!cats || !accountId) return true;
    const acc = sorted?.find((a) => a.id === accountId);
    return !acc || cats.includes(acc.category.code);
  };

  const update = (i: number, patch: Partial<DeductionRow>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const pickKind = (i: number, kind: string) => {
    const hint = kinds.find((k) => k.value === kind)?.hintCode;
    const hinted = hint ? accounts?.find((a) => a.code === hint) : undefined;
    const keep = accountAllowed(kind, rows[i].account_id);
    update(i, { kind, account_id: hinted?.id ?? (keep ? rows[i].account_id : undefined) });
  };

  return (
    <div>
      {rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-[180px_minmax(0,1fr)_140px_28px] gap-2 text-[11px] text-bo-muted">
            <span>Jenis</span>
            <span>Akun Lawan</span>
            <span>Nominal</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[180px_minmax(0,1fr)_140px_28px] items-center gap-2">
              <Select
                className="w-full"
                value={r.kind}
                onChange={(v) => pickKind(i, v)}
                options={kinds.map((k) => ({ value: k.value, label: k.label }))}
              />
              <Select
                className="w-full [&_.ant-select-selection-wrap]:min-w-0"
                showSearch
                optionFilterProp="label"
                placeholder="Pilih akun"
                popupMatchSelectWidth={false}
                value={r.account_id}
                onChange={(v) => update(i, { account_id: v })}
                options={optionsFor(r.kind, r.account_id)}
                optionRender={(o) => (
                  <span className="flex items-baseline justify-between gap-3">
                    <span>{o.data.label}</span>
                    <span className="text-[11px] text-bo-receding">{o.data.category}</span>
                  </span>
                )}
              />
              <InputNumber
                className="w-full text-[13px]"
                min={0}
                value={r.amount || undefined}
                onChange={(v) => update(i, { amount: Number(v ?? 0) })}
                formatter={(v) => (v === undefined ? "" : `Rp ${thousandFmt(v as number)}`)}
                parser={(v) => Number((v ?? "").replace(/[^\d]/g, "")) as 0}
                placeholder="Rp 0"
              />
              <button
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
                className="flex h-full items-center justify-center text-bo-receding hover:text-bo-danger"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <button
        onClick={() => onChange([...rows, { kind: kinds[0].value, amount: 0 }])}
        className="mt-2 flex cursor-pointer items-center gap-1 text-xs font-medium text-bo-accent transition-opacity hover:opacity-70"
      >
        <Plus className="size-3.5" /> Tambah potongan
      </button>
    </div>
  );
}
