"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AutoComplete, DatePicker, Modal, Select, message } from "antd";
import { ArrowLeft, Plus, Send, Trash2, X } from "lucide-react";
import dayjs from "dayjs";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { api } from "@/lib/fetcher";
import { useCreateBill, useProducts, useSuppliers, useTaxCodes } from "@/lib/hooks";
import type { BillListItem } from "@/lib/api";
import { rp } from "@/lib/format";

const TERMS = [
  { value: 0, label: "COD" },
  { value: 7, label: "Net 7" },
  { value: 14, label: "Net 14" },
  { value: 30, label: "Net 30" },
  { value: 45, label: "Net 45" },
  { value: 60, label: "Net 60" },
];

interface ItemRow {
  key: number;
  product_id?: string;
  description: string;
  qty: number;
  unit_price: number;
  discount: number;
  tax_code_id?: string;
}

const blankRow = (key: number): ItemRow => ({
  key,
  description: "",
  qty: 1,
  unit_price: 0,
  discount: 0,
});

const latestRate = (tc?: { rates?: { rate: string | number }[] }) =>
  Number(tc?.rates?.[0]?.rate ?? 0);

export default function NewBillPage() {
  const router = useRouter();
  const { data: suppliers } = useSuppliers();
  const { data: products } = useProducts();
  const { data: taxCodes } = useTaxCodes();
  const save = useCreateBill();

  const [supplierId, setSupplierId] = useState<string>();
  const [refNo, setRefNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(dayjs());
  const [dueDate, setDueDate] = useState(dayjs().add(30, "day"));
  const [terms, setTerms] = useState(30);
  const [items, setItems] = useState<ItemRow[]>([blankRow(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [postConfirm, setPostConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const it of items) {
      const base = it.qty * it.unit_price - it.discount;
      const rate = latestRate(taxCodes?.find((t) => t.id === it.tax_code_id));
      subtotal += it.qty * it.unit_price;
      tax += base * (rate / 100);
    }
    return { subtotal, tax, total: subtotal + tax - items.reduce((a, i) => a + i.discount, 0) };
  }, [items, taxCodes]);

  const valid = Boolean(supplierId) && items.some((it) => it.description.trim() && it.qty > 0);

  const payload = () => ({
    supplier_id: supplierId,
    supplier_invoice_no: refNo || undefined,
    invoice_date: invoiceDate.format("YYYY-MM-DD"),
    due_date: dueDate.format("YYYY-MM-DD"),
    notes: notes || undefined,
    items: items
      .filter((it) => it.description.trim() && it.qty > 0)
      .map((it) => ({
        product_id: it.product_id,
        description: it.description,
        qty: it.qty,
        unit_price: it.unit_price,
        discount: it.discount,
        tax_code_id: it.tax_code_id,
      })),
  });

  const patch = (key: number, p: Partial<ItemRow>) =>
    setItems((rows) => rows.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const pickProduct = (key: number, productId: string) => {
    const p = products?.find((x) => x.id === productId);
    if (!p) return;
    patch(key, {
      product_id: p.id,
      description: p.name,
      unit_price: Number(p.purchase_price ?? 0),
      tax_code_id: p.default_tax_code_id ?? undefined,
    });
  };

  const applyTerms = (t: number) => {
    setTerms(t);
    setDueDate(invoiceDate.add(t, "day"));
  };

  const submit = async (thenPost: boolean) => {
    setBusy(true);
    try {
      const bill = (await save.mutateAsync(payload())) as BillListItem;
      if (thenPost) {
        await api(`purchase-invoices/${bill.id}/post`, { method: "POST" });
        message.success("Tagihan diposting");
      } else {
        message.success("Draft tagihan tersimpan");
      }
      router.push(`/app/purchases/bills/${bill.id}`);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan tagihan");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-bo-muted">
          <button
            onClick={() => router.push("/app/purchases/bills")}
            className="text-bo-muted hover:text-bo-ink"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span>Purchases</span>
          <span className="text-bo-receding">/</span>
          <button onClick={() => router.push("/app/purchases/bills")} className="hover:text-bo-ink">
            Tagihan Pembelian
          </button>
          <span className="text-bo-receding">/</span>
          <span className="text-bo-ink">Baru</span>
          <span className="ml-1.5 rounded-md bg-bo-sand px-2 py-0.5 text-[11px] font-medium text-bo-muted">
            Draft
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<X className="size-[13px]" />} onClick={() => router.push("/app/purchases/bills")}>
            Batal
          </PillButton>
          <PillButton disabled={!valid || busy} onClick={() => submit(false)}>
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Send className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={() => setPostConfirm(true)}
          >
            Posting Tagihan
          </PillButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_320px] items-start gap-4">
        {/* Left */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Informasi Tagihan</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <FieldLabel required>Pemasok</FieldLabel>
                <Select
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  placeholder="Pilih pemasok"
                  value={supplierId}
                  onChange={(v) => {
                    setSupplierId(v);
                    const c = suppliers?.find((x) => x.id === v);
                    if (c?.payment_terms != null) applyTerms(c.payment_terms);
                  }}
                  options={suppliers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
                />
              </div>
              <div>
                <FieldLabel required>No. Ref. Supplier</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="No. invoice dari pemasok"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Tanggal Tagihan</FieldLabel>
                <DatePicker
                  className="w-full"
                  value={invoiceDate}
                  onChange={(d) => {
                    if (!d) return;
                    setInvoiceDate(d);
                    setDueDate(d.add(terms, "day"));
                  }}
                  format="DD/MM/YYYY"
                />
              </div>
              <div>
                <FieldLabel required>Jatuh Tempo</FieldLabel>
                <DatePicker
                  className="w-full"
                  value={dueDate}
                  onChange={(d) => d && setDueDate(d)}
                  format="DD/MM/YYYY"
                />
              </div>
              <div>
                <FieldLabel>Syarat Pembayaran</FieldLabel>
                <Select className="w-full" value={terms} onChange={applyTerms} options={TERMS} />
              </div>
              <div>
                <FieldLabel>PO Terkait</FieldLabel>
                <Select className="w-full" placeholder="—" disabled />
              </div>
            </div>
          </section>

          {/* Items */}
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-bo-ink">Item Tagihan</h2>
              <PillButton
                variant="accent"
                icon={<Plus className="size-3" />}
                onClick={() => {
                  setItems((r) => [...r, blankRow(nextKey)]);
                  setNextKey((k) => k + 1);
                }}
              >
                Tambah Item
              </PillButton>
            </div>
            <div className="mt-3 grid grid-cols-[32px_1fr_80px_110px_100px_110px_32px] gap-2 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
              <span>No</span>
              <span>Produk / Jasa</span>
              <span className="text-left">Qty</span>
              <span className="text-left">Harga</span>
              <span className="text-left">PPN Masukan</span>
              <span className="text-left">Jumlah</span>
              <span />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              {items.map((it, i) => {
                const base = it.qty * it.unit_price - it.discount;
                const rate = latestRate(taxCodes?.find((t) => t.id === it.tax_code_id));
                const line = base + base * (rate / 100);
                const prod = products?.find((p) => p.id === it.product_id);
                return (
                  <div
                    key={it.key}
                    className="grid grid-cols-[32px_1fr_80px_110px_100px_110px_32px] items-center gap-2"
                  >
                    <span className="text-xs text-bo-muted">{i + 1}</span>
                    <div>
                      <AutoComplete
                        className="w-full"
                        value={it.product_id ? `${prod?.name}` : it.description}
                        options={products?.map((p) => ({
                          value: p.id,
                          label: `${p.name} (${p.code ?? "-"})`,
                        }))}
                        filterOption={(input, opt) =>
                          (opt?.label as string).toLowerCase().includes(input.toLowerCase())
                        }
                        onSelect={(v) => pickProduct(it.key, v)}
                        onChange={(v) => {
                          if (it.product_id) patch(it.key, { product_id: undefined, description: v });
                          else patch(it.key, { description: v });
                        }}
                        placeholder="Nama produk / jasa"
                      />
                      {prod?.code && <div className="mt-0.5 text-[10px] text-bo-receding">{prod.code}</div>}
                    </div>
                    <NumInput value={it.qty} onChange={(v) => patch(it.key, { qty: v })} />
                    <NumInput value={it.unit_price} onChange={(v) => patch(it.key, { unit_price: v })} />
                    <Select
                      size="small"
                      className="w-full"
                      placeholder="-"
                      allowClear
                      value={it.tax_code_id}
                      onChange={(v) => patch(it.key, { tax_code_id: v })}
                      options={taxCodes?.map((t) => ({
                        value: t.id,
                        label: `${latestRate(t)}%`,
                      }))}
                    />
                    <div className="flex items-center justify-start gap-1 text-left text-[13px] font-medium text-bo-ink">
                      {rp(line)}
                    </div>
                    <button
                      onClick={() =>
                        setItems((rows) =>
                          rows.length > 1 ? rows.filter((r) => r.key !== it.key) : rows,
                        )
                      }
                      className="flex size-8 items-center justify-center rounded-md text-bo-receding hover:bg-bo-canvas hover:text-bo-danger"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 border-t border-bo-border pt-3">
              <button
                onClick={() => setNotesOpen(true)}
                className="flex items-center gap-1.5 text-[13px] text-bo-muted hover:text-bo-ink"
              >
                <Plus className="size-3.5" /> Keterangan tambahan
              </button>
            </div>
            {notesOpen && (
              <textarea
                className="mt-3 w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                rows={2}
                placeholder="Catatan internal tagihan…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            )}
          </section>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Ringkasan</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Subtotal" value={rp(totals.subtotal - items.reduce((a, i) => a + i.discount, 0))} />
              <Row label="Pajak (PPN 11%)" value={rp(totals.tax)} />
              <Row label="Biaya Lainnya" value={rp(0)} />
              <div className="mt-2 flex items-center justify-between border-t border-bo-border pt-3">
                <span className="text-sm font-semibold text-bo-ink">Total</span>
                <span className="font-display text-xl font-semibold text-bo-ink">
                  {rp(totals.total)}
                </span>
              </div>
            </div>
          </section>
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Dampak Akuntansi</h2>
            <p className="mt-2 text-xs leading-relaxed text-bo-muted">
              <b>Dr.</b> Persediaan/Beban · <b>Cr.</b> Utang Usaha + PPN Masukan. Jika item
              adalah persediaan, stok masuk dicatat via Goods Receipt (Fase 2).
            </p>
          </section>
        </div>
      </div>

      <Modal
        open={postConfirm}
        onCancel={() => setPostConfirm(false)}
        title="Posting Tagihan"
        footer={null}
        width={420}
      >
        <div className="rounded-lg bg-bo-canvas p-3 text-[13px]">
          <div className="flex justify-between py-1">
            <span className="text-bo-muted">Dr Beban/Persediaan</span>
            <span className="font-medium">{rp(totals.subtotal - items.reduce((a, i) => a + i.discount, 0))}</span>
          </div>
          {totals.tax > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-bo-muted">Dr PPN Masukan</span>
              <span className="font-medium">{rp(totals.tax)}</span>
            </div>
          )}
          <div className="flex justify-between py-1">
            <span className="text-bo-muted">Cr Utang Usaha</span>
            <span className="font-medium">{rp(totals.total)}</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-bo-muted">
          Tagihan yang diposting tidak bisa diedit — pembatalan lewat void (jurnal pembalik).
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <PillButton onClick={() => setPostConfirm(false)}>Batal</PillButton>
          <PillButton
            variant="accent"
            disabled={busy}
            onClick={() => {
              setPostConfirm(false);
              submit(true);
            }}
          >
            Posting {rp(totals.total)}
          </PillButton>
        </div>
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-bo-muted">{label}</span>
      <span className="font-medium text-bo-ink">{value}</span>
    </div>
  );
}

function NumInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <input
      className="h-8 w-full rounded-md border border-bo-border bg-bo-surface px-2 text-left text-xs text-bo-ink outline-none focus:border-bo-accent"
      value={value === 0 ? "" : value.toLocaleString("id-ID")}
      placeholder="0"
      onChange={(e) => {
        const n = Number(e.target.value.replace(/[^\d.,-]/g, "").replace(/\./g, "").replace(",", "."));
        onChange(Number.isFinite(n) ? n : 0);
      }}
    />
  );
}
