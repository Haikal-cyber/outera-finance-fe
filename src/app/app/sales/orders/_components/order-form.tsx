"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AutoComplete, DatePicker, Select, message } from "antd";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { PendingAttachmentPicker, uploadPendingAttachments } from "@/components/attachments";
import dayjs from "dayjs";
import { FieldLabel, PillButton } from "@/components/app-ui";
import {
  useCustomers,
  useOrderMutation,
  useProducts,
  useSalesOrder,
  useSalesQuotes,
  useTaxCodes,
} from "@/lib/hooks";
import { rp } from "@/lib/format";
import type { SalesOrderDetail, TaxCode } from "@/lib/api";
import { ApiRequestError } from "@/lib/fetcher";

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

export function OrderForm({ orderId }: { orderId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEdit = Boolean(orderId);
  const { data: existing } = useSalesOrder(orderId);
  const { data: customers } = useCustomers();
  const { data: products } = useProducts();
  const { data: taxCodes } = useTaxCodes();
  const { data: openQuotes } = useSalesQuotes({ status: "sent", limit: 100 });
  const { data: acceptedQuotes } = useSalesQuotes({ status: "accepted", limit: 100 });
  const save = useOrderMutation(orderId);

  const [loaded, setLoaded] = useState(false);
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [quoteId, setQuoteId] = useState<string | undefined>(
    searchParams.get("quote_id") ?? undefined,
  );
  const [orderDate, setOrderDate] = useState(dayjs());
  const [estDelivery, setEstDelivery] = useState<dayjs.Dayjs | null>(dayjs().add(7, "day"));
  const [terms, setTerms] = useState(30);
  const [items, setItems] = useState<ItemRow[]>([blankRow(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [notes, setNotes] = useState("");
  const [otherCost, setOtherCost] = useState(0);
  const [files, setFiles] = useState<File[]>([]);

  if (isEdit && existing && !loaded) {
    setLoaded(true);
    setCustomerId(existing.customer.id);
    setQuoteId(existing.quote?.id);
    setOrderDate(dayjs(existing.order_date));
    setEstDelivery(existing.est_delivery ? dayjs(existing.est_delivery) : null);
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

  const pickQuote = (qid: string | undefined) => {
    setQuoteId(qid);
    if (!qid) return;
    const q = [...(openQuotes?.data ?? []), ...(acceptedQuotes?.data ?? [])].find((x) => x.id === qid);
    if (q) setCustomerId(q.customer.id);
  };

  const lineTotal = (it: ItemRow) => {
    const gross = it.qty * it.unit_price;
    const disc = (gross * it.discount_pct) / 100;
    const rate = latestRate(taxCodes?.find((t) => t.id === it.tax_code_id));
    return gross - disc + (gross - disc) * (rate / 100);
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

  const payload = (confirm: boolean) => ({
    customer_id: customerId,
    quote_id: quoteId,
    order_date: orderDate.format("YYYY-MM-DD"),
    est_delivery: estDelivery?.format("YYYY-MM-DD"),
    payment_terms: terms,
    other_cost: otherCost,
    notes: notes || undefined,
    confirm,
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

  const submit = async (confirm: boolean) => {
    try {
      const so = (await save.mutateAsync(payload(confirm))) as SalesOrderDetail;
      if (files.length) await uploadPendingAttachments("sales_order", so.id, files);
      message.success(confirm ? "Sales Order dikonfirmasi — stok direservasi" : isEdit ? "Perubahan tersimpan" : "Draft tersimpan");
      router.push(`/app/sales/orders/${so.id}`);
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal menyimpan Sales Order");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/sales/orders" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-3.5" /> Sales
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/sales/orders" className="hover:text-bo-ink">Sales Order</Link>
        <span className="text-bo-receding">/</span> {isEdit ? "Edit" : "Buat Baru"}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-bo-ink">
          {isEdit ? `Edit ${existing?.doc_no ?? "Sales Order"}` : "Buat Sales Order"}
        </h1>
        <div className="flex items-center gap-2">
          <PillButton onClick={() => router.back()}>Batal</PillButton>
          <PillButton disabled={!valid || save.isPending} onClick={() => submit(false)}>
            Simpan Draft
          </PillButton>
          <PillButton variant="accent" disabled={!valid || save.isPending} onClick={() => submit(true)}>
            {isEdit ? "Simpan & Konfirmasi" : "Konfirmasi SO"}
          </PillButton>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_320px] gap-4">
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Informasi Sales Order</h2>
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
                    if (c?.payment_terms != null) setTerms(c.payment_terms);
                  }}
                  options={customers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
                />
              </div>
              <div>
                <FieldLabel>Ref. Penawaran</FieldLabel>
                <Select
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  placeholder="Pilih penawaran (opsional)"
                  allowClear
                  value={quoteId}
                  onChange={pickQuote}
                  options={[...(openQuotes?.data ?? []), ...(acceptedQuotes?.data ?? [])].map((q) => ({
                    value: q.id,
                    label: `${q.doc_no} — ${q.customer.name}`,
                  }))}
                />
              </div>
              <div>
                <FieldLabel required>Tanggal Order</FieldLabel>
                <DatePicker
                  className="w-full"
                  value={orderDate}
                  onChange={(d) => d && setOrderDate(d)}
                  format="DD/MM/YYYY"
                />
              </div>
              <div>
                <FieldLabel>Estimasi Kirim</FieldLabel>
                <DatePicker
                  className="w-full"
                  value={estDelivery}
                  onChange={(d) => setEstDelivery(d)}
                  format="DD/MM/YYYY"
                />
              </div>
              <div>
                <FieldLabel>Syarat Pembayaran</FieldLabel>
                <Select className="w-full" value={terms} onChange={setTerms} options={TERMS} />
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
                      placeholder="Produk / Jasa"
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
                      {rp(lineTotal(it))}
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
                  setItems((r) => [...r, blankRow(nextKey)]);
                  setNextKey((k) => k + 1);
                }}
                className="text-[13px] text-bo-muted hover:text-bo-ink"
              >
                Tambah baris keterangan / catatan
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
              <Row label="Pajak (PPN 11%)" value={rp(totals.tax)} />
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
              placeholder="Catatan untuk SO…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </section>
          <PendingAttachmentPicker files={files} onChange={setFiles} />
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <p className="text-[11px] leading-relaxed text-bo-receding">
              Sales Order tidak memposting jurnal — stok direservasi untuk item. Buat Pengiriman
              dari SO ini untuk memproses kirim barang.
            </p>
          </section>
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
