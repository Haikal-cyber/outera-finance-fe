"use client";

import { useEffect, useMemo, useState } from "react";
import { InputNumber, Modal, Skeleton, message } from "antd";
import { Pencil } from "lucide-react";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { useCompanies, useNumbering, useUpdateNumbering } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import type { NumberingRule } from "@/lib/api";
import { Breadcrumb, Card, ToggleRow } from "../_components/shared";

const DOC_LABELS: Record<string, string> = {
  sales_invoice: "Invoice Penjualan",
  purchase_invoice: "Tagihan Pembelian",
  customer_payment: "Pembayaran Masuk",
  supplier_payment: "Pembayaran Supplier",
  journal_entry: "Jurnal Umum",
  expense: "Pengeluaran",
  cash_transaction: "Transaksi Kas",
  credit_note: "Nota Kredit",
  debit_note: "Nota Debit",
  stock_movement: "Mutasi Stok",
  stock_opname: "Stok Opname",
  bank_transfer: "Transfer Antar Akun",
};

const ORDER = Object.keys(DOC_LABELS);

const splitPrefix = (prefix: string) => {
  const m = prefix.match(/^(.*?)-?\d{4}-?$/);
  return m ? { base: m[1].replace(/-$/, ""), hasYear: true } : { base: prefix.replace(/-$/, ""), hasYear: false };
};

const lastUsed = (r: NumberingRule) =>
  r.next_number > 1 ? `${r.prefix}${String(r.next_number - 1).padStart(r.padding, "0")}` : "—";

const preview = (prefix: string, padding: number) => {
  const { base, hasYear } = splitPrefix(prefix);
  const seq = "0".repeat(Math.max(padding - 1, 0)) + "1";
  return hasYear ? `${base}-{YYYY}-{${seq}}` : `${base}-{${seq}}`;
};

