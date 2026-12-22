"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AutoComplete, DatePicker, Select, message } from "antd";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import dayjs from "dayjs";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import {
  useCustomers,
  useProducts,
  useQuoteMutation,
  useSalesQuote,
  useTaxCodes,
} from "@/lib/hooks";
import { rp } from "@/lib/format";
import type { QuoteDetail, TaxCode } from "@/lib/api";
import { ApiRequestError } from "@/lib/fetcher";
import { PendingAttachmentPicker, uploadPendingAttachments } from "@/components/attachments";

const TERMS = [
  { value: 0, label: "Segera (Net 0)" },
  { value: 7, label: "Net 7" },
  { value: 14, label: "Net 14" },
  { value: 30, label: "Net 30" },
  { value: 60, label: "Net 60" },
];

interface ItemRow {
  key: number;
  product_id?: string;
  description: string;
  qty: number;
  unit_price: number;
  discount_pct: number;
  tax_code_id?: string;
}

const blankRow = (key: number): ItemRow => ({
  key,
  description: "",
  qty: 1,
  unit_price: 0,
  discount_pct: 0,
});

const latestRate = (tc: TaxCode | undefined) => {
  const r = tc?.rates?.[0];
  return r ? Number(r.rate) : 0;
};

export function QuoteForm({ quoteId }: { quoteId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(quoteId);
  const { data: existing } = useSalesQuote(quoteId);
  const { data: customers } = useCustomers();
  const { data: products } = useProducts();
  const { data: taxCodes } = useTaxCodes();
  const save = useQuoteMutation(quoteId);

  const [loaded, setLoaded] = useState(false);
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [reference, setReference] = useState("");
  const [quoteDate, setQuoteDate] = useState(dayjs());
  const [validUntil, setValidUntil] = useState(dayjs().add(30, "day"));
  const [terms, setTerms] = useState(30);
  const [items, setItems] = useState<ItemRow[]>([blankRow(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [notes, setNotes] = useState("");
  const [otherCost, setOtherCost] = useState(0);
  const [files, setFiles] = useState<File[]>([]);

  if (isEdit && existing && !loaded) {
    setLoaded(true);
    setCustomerId(existing.customer.id);
    setReference(existing.reference ?? "");
    setQuoteDate(dayjs(existing.quote_date));
    setValidUntil(dayjs(existing.valid_until));
    setTerms(Number(existing.payment_terms ?? 30));
    setNotes(existing.notes ?? "");
    setOtherCost(Number(existing.other_cost ?? 0));
    if (existing.items.length > 0) {
      setItems(
        existing.items.map((it, i) => ({
          key: i + 1,
          product_id: it.product_id ?? undefined,
          description: it.description,
          qty: Number(it.qty),
          unit_price: Number(it.unit_price),
          discount_pct: Number(it.discount_pct ?? 0),
          tax_code_id: it.tax_code_id ?? undefined,
        })),
      );
      setNextKey(existing.items.length + 1);
    }
  }

  const customer = customers?.find((c) => c.id === customerId);
  const patch = (key: number, p: Partial<ItemRow>) =>
    setItems((rows) => rows.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const pickProduct = (key: number, productId: string) => {
    const p = products?.find((x) => x.id === productId);
    if (!p) return;
    patch(key, {
      product_id: p.id,
      description: p.name,
      unit_price: Number(p.unit_price ?? 0),
      tax_code_id: p.default_tax_code_id ?? undefined,
    });
  };

  const lineAmount = (it: ItemRow) => {
    const gross = it.qty * it.unit_price;
    const disc = (gross * it.discount_pct) / 100;
    const rate = latestRate(taxCodes?.find((t) => t.id === it.tax_code_id));
    return { disc, total: gross - disc + (gross - disc) * (rate / 100) };
  };

  const totals = useMemo(() => {
    let subtotal = 0, discount = 0, tax = 0;
    for (const it of items) {
      const gross = it.qty * it.unit_price;
      const disc = (gross * it.discount_pct) / 100;
      const rate = latestRate(taxCodes?.find((t) => t.id === it.tax_code_id));
      subtotal += gross; discount += disc; tax += (gross - disc) * (rate / 100);
    }
    return { subtotal, discount, tax, total: subtotal - discount + tax + otherCost };
  }, [items, taxCodes, otherCost]);

  const valid = Boolean(customerId) && items.some((it) => it.description.trim() && it.qty > 0);
  const editable = !existing || ["draft", "sent", "accepted"].includes(existing.status);

  const payload = (send: boolean) => ({
    customer_id: customerId,
    quote_date: quoteDate.format("YYYY-MM-DD"),
    valid_until: validUntil.format("YYYY-MM-DD"),
    reference: reference || undefined,
    payment_terms: terms,
    other_cost: otherCost,
    notes: notes || undefined,
    send,
    items: items
      .filter((it) => it.description.trim())
      .map((it) => ({
        product_id: it.product_id,
        description: it.description,
        qty: it.qty,
        unit_price: it.unit_price,
        discount_pct: it.discount_pct,
        tax_code_id: it.tax_code_id,
      })),
  });

  const submit = async (send: boolean) => {
    try {
      const q = (await save.mutateAsync(payload(send))) as QuoteDetail;
      if (files.length) await uploadPendingAttachments("sales_quote", q.id, files);
      message.success(send ? "Penawaran dikirim" : isEdit ? "Perubahan tersimpan" : "Draft tersimpan");
      router.push(`/app/sales/quotes/${q.id}`);
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal menyimpan penawaran");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/sales/quotes" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-3.5" /> Sales
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/sales/quotes" className="hover:text-bo-ink">Penawaran</Link>
        <span className="text-bo-receding">/</span> {isEdit ? "Edit" : "Tambah"}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-bo-ink">
          {isEdit ? `Edit ${existing?.doc_no ?? "Penawaran"}` : "Buat Penawaran"}
        </h1>
        <div className="flex items-center gap-2">
          <PillButton onClick={() => router.back()}>Batal</PillButton>
          {isEdit ? (
            <>
              <PillButton disabled={!valid || save.isPending || !editable} onClick={() => submit(false)}>
                Perbarui Draft
              </PillButton>
              <PillButton variant="accent" disabled={!valid || save.isPending || !editable} onClick={() => submit(false)}>
                Simpan Perubahan
              </PillButton>
            </>
          ) : (
            <>
              <PillButton disabled={!valid || save.isPending} onClick={() => submit(false)}>
                Simpan Draft
              </PillButton>
              <PillButton variant="accent" disabled={!valid || save.isPending} onClick={() => submit(true)}>
                Kirim Penawaran
              </PillButton>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_320px] gap-4">
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Informasi Penawaran</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <FieldLabel required>Pelanggan</FieldLabel>
                <Select
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  placeholder="Pilih pelanggan"
                  value={customerId}
                  onChange={(v) => {
                    setCustomerId(v);
                    const c = customers?.find((x) => x.id === v);
                    if (c?.payment_terms != null) {
                      setTerms(c.payment_terms);
                      setValidUntil(quoteDate.add(c.payment_terms, "day"));
                    }
                  }}
                  options={customers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
                />
              </div>
              <div>
                <FieldLabel>Referensi</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="PO-2025-xxx / referensi pelanggan"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Tanggal</FieldLabel>
                <DatePicker
                  className="w-full"
                  value={quoteDate}
                  onChange={(d) => {
                    if (!d) return;
                    setQuoteDate(d);
                    setValidUntil(d.add(terms, "day"));
                  }}
                  format="DD/MM/YYYY"
                />
              </div>
              <div>
                <FieldLabel required>Berlaku Hingga</FieldLabel>
                <DatePicker
                  className="w-full"
                  value={validUntil}
                  onChange={(d) => d && setValidUntil(d)}
                  format="DD/MM/YYYY"
                />
              </div>
              <div>
                <FieldLabel>Syarat Pembayaran</FieldLabel>
                <Select
                  className="w-full"
                  value={terms}
                  onChange={(t) => { setTerms(t); setValidUntil(quoteDate.add(t, "day")); }}
                  options={TERMS}
                />
              </div>
              <div>
                <FieldLabel>Mata Uang</FieldLabel>
                <Select className="w-full" value="IDR" disabled options={[{ value: "IDR" }]} />
              </div>
            </div>
            {customer && (customer.billing_address || customer.npwp) && (
              <p className="mt-4 border-t border-bo-border pt-3 text-xs text-bo-muted">
                Kepada: {[customer.billing_address, customer.npwp && `NPWP ${customer.npwp}`]
                  .filter(Boolean).join(" · ")}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Item</h2>
            <div className="mt-3 grid grid-cols-[32px_1fr_80px_110px_90px_100px_90px_32px] gap-2 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
              <span>No</span>
              <span>Item</span>
              <span className="text-left">Qty</span>
              <span className="text-left">Harga</span>
              <span className="text-left">Diskon %</span>
              <span>Pajak</span>
              <span className="text-left">Jumlah</span>
              <span />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              {items.map((it, i) => {
                const prod = products?.find((p) => p.id === it.product_id);
                return (
                  <div
                    key={it.key}
                    className="grid grid-cols-[32px_1fr_80px_110px_90px_100px_90px_32px] items-center gap-2"
                  >
                    <span className="text-xs text-bo-muted">{i + 1}</span>
                    <AutoComplete
                      className="w-full"
                      value={it.product_id ? `${prod?.name} (${prod?.code ?? "-"})` : it.description}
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
                    <NumInput value={it.qty} onChange={(v) => patch(it.key, { qty: v })} />
                    <NumInput value={it.unit_price} onChange={(v) => patch(it.key, { unit_price: v })} />
                    <NumInput value={it.discount_pct} onChange={(v) => patch(it.key, { discount_pct: v })} />
                    <Select
                      size="small"
                      className="w-full"
                      placeholder="-"
                      allowClear
                      value={it.tax_code_id}
                      onChange={(v) => patch(it.key, { tax_code_id: v })}
                      options={taxCodes?.map((t) => ({
                        value: t.id,
                        label: `${t.code} ${latestRate(t)}%`,
                      }))}
                    />
                    <div className="text-left text-[13px] font-medium text-bo-ink">
                      {rp(lineAmount(it).total)}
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
            <div className="mt-3 flex items-center gap-4 border-t border-bo-border pt-3">
              <button
                onClick={() => {
                  setItems((r) => [...r, blankRow(nextKey)]);
                  setNextKey((k) => k + 1);
                }}
                className="flex items-center gap-1 text-[13px] font-medium text-bo-accent hover:underline"
              >
                <Plus className="size-3.5" /> Tambah Item
              </button>
              <button
                onClick={() => {
                  setItems((r) => [...r, { ...blankRow(nextKey), qty: 1 }]);
                  setNextKey((k) => k + 1);
                }}
                className="text-[13px] text-bo-muted hover:text-bo-ink"
              >
                Tambah baris keterangan
              </button>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Ringkasan</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Subtotal" value={rp(totals.subtotal)} />
              <Row label="Diskon" value={totals.discount ? `- ${rp(totals.discount)}` : rp(0)} />
              <Row label="PPN" value={rp(totals.tax)} />
              <div className="flex items-center justify-between">
                <span className="text-bo-muted">Biaya Lainnya</span>
                <span className="w-24"><NumInput value={otherCost} onChange={setOtherCost} /></span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-bo-border pt-3">
                <span className="text-sm font-semibold text-bo-ink">Total</span>
                <span className="font-display text-xl font-semibold text-bo-ink">
                  {rp(totals.total)}
                </span>
              </div>
            </div>
          </section>
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Catatan</h2>
            <textarea
              className="mt-2 w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
              rows={3}
              placeholder="Syarat & ketentuan penawaran…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </section>
          <PendingAttachmentPicker files={files} onChange={setFiles} />
        </div>
      </div>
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
