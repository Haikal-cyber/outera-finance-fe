"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Checkbox, DatePicker, InputNumber, Select, Skeleton, message } from "antd";
import { CheckCircle2, Info, Save } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCashAccounts, useCreatePayment, useCustomers, useOpenReceivables } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import type { CashBankAccount, PaymentMethod } from "@/lib/api";
import { ApiRequestError } from "@/lib/fetcher";
import { PendingAttachmentPicker, uploadPendingAttachments } from "@/components/attachments";
import { CUSTOMER_DEDUCTION_KINDS, DeductionRows, type DeductionRow } from "@/components/payment-deductions";
import { PostingModal } from "../_components/posting-modal";
import { PayStatusPill } from "../_components/shared";

const METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "giro", label: "Cek/Giro" },
  { value: "other", label: "QRIS" },
];

const num = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function NewPaymentPage() {
  const router = useRouter();
  const { data: customers } = useCustomers();
  const { data: accounts } = useCashAccounts();
  const create = useCreatePayment();

  const [customerId, setCustomerId] = useState<string>();
  const [date, setDate] = useState(dayjs());
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [cashAccountId, setCashAccountId] = useState<string>();
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [allocs, setAllocs] = useState<Record<string, { checked: boolean; amount: number }>>({});
  const [postOpen, setPostOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [deductions, setDeductions] = useState<DeductionRow[]>([]);

  const { data: receivables, isLoading: recLoading } = useOpenReceivables(customerId);
  const customer = customers?.find((c) => c.id === customerId);
  const cashAccount = accounts?.find((a) => a.id === cashAccountId);

  // Ganti pelanggan → reset alokasi.
  useEffect(() => setAllocs({}), [customerId]);
  // Default "Dari Rekening": akun bank pertama yang aktif.
  useEffect(() => {
    if (!cashAccountId && accounts?.length) setCashAccountId(accounts[0].id);
  }, [accounts, cashAccountId]);

  const allocated = receivables?.reduce(
    (s, r) => (allocs[r.id]?.checked ? s + allocs[r.id].amount : s),
    0,
  ) ?? 0;
  const payAmount = amount ?? 0;
  const dedTotal = deductions.reduce((s, d) => s + d.amount, 0);
  const unallocated = Math.max(0, payAmount + dedTotal - allocated);
  const totalReceivable = receivables?.reduce((s, r) => s + num(r.outstanding), 0) ?? 0;

  /** Isi alokasi berurutan per jatuh tempo sampai jumlah pembayaran habis. */
  const fillProportional = () => {
    if (!receivables) return;
    let remaining = payAmount + dedTotal;
    const next: typeof allocs = {};
    for (const r of receivables) {
      const a = Math.min(num(r.outstanding), Math.max(0, remaining));
      next[r.id] = { checked: a > 0, amount: a };
      remaining -= a;
    }
    setAllocs(next);
  };

  const toggle = (id: string, checked: boolean, outstanding: number) => {
    setAllocs((prev) => {
      const used = Object.entries(prev).reduce(
        (s, [k, v]) => (k !== id && v.checked ? s + v.amount : s),
        0,
      );
      const a = checked ? Math.min(outstanding, Math.max(0, payAmount + dedTotal - used)) : 0;
      return { ...prev, [id]: { checked, amount: a } };
    });
  };

  const openPosting = () => {
    if (!customerId) return message.error("Pilih pelanggan dulu");
    if (!payAmount || payAmount <= 0) return message.error("Isi jumlah pembayaran");
    if (!cashAccountId) return message.error("Pilih rekening penerima");
    if (deductions.some((d) => d.amount > 0 && !d.account_id)) {
      return message.error("Pilih akun untuk setiap potongan");
    }
    setPostOpen(true);
  };

  const submit = async (sendReceipt: boolean) => {
    try {
      const res = await create.mutateAsync({
        customer_id: customerId!,
        payment_date: date.format("YYYY-MM-DD"),
        amount: payAmount,
        method,
        cash_account_id: cashAccountId,
        reference: reference || undefined,
        allocations: receivables
          ?.filter((r) => allocs[r.id]?.checked && allocs[r.id].amount > 0)
          .map((r) => ({ invoice_id: r.invoice_id, amount: allocs[r.id].amount })) ?? [],
        deductions: deductions
          .filter((d) => d.amount > 0 && d.account_id)
          .map((d) => ({ kind: d.kind, account_id: d.account_id!, amount: d.amount })),
      }) as { id: string; doc_no?: string };
      if (files.length) {
        try {
          await uploadPendingAttachments("customer_payment", res.id, files);
        } catch {
          message.warning("Pembayaran tersimpan, tapi sebagian lampiran gagal diupload");
        }
      }
      message.success(`Pembayaran ${res.doc_no ?? ""} ter-posting`);
      setPostOpen(false);
      if (sendReceipt && customer?.email) {
        const subject = encodeURIComponent(`Bukti Pembayaran ${res.doc_no ?? ""}`);
        const body = encodeURIComponent(
          `Halo ${customer.name},\n\nTerlampir bukti pembayaran ${res.doc_no ?? ""} sebesar ${rp(payAmount)} yang telah kami terima.\n\nTerima kasih`,
        );
        window.open(`mailto:${customer.email}?subject=${subject}&body=${body}`, "_self");
      }
      router.push(`/app/sales/payments/${res.id}`);
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal menyimpan pembayaran");
    }
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Sales <span className="mx-1 text-bo-receding">/</span> Pembayaran Pelanggan
        <span className="mx-1 text-bo-receding">/</span> Baru
      </div>

      <div className="mt-1 mb-4 flex items-end justify-between">
        <h1 className="font-display text-xl font-semibold text-bo-ink">
          Terima Pembayaran
        </h1>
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
            onClick={openPosting}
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
              <Field label="Pelanggan" required className="col-span-2">
                <Select
                  size="large"
                  className="w-full"
                  showSearch
                  optionFilterProp="label"
                  placeholder="Pilih pelanggan"
                  value={customerId}
                  onChange={setCustomerId}
                  options={customers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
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
              <Field label="Dari Rekening" required>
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
              <Field label="Nomor Referensi">
                <input
                  className="h-10 w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                  placeholder="TRF-…"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </Field>
              <Field label="Jumlah Pembayaran" required className="col-span-2">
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
            <SummaryRow label="Jumlah pembayaran" value={rp(payAmount)} />
            <SummaryRow label="Potongan" value={dedTotal > 0 ? `+ ${rp(dedTotal)}` : rp(0)} />
            <SummaryRow label="Dialokasikan ke invoice" value={allocated > 0 ? `- ${rp(allocated)}` : rp(0)} />
            <SummaryRow label="Belum dialokasikan" value={rp(unallocated)} />
            <SummaryRow label="Total piutang pelanggan" value={rp(totalReceivable)} />
          </section>

          <PendingAttachmentPicker files={files} onChange={setFiles} />
        </div>

        {/* Right column — allocation table */}
        <div className="flex flex-col gap-4 self-start">
        <section className="self-start rounded-xl border border-bo-border bg-bo-surface">
          <div className="flex items-center justify-between border-b border-bo-border px-[18px] py-3">
            <span className="text-sm font-semibold text-bo-ink">Alokasi ke Invoice Terbuka</span>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-bo-receding">Urut: Jatuh tempo</span>
              <button
                onClick={fillProportional}
                disabled={!receivables?.length || payAmount <= 0}
                className="rounded-full bg-bo-accent px-2.5 py-[3px] font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                Isi proporsional
              </button>
            </div>
          </div>

          <div className="px-[18px] py-1.5">
            <div className="grid grid-cols-[36px_48px_150px_1fr_110px_110px_110px] gap-3 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
              <span />
              <span>No</span>
              <span>No. Invoice</span>
              <span>Jatuh Tempo</span>
              <span className="text-left">Sisa</span>
              <span className="text-left">Alokasi</span>
              <span className="text-left">Status</span>
            </div>
            {!customerId ? (
              <div className="py-12 text-center text-[13px] text-bo-receding">
                Pilih pelanggan untuk memuat invoice terbuka
              </div>
            ) : recLoading ? (
              <div className="py-4">
                <Skeleton active paragraph={{ rows: 3 }} />
              </div>
            ) : !receivables?.length ? (
              <div className="py-12 text-center text-[13px] text-bo-receding">
                Pelanggan ini tidak punya invoice terbuka — pembayaran dicatat sebagai uang muka
              </div>
            ) : (
              receivables.map((r, i) => {
                const a = allocs[r.id];
                const outstanding = num(r.outstanding);
                const allocAmt = a?.checked ? a.amount : 0;
                const rowStatus =
                  allocAmt >= outstanding && outstanding > 0
                    ? "paid"
                    : allocAmt > 0
                      ? "partial"
                      : r.invoice.status;
                return (
                  <div
                    key={r.id}
                    className="grid grid-cols-[36px_48px_150px_1fr_110px_110px_110px] items-center gap-3 border-b border-bo-border py-[11px] text-[13px] last:border-0"
                  >
                    <Checkbox
                      checked={a?.checked ?? false}
                      onChange={(e) => toggle(r.id, e.target.checked, outstanding)}
                    />
                    <span className="text-bo-muted">{i + 1}</span>
                    <span className="font-medium text-bo-ink">{r.invoice.doc_no}</span>
                    <span className="text-bo-muted">{dateFmt(r.due_date)}</span>
                    <span className="text-left text-bo-ink">{rp(outstanding)}</span>
                    <InputNumber
                      size="small"
                      className="!h-8 w-full text-xs [&_.ant-input-number-input]:!text-left"
                      min={0}
                      max={outstanding}
                      disabled={!a?.checked}
                      value={a?.amount ?? undefined}
                      onChange={(v) =>
                        setAllocs((prev) => ({
                          ...prev,
                          [r.id]: { checked: true, amount: Number(v ?? 0) },
                        }))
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

          {unallocated > 0 && (
            <div className="flex items-start gap-2 border-t border-bo-border bg-bo-cream px-[18px] py-2.5">
              <Info className="mt-0.5 size-[13px] shrink-0 text-bo-info" />
              <p className="text-[11px] leading-normal text-bo-muted">
                Sisa pembayaran {rp(unallocated)} akan dicatat sebagai{" "}
                <span className="font-medium text-bo-ink">uang muka pelanggan</span> (kebijakan:
                menunggu keputusan produk — overpayment).
              </p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
          <div className="mb-2.5">
            <span className="text-sm font-semibold text-bo-ink">Potongan</span>
          </div>
          <DeductionRows rows={deductions} onChange={setDeductions} kinds={CUSTOMER_DEDUCTION_KINDS} />
          {dedTotal > 0 && (
            <p className="mt-2.5 text-[11px] text-bo-muted">
              Potongan menambah kapasitas pelunasan — alokasi bisa melebihi uang diterima
              sebesar {rp(dedTotal)}.
            </p>
          )}
        </section>
        </div>
      </div>

      <PostingModal
        open={postOpen}
        onClose={() => setPostOpen(false)}
        onConfirm={submit}
        customerName={customer?.name ?? "—"}
        cashLabel={
          cashAccount
            ? `${cashAccount.bank_name ?? cashAccount.account.name} ${cashAccount.account.code}`
            : "Kas/Bank"
        }
        amount={payAmount}
        allocated={allocated}
        unallocated={unallocated}
        deductions={deductions}
        loading={create.isPending}
      />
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