export default function NumberingPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const numbering = useNumbering();
  const update = useUpdateNumbering();

  const [editRule, setEditRule] = useState<NumberingRule | null>(null);
  const [editForm, setEditForm] = useState({ prefix: "", next_number: 1, padding: 5 });
  const [resetYearly, setResetYearly] = useState(true);
  const [branchPrefix, setBranchPrefix] = useState(false);

  const rows = useMemo(() => {
    const list = numbering.data ?? [];
    return [...list].sort((a, b) => ORDER.indexOf(a.doc_type) - ORDER.indexOf(b.doc_type));
  }, [numbering.data]);

  useEffect(() => {
    const first = rows[0];
    if (first) setResetYearly(first.reset_policy === "yearly");
  }, [rows]);

  const openEdit = (r: NumberingRule) => {
    setEditRule(r);
    setEditForm({ prefix: splitPrefix(r.prefix).base, next_number: r.next_number, padding: r.padding });
  };

  const saveRule = async () => {
    if (!editRule) return;
    try {
      const year = new Date().getFullYear();
      const prefix = splitPrefix(editRule.prefix).hasYear
        ? `${editForm.prefix}-${year}-`
        : `${editForm.prefix}-`;
      await update.mutateAsync({
        docType: editRule.doc_type,
        prefix,
        next_number: editForm.next_number,
        padding: editForm.padding,
      });
      message.success(`Format ${DOC_LABELS[editRule.doc_type] ?? editRule.doc_type} disimpan`);
      setEditRule(null);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  };

  const saveOptions = async (yearly: boolean) => {
    setResetYearly(yearly);
    try {
      await Promise.all(
        rows.map((r) =>
          update.mutateAsync({ docType: r.doc_type, reset_policy: yearly ? "yearly" : "none" }),
        ),
      );
      message.success("Opsi penomoran disimpan");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan opsi");
    }
  };

  return (
    <div>
      <Breadcrumb trail="Penomoran" />

      <div className="mt-1 mb-5 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Penomoran Dokumen</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Format otomatis nomor transaksi
          </div>
        </div>
        <PillButton variant="accent" onClick={() => void saveOptions(resetYearly)} disabled={update.isPending}>
          Simpan Format
        </PillButton>
      </div>

      <div className="flex flex-col gap-4">
        <Card title="Format Nomor per Jenis Dokumen">
          <table className="w-full">
            <thead>
              <tr className="border-b border-bo-border">
                <th className="w-[48px] pb-2.5 text-left text-[11px] font-normal text-bo-muted">No</th>
                <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Jenis Dokumen</th>
                <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Prefix</th>
                <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Format Preview</th>
                <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Terakhir Dipakai</th>
                <th className="w-[72px] pb-2.5 text-left text-[11px] font-normal text-bo-muted">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {numbering.isLoading ? (
                <tr>
                  <td colSpan={6} className="py-6">
                    <Skeleton active paragraph={{ rows: 4 }} />
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={r.doc_type} className="border-b border-bo-border last:border-0">
                    <td className="py-3 text-[13px] text-bo-muted">{i + 1}</td>
                    <td className="py-3 text-[13px] font-medium text-bo-ink">
                      {DOC_LABELS[r.doc_type] ?? r.doc_type}
                    </td>
                    <td className="py-3 text-[13px] text-bo-body">{splitPrefix(r.prefix).base}</td>
                    <td className="py-3 font-mono text-xs text-bo-body">{preview(r.prefix, r.padding)}</td>
                    <td className="py-3 text-xs text-bo-muted">{lastUsed(r)}</td>
                    <td className="py-3">
                      <button
                        className="flex items-center gap-1 text-[13px] font-medium text-bo-info"
                        onClick={() => openEdit(r)}
                      >
                        <Pencil className="size-3" /> Ubah
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>

        <Card title="Opsi Penomoran">
          <div className="divide-y divide-bo-border">
            <ToggleRow
              label="Reset nomor tiap tahun"
              note="Sequence kembali ke 1 setiap Januari"
              checked={resetYearly}
              onChange={(v) => void saveOptions(v)}
            />
            <ToggleRow
              label="Prefix per cabang"
              note="Tambah kode cabang di depan nomor (untuk multi-cabang)"
              checked={branchPrefix}
              onChange={setBranchPrefix}
            />
          </div>
        </Card>

        <div className="rounded-xl border border-bo-border bg-bo-canvas px-4 py-3 text-xs text-bo-muted">
          ✓ Nomor dokumen tidak dapat diubah setelah diposting — perubahan format hanya berlaku untuk dokumen baru.
        </div>
      </div>

      <Modal
        open={!!editRule}
        onCancel={() => setEditRule(null)}
        onOk={saveRule}
        confirmLoading={update.isPending}
        okText="Simpan"
        cancelText="Batal"
        title={`Format Nomor — ${editRule ? (DOC_LABELS[editRule.doc_type] ?? editRule.doc_type) : ""}`}
        width={420}
      >
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <FieldLabel required>Prefix</FieldLabel>
            <input
              className={inputCls}
              value={editForm.prefix}
              onChange={(e) => setEditForm((f) => ({ ...f, prefix: e.target.value.toUpperCase() }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Nomor Berikutnya</FieldLabel>
              <InputNumber
                className="w-full"
                min={1}
                value={editForm.next_number}
                onChange={(v) => setEditForm((f) => ({ ...f, next_number: v ?? 1 }))}
              />
            </div>
            <div>
              <FieldLabel>Padding Digit</FieldLabel>
              <InputNumber
                className="w-full"
                min={3}
                max={8}
                value={editForm.padding}
                onChange={(v) => setEditForm((f) => ({ ...f, padding: v ?? 5 }))}
              />
            </div>
          </div>
          <div className="rounded-lg bg-bo-canvas px-3 py-2 text-xs text-bo-muted">
            Preview:{" "}
            <span className={cn("font-mono text-bo-ink")}>
              {editRule && preview(
                splitPrefix(editRule.prefix).hasYear
                  ? `${editForm.prefix}-0000-`
                  : `${editForm.prefix}-`,
                editForm.padding,
              )}
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
