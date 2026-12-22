"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AutoComplete, DatePicker, Modal, Select, message } from "antd";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import dayjs from "dayjs";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import {
  useContactMutation,
  useCustomers,
  useInvoice,
  useInvoiceAction,
  useInvoiceMutation,
  useProducts,
  useTaxCodes,
} from "@/lib/hooks";
import { rp } from "@/lib/format";
import type { InvoiceDetail, TaxCode } from "@/lib/api";
import { ApiRequestError, api } from "@/lib/fetcher";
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

const latestRate = (tc: TaxCode | undefined) => {
  const r = tc?.rates?.[0];
  return r ? Number(r.rate) : 0;
};

export function InvoiceForm({ invoiceId }: { invoiceId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEdit = Boolean(invoiceId);
  const { data: existing } = useInvoice(invoiceId ?? "");
  const { data: customers } = useCustomers();
  const { data: products } = useProducts();
  const { data: taxCodes } = useTaxCodes();
  const save = useInvoiceMutation(invoiceId);
  const post = useInvoiceAction(invoiceId ?? "", "post");

  const [loaded, setLoaded] = useState(false);
  const [customerId, setCustomerId] = useState<string | undefined>(
    searchParams.get("customer_id") ?? undefined,
  );
  const [reference, setReference] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(dayjs());
  const [dueDate, setDueDate] = useState(dayjs().add(30, "day"));
  const [terms, setTerms] = useState(30);
  const [items, setItems] = useState<ItemRow[]>([blankRow(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [notes, setNotes] = useState("");
  const [notesOpen, setNotesOpen] = useState(false);
  const [postConfirm, setPostConfirm] = useState(false);
  const [otherCost, setOtherCost] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [custSearch, setCustSearch] = useState("");
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [newCustInitial, setNewCustInitial] = useState("");

  // Prefill when editing an existing draft.
  if (isEdit && existing && !loaded) {
    setLoaded(true);
    setCustomerId(existing.customer.id);
    setReference(existing.notes ?? "");
    setInvoiceDate(dayjs(existing.invoice_date));
    setDueDate(dayjs(existing.due_date));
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
          discount: Number(it.discount),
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

  const applyTerms = (t: number) => {
    setTerms(t);
    setDueDate(invoiceDate.add(t, "day"));
  };

  // Client-side totals mirror computeItems in the backend; server stays authoritative.
  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let tax = 0;
    for (const it of items) {
      const base = it.qty * it.unit_price - it.discount;
      const rate = latestRate(taxCodes?.find((t) => t.id === it.tax_code_id));
      const t = base * (rate / 100);
      subtotal += it.qty * it.unit_price;
      discount += it.discount;
      tax += t;
    }
    return { subtotal, discount, tax, total: subtotal - discount + tax + otherCost };
  }, [items, taxCodes, otherCost]);

  const valid = Boolean(customerId) && items.some((it) => it.description.trim() && it.qty > 0);

  const payload = () => ({
    customer_id: customerId,
    invoice_date: invoiceDate.format("YYYY-MM-DD"),
    due_date: dueDate.format("YYYY-MM-DD"),
    notes: [reference, notes].filter(Boolean).join("\n") || undefined,
    other_cost: otherCost,
    items: items
      .filter((it) => it.description.trim())
      .map((it) => ({
        product_id: it.product_id,
        description: it.description,
        qty: it.qty,
        unit_price: it.unit_price,
        discount: it.discount,
        tax_code_id: it.tax_code_id,
      })),
  });

  const failMsg = (e: unknown) =>
    message.error(e instanceof ApiRequestError ? e.message : "Gagal menyimpan invoice");

  const saveDraft = async (thenPost = false) => {
    try {
      const inv = (await save.mutateAsync(payload())) as InvoiceDetail;
      if (files.length) await uploadPendingAttachments("sales_invoice", inv.id, files);
      if (thenPost) {
        await api(`sales-invoices/${inv.id}/post`, { method: "POST" });
        message.success("Invoice diposting");
      } else {
        message.success("Draft tersimpan");
      }
      router.push(`/app/sales/invoices/${inv.id}`);
    } catch (e) {
      failMsg(e);
    }
  };

  const busy = save.isPending || post.isPending;

  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/sales/invoices" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-3.5" /> Sales
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/sales/invoices" className="hover:text-bo-ink">
          Invoice
        </Link>
        <span className="text-bo-receding">/</span> {isEdit ? "Edit Draft" : "Buat Baru"}
        <span className="ml-1 rounded-md bg-bo-sand px-2 py-0.5 text-[11px] font-medium text-bo-muted">
          Draft
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-bo-ink">
          {isEdit ? `Edit ${existing?.doc_no ?? "Invoice"}` : "Invoice Baru"}
        </h1>
        <div className="flex items-center gap-2">
          <PillButton onClick={() => router.back()}>Batal</PillButton>
          <PillButton disabled={!valid || busy} onClick={() => saveDraft(false)}>
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            disabled={!valid || busy}
            onClick={() => setPostConfirm(true)}
          >
            Posting Invoice
          </PillButton>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_320px] gap-4">
        {/* Left */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Informasi Invoice</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <FieldLabel required>Pelanggan</FieldLabel>
                <Select
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  placeholder="Pilih pelanggan"
                  value={customerId}
                  searchValue={custSearch}
                  onSearch={setCustSearch}
                  onChange={(v) => {
                    setCustomerId(v);
                    const c = customers?.find((x) => x.id === v);
                    if (c?.payment_terms != null) applyTerms(c.payment_terms);
                  }}
                  popupRender={(menu) => (
                    <>
                      {menu}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setNewCustInitial(custSearch.trim());
                          setNewCustomerOpen(true);
                        }}
                        className="flex w-full items-center gap-1.5 border-t border-bo-border px-3 py-2 text-left text-[13px] font-medium text-bo-accent hover:bg-bo-canvas"
                      >
                        <Plus className="size-3.5" />
                        {custSearch.trim()
                          ? `Tambah pelanggan "${custSearch.trim()}"`
                          : "Tambah pelanggan baru"}
                      </button>
                    </>
                  )}
                  options={customers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
                />
              </div>
              <div>
                <FieldLabel>Referensi</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="No. PO / referensi pelanggan"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Tanggal Invoice</FieldLabel>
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
                <Select
                  className="w-full"
                  value={terms}
                  onChange={applyTerms}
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
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </section>

          {/* Items */}
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Item</h2>
            <div className="mt-3 grid grid-cols-[32px_1fr_80px_110px_110px_100px_90px_32px] gap-2 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
              <span>No</span>
              <span>Item</span>
              <span className="text-left">Qty</span>
              <span className="text-left">Harga</span>
              <span className="text-left">Diskon</span>
              <span>Pajak</span>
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
                    className="grid grid-cols-[32px_1fr_80px_110px_110px_100px_90px_32px] items-center gap-2"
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
                    <NumInput value={it.discount} onChange={(v) => patch(it.key, { discount: v })} />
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
            <div className="mt-3 flex items-center gap-4 border-t border-bo-border pt-3">
              <button
                onClick={() => {
                  setItems((r) => [...r, blankRow(nextKey)]);
                  setNextKey((k) => k + 1);
                }}
                className="flex items-center gap-1 text-[13px] font-medium text-bo-accent hover:underline"
              >
                <Plus className="size-3.5" /> Tambah Baris
              </button>
              <button
                onClick={() => setNotesOpen(true)}
                className="text-[13px] text-bo-muted hover:text-bo-ink"
              >
                Tambah baris keterangan / catatan
              </button>
            </div>
            {notesOpen && (
              <textarea
                className="mt-3 w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                rows={2}
                placeholder="Catatan untuk pelanggan…"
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
              <Row label="Subtotal" value={rp(totals.subtotal)} />
              <Row label="Diskon" value={totals.discount ? `- ${rp(totals.discount)}` : rp(0)} />
              <Row label="Pajak (PPN 11%)" value={rp(totals.tax)} />
              <div className="flex items-center justify-between">
                <span className="text-bo-muted">Biaya Lainnya</span>
                <span className="w-24">
                  <input
                    className="h-8 w-full rounded-md border border-bo-border bg-bo-surface px-2 text-left text-xs text-bo-ink outline-none focus:border-bo-accent"
                    value={otherCost === 0 ? "" : otherCost.toLocaleString("id-ID")}
                    placeholder="0"
                    onChange={(e) => {
                      const n = Number(e.target.value.replace(/[^\d.,-]/g, "").replace(/\./g, "").replace(",", "."));
                      setOtherCost(Number.isFinite(n) ? n : 0);
                    }}
                  />
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-bo-border pt-3">
                <span className="text-sm font-semibold text-bo-ink">Total</span>
                <span className="font-display text-xl font-semibold text-bo-ink">
                  {rp(totals.total)}
                </span>
              </div>
            </div>
          </section>
          <PendingAttachmentPicker files={files} onChange={setFiles} />
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Catatan</h2>
            <p className="mt-2 text-xs leading-relaxed text-bo-muted">
              Invoice akan memposting jurnal: <b>Piutang (D) / Pendapatan + PPN Keluaran (K)</b>.
              Status pembayaran diperbarui saat pembayaran dicatat.
            </p>
          </section>
        </div>
      </div>

      <Modal
        open={postConfirm}
        onCancel={() => setPostConfirm(false)}
        title="Posting Invoice"
        footer={null}
        width={420}
      >
        <div className="rounded-lg bg-bo-canvas p-3 text-[13px]">
          <div className="flex justify-between py-1">
            <span className="text-bo-muted">Dr Piutang Usaha</span>
            <span className="font-medium">{rp(totals.total)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-bo-muted">Cr Pendapatan</span>
            <span className="font-medium">{rp(totals.subtotal - totals.discount)}</span>
          </div>
          {totals.tax > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-bo-muted">Cr PPN Keluaran</span>
              <span className="font-medium">{rp(totals.tax)}</span>
            </div>
          )}
        </div>
        <p className="mt-3 text-xs text-bo-muted">
          Invoice yang diposting tidak bisa diedit — pembatalan lewat void (jurnal pembalik).
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <PillButton onClick={() => setPostConfirm(false)}>Batal</PillButton>
          <PillButton
            variant="accent"
            disabled={busy}
            onClick={() => {
              setPostConfirm(false);
              saveDraft(true);
            }}
          >
            Posting {rp(totals.total)}
          </PillButton>
        </div>
      </Modal>

      <NewCustomerModal
        open={newCustomerOpen}
        initialName={newCustInitial}
        onClose={() => setNewCustomerOpen(false)}
        onCreated={(id, terms) => {
          setNewCustomerOpen(false);
          setCustomerId(id);
          if (terms != null) applyTerms(terms);
        }}
      />
    </div>
  );
}

function NewCustomerModal({
  open,
  initialName,
  onClose,
  onCreated,
}: {
  open: boolean;
  initialName: string;
  onClose: () => void;
  onCreated: (id: string, paymentTerms: number | null) => void;
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [npwp, setNpwp] = useState("");
  const mut = useContactMutation();

  useEffect(() => {
    if (open) setName(initialName);
  }, [open, initialName]);

  const submit = () => {
    if (!name.trim()) {
      message.warning("Nama pelanggan wajib diisi");
      return;
    }
    mut.mutate(
      {
        name: name.trim(),
        is_customer: true,
        is_supplier: false,
        email: email || undefined,
        phone: phone || undefined,
        npwp: npwp || undefined,
      },
      {
        onSuccess: (c) => {
          message.success(`Pelanggan ${c.name} tersimpan`);
          onCreated(c.id, c.payment_terms ?? null);
        },
        onError: (e) => message.error(e instanceof Error ? e.message : "Gagal menyimpan pelanggan"),
      },
    );
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Pelanggan Baru" width={440} destroyOnHidden>
      <div className="mt-2 space-y-3">
        <div>
          <FieldLabel>Nama Pelanggan *</FieldLabel>
          <input
            className={inputCls}
            placeholder="cth. CV Maju Jaya"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Email</FieldLabel>
            <input className={inputCls} placeholder="email@contoh.co.id" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Telepon</FieldLabel>
            <input className={inputCls} placeholder="+62 …" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>
        <div>
          <FieldLabel>NPWP</FieldLabel>
          <input className={inputCls} placeholder="01.234.567.8-012.345" value={npwp} onChange={(e) => setNpwp(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <PillButton onClick={onClose}>Batal</PillButton>
          <PillButton variant="accent" onClick={submit} disabled={mut.isPending}>
            {mut.isPending ? "Menyimpan…" : "Simpan Pelanggan"}
          </PillButton>
        </div>
      </div>
    </Modal>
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
