"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, InputNumber, Select, Skeleton, message } from "antd";
import { CheckCircle2, Info, Save } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCashAccounts, useCompanies, useCreateSupplierPayment, useOpenPayables, useSuppliers } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import type { CashBankAccount, PaymentMethod } from "@/lib/api";
import { ApiRequestError } from "@/lib/fetcher";
import { PendingAttachmentPicker, uploadPendingAttachments } from "@/components/attachments";
import { SUPPLIER_DEDUCTION_KINDS, DeductionRows, type DeductionRow } from "@/components/payment-deductions";
import { PayStatusPill } from "@/app/app/sales/payments/_components/shared";

const METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "giro", label: "Cek/Giro" },
  { value: "other", label: "QRIS" },
];

const num = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function NewSupplierPaymentPage() {
  const router = useRouter();
  const { data: suppliers } = useSuppliers();
  const { data: accounts } = useCashAccounts();
  const { data: companies } = useCompanies();
  const create = useCreateSupplierPayment();

  const [supplierId, setSupplierId] = useState<string>();
  const [date, setDate] = useState(dayjs());
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [cashAccountId, setCashAccountId] = useState<string>();
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [allocs, setAllocs] = useState<Record<string, number>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [deductions, setDeductions] = useState<DeductionRow[]>([]);

  const { data: payables, isLoading: payLoading } = useOpenPayables(supplierId);
  const companyName = companies?.data.find((c) => c.id === companies?.current)?.name;

  useEffect(() => setAllocs({}), [supplierId]);
  useEffect(() => {
    if (!cashAccountId && accounts?.length) setCashAccountId(accounts[0].id);
  }, [accounts, cashAccountId]);

  const allocated = payables?.reduce((s, p) => s + (allocs[p.id] ?? 0), 0) ?? 0;
  const payAmount = amount ?? 0;
  const dedTotal = deductions.reduce((s, d) => s + d.amount, 0);
  const unallocated = Math.max(0, payAmount + dedTotal - allocated);
  const totalPayable = payables?.reduce((s, p) => s + num(p.outstanding), 0) ?? 0;
  const cashLabel = accounts?.find((a) => a.id === cashAccountId)?.bank_name ?? "Kas & Bank";

  /** Isi alokasi berurutan per jatuh tempo sampai jumlah pembayaran habis. */
  const fillProportional = () => {
    if (!payables) return;
    let remaining = payAmount + dedTotal;
    const next: Record<string, number> = {};
    for (const p of payables) {
      const a = Math.min(num(p.outstanding), Math.max(0, remaining));
      next[p.id] = a;
      remaining -= a;
    }
    setAllocs(next);
  };

  const submit = async () => {
    if (!supplierId) return message.error("Pilih pemasok dulu");
    if (!payAmount || payAmount <= 0) return message.error("Isi jumlah pembayaran");
    if (!cashAccountId) return message.error("Pilih rekening tujuan");
    if (deductions.some((d) => d.amount > 0 && !d.account_id)) {
      return message.error("Pilih akun untuk setiap potongan");
    }
    try {
      const res = (await create.mutateAsync({
        supplier_id: supplierId,
        payment_date: date.format("YYYY-MM-DD"),
        amount: payAmount,
        method,
        cash_account_id: cashAccountId,
        reference: reference || undefined,
        notes: notes || undefined,
        allocations:
          payables
            ?.filter((p) => (allocs[p.id] ?? 0) > 0)
            .map((p) => ({ invoice_id: p.invoice_id, amount: allocs[p.id] })) ?? [],
        deductions: deductions
          .filter((d) => d.amount > 0 && d.account_id)
          .map((d) => ({ kind: d.kind, account_id: d.account_id!, amount: d.amount })),
      })) as { id: string; doc_no?: string };
      if (files.length) {
        try {
          await uploadPendingAttachments("supplier_payment", res.id, files);
        } catch {
          message.warning("Pembayaran tersimpan, tapi sebagian lampiran gagal diupload");
        }
      }
      message.success(`Pembayaran ${res.doc_no ?? ""} ter-posting`);
      router.push(`/app/purchases/payments/${res.id}`);
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal menyimpan pembayaran");
    }
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Purchases <span className="mx-1 text-bo-receding">/</span> Pembayaran Supplier
        <span className="mx-1 text-bo-receding">/</span> Baru
      </div>

      <div className="mt-1 mb-4 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">
            Pembayaran Supplier Baru
          </h1>
          <p className="mt-1 text-[13px] text-bo-muted">{companyName ?? "…"} · Draft disimpan otomatis</p>
        </div>
        <div className="flex items-center gap-2">
          <PillButton
            icon={<Save className="size-[13px]" />}
            disabled
            title="Draft pembayaran belum didukung backend — pembayaran dibuat langsung ter-posting"
          >
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<CheckCircle2 className="size-[13px]" />}
            disabled={create.isPending}
            onClick={submit}
          >
            Posting Pembayaran
          </PillButton>
        </div>
      </div>

      <div className="grid grid-cols-[380px_1fr] gap-5">
        {/* Left column */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-3 text-sm font-semibold text-bo-ink">Detail Pembayaran</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Pemasok" required className="col-span-2">
                <Select
                  size="large"
                  className="w-full"
                  showSearch
                  optionFilterProp="label"
                  placeholder="Pilih pemasok"
                  value={supplierId}
                  onChange={setSupplierId}
                  options={suppliers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
                />
              </Field>
              <Field label="Tanggal" required>
                <DatePicker
                  size="large"
                  className="w-full"
                  format="DD/MM/YYYY"
                  value={date}
                  onChange={(d) => d && setDate(d)}
                  allowClear={false}
                />
              </Field>
              <Field label="Metode">
                <Select
                  size="large"
                  className="w-full"
                  value={method}
                  onChange={setMethod}
                  options={METHOD_OPTIONS}
                />
              </Field>
              <Field label="Rekening Tujuan" required>
                <Select
                  size="large"
                  className="w-full"
                  value={cashAccountId}
                  onChange={setCashAccountId}
                  options={accounts?.map((a: CashBankAccount) => ({
                    value: a.id,
                    label: `${a.bank_name ?? a.account.name}${a.account_no ? ` — ${a.account_no}` : ""}`,
                  })) ?? []}
                />
              </Field>
              <Field label="No. Referensi">
                <input
                  className="h-10 w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                  placeholder="TRF-…"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </Field>
              <Field label="Catatan" className="col-span-2">
                <textarea
                  className="w-full rounded-lg border border-bo-border bg-bo-surface px-3 py-2 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                  rows={2}
                  placeholder="Pembayaran tagihan pemasok…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              <Field label="Jumlah Dibayar" required className="col-span-2">
                <InputNumber
                  size="large"
                  className="!h-11 w-full !rounded-lg !border-bo-border-strong text-base font-medium [&_.ant-input-number-input]:!text-base [&_.ant-input-number-input]:font-medium"
                  prefix="Rp"
                  min={0}
                  value={amount}
                  onChange={(v) => setAmount(typeof v === "number" ? v : null)}
                  formatter={(v) => thousandFmt(v as number)}
                  parser={(v) => Number((v ?? "").replace(/\./g, "")) as 0}
                  placeholder="Rp 0"
                />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-bo-ink">Ringkasan Alokasi</span>
              <span className="text-[11px] text-bo-receding">IDR</span>
            </div>
            <SummaryRow label="Jumlah dibayar" value={rp(payAmount)} />
            <SummaryRow label="Potongan" value={dedTotal > 0 ? `+ ${rp(dedTotal)}` : rp(0)} />
            <SummaryRow label="Total dialokasikan" value={rp(allocated)} />
            <SummaryRow label="Sisa uang muka" value={rp(unallocated)} />
            <SummaryRow label="Total hutang pemasok" value={rp(totalPayable)} />
          </section>

          <PendingAttachmentPicker files={files} onChange={setFiles} />
        </div>

        {/* Right column — allocation table */}
        <div className="flex flex-col gap-4 self-start">
        <section className="self-start rounded-xl border border-bo-border bg-bo-surface">
          <div className="flex items-center justify-between border-b border-bo-border px-[18px] py-3">
            <span className="text-sm font-semibold text-bo-ink">Alokasi ke Tagihan Terbuka</span>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-bo-receding">Urut: Jatuh tempo</span>
              <button
                onClick={fillProportional}
                disabled={!payables?.length || payAmount <= 0}
                className="rounded-full bg-bo-accent px-2.5 py-[3px] font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                Isi proporsional
              </button>
            </div>
          </div>

          <div className="px-[18px] py-1.5">
            <div className="grid grid-cols-[48px_150px_1fr_1fr_110px_130px_90px] gap-3 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
              <span>No</span>
              <span>No Tagihan</span>
              <span>Tanggal</span>
              <span>Jatuh Tempo</span>
              <span className="text-left">Sisa</span>
              <span className="text-left">Alokasi</span>
              <span className="text-left">Status</span>
            </div>
            {!supplierId ? (
              <div className="py-12 text-center text-[13px] text-bo-receding">
                Pilih pemasok untuk memuat tagihan terbuka
              </div>
            ) : payLoading ? (
              <div className="py-4">
                <Skeleton active paragraph={{ rows: 3 }} />
              </div>
            ) : !payables?.length ? (
              <div className="py-12 text-center text-[13px] text-bo-receding">
                Pemasok ini tidak punya tagihan terbuka — pembayaran dicatat sebagai uang muka
              </div>
            ) : (
              payables.map((p, i) => {
                const allocAmt = allocs[p.id] ?? 0;
                const outstanding = num(p.outstanding);
                const rowStatus =
                  allocAmt >= outstanding && outstanding > 0
                    ? "paid"
                    : allocAmt > 0
                      ? "partial"
                      : p.invoice.status;
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-[48px_150px_1fr_1fr_110px_130px_90px] items-center gap-3 border-b border-bo-border py-[11px] text-[13px] last:border-0"
                  >
                    <span className="text-bo-muted">{i + 1}</span>
                    <span className="font-medium text-bo-ink">{p.invoice.doc_no}</span>
                    <span className="text-bo-muted">{dateFmt(p.invoice.invoice_date)}</span>
                    <span className="text-bo-muted">{dateFmt(p.due_date)}</span>
                    <span className="text-left text-bo-ink">{rp(outstanding)}</span>
                    <InputNumber
                      size="small"
                      className="!h-8 w-full text-xs [&_.ant-input-number-input]:!text-left"
                      min={0}
                      max={outstanding}
                      value={allocs[p.id] ?? undefined}
                      onChange={(v) =>
                        setAllocs((prev) => ({ ...prev, [p.id]: Number(v ?? 0) }))
                      }
                      formatter={(v) => (v === undefined ? "" : `Rp ${thousandFmt(v as number)}`)}
                      parser={(v) => Number((v ?? "").replace(/[^\d]/g, "")) as 0}
                      placeholder="—"
                    />
                    <span className="text-left">
                      <PayStatusPill status={rowStatus} />
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {allocated > 0 && unallocated === 0 && payAmount > 0 ? (
            <div className="flex items-center gap-2 border-t border-bo-border bg-[#e3ebff]/60 px-[18px] py-2.5">
              <Info className="size-[13px] shrink-0 text-bo-info" />
              <p className="text-[11px] leading-normal text-bo-muted">
                <span className="text-bo-success">✓</span> Pembayaran seimbang dengan tagihan terpilih
                {" · "}Dr Utang Usaha {rp(allocated)} / Cr Kas &amp; Bank ({cashLabel}) {rp(payAmount)}
              </p>
            </div>
          ) : unallocated > 0 ? (
            <div className="flex items-start gap-2 border-t border-bo-border bg-bo-cream px-[18px] py-2.5">
              <Info className="mt-0.5 size-[13px] shrink-0 text-bo-info" />
              <p className="text-[11px] leading-normal text-bo-muted">
                Sisa pembayaran {rp(unallocated)} akan dicatat sebagai{" "}
                <span className="font-medium text-bo-ink">uang muka pemasok</span>.
              </p>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
          <div className="mb-2.5">
            <span className="text-sm font-semibold text-bo-ink">Potongan</span>
          </div>
          <DeductionRows rows={deductions} onChange={setDeductions} kinds={SUPPLIER_DEDUCTION_KINDS} />
          {dedTotal > 0 && (
            <p className="mt-2.5 text-[11px] text-bo-muted">
              Potongan menambah kapasitas pelunasan — alokasi bisa melebihi uang dibayar
              sebesar {rp(dedTotal)}.
            </p>
          )}
        </section>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1 text-[11px] text-bo-muted">
        {label}
        {required ? " *" : ""}
      </div>
      {children}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1 text-xs">
      <span className="text-bo-muted">{label}</span>
      <span className="text-bo-ink">{value}</span>
    </div>
  );
}
