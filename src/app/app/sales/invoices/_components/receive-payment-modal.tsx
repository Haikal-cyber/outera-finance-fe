"use client";

import { useState } from "react";
import { DatePicker, Modal, Select, message } from "antd";
import dayjs from "dayjs";
import { FieldLabel, PillButton } from "@/components/app-ui";
import { useCashAccounts, useCreatePayment } from "@/lib/hooks";
import { rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { InvoiceDetail, PaymentMethod } from "@/lib/api";
import { ApiRequestError } from "@/lib/fetcher";
import { PendingAttachmentPicker, uploadPendingAttachments } from "@/components/attachments";
import { CUSTOMER_DEDUCTION_KINDS, DeductionRows, type DeductionRow } from "@/components/payment-deductions";

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "other", label: "QRIS" },
  { value: "giro", label: "Cek/Giro" },
];

export function ReceivePaymentModal({
  invoice,
  open,
  onClose,
}: {
  invoice: InvoiceDetail;
  open: boolean;
  onClose: () => void;
}) {
  const outstanding = Number(invoice.outstanding);
  const { data: accounts } = useCashAccounts();
  const create = useCreatePayment();

  const [date, setDate] = useState(dayjs());
  const [amount, setAmount] = useState(outstanding);
  const [accountId, setAccountId] = useState<string>();
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [reference, setReference] = useState("");
  const [receipt, setReceipt] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [deductions, setDeductions] = useState<DeductionRow[]>([]);

  const dedTotal = deductions.reduce((s, d) => s + d.amount, 0);

  const submit = async () => {
    if (deductions.some((d) => d.amount > 0 && !d.account_id)) {
      return message.error("Pilih akun untuk setiap potongan");
    }
    try {
      const res = (await create.mutateAsync({
        customer_id: invoice.customer.id,
        payment_date: date.format("YYYY-MM-DD"),
        amount,
        method,
        cash_account_id: accountId,
        reference: reference || undefined,
        notes: receipt ? "Kwitansi dikirim ke pelanggan" : undefined,
        allocations: [{ invoice_id: invoice.id, amount: Math.min(amount + dedTotal, outstanding) }],
        deductions: deductions
          .filter((d) => d.amount > 0 && d.account_id)
          .map((d) => ({ kind: d.kind, account_id: d.account_id!, amount: d.amount })),
      })) as { id: string };
      if (files.length) {
        try {
          await uploadPendingAttachments("customer_payment", res.id, files);
        } catch {
          message.warning("Pembayaran tersimpan, tapi sebagian lampiran gagal diupload");
        }
      }
      message.success(`Pembayaran ${rp(amount)} tersimpan`);
      onClose();
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal menyimpan pembayaran");
    }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={520} title="Terima Pembayaran">
      <div className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <FieldLabel>Nomor Pembayaran</FieldLabel>
          <div className="flex h-[38px] items-center rounded-lg bg-bo-canvas px-3 text-[13px] text-bo-muted">
            Otomatis
          </div>
        </div>
        <div>
          <FieldLabel required>Tanggal</FieldLabel>
          <DatePicker className="w-full" value={date} onChange={(d) => d && setDate(d)} format="DD/MM/YYYY" />
        </div>
      </div>

      <div className="mt-4">
        <FieldLabel required>Jumlah diterima</FieldLabel>
        <input
          className="h-[46px] w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[15px] font-semibold text-bo-ink outline-none focus:border-bo-accent"
          value={amount === 0 ? "" : amount.toLocaleString("id-ID")}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, ""));
            setAmount(Number.isFinite(n) ? n : 0);
          }}
        />
        <p className="mt-1 text-xs text-bo-muted">
          Terhutang: {rp(outstanding)}
          {amount > outstanding && ` · ${rp(amount - outstanding)} menjadi uang muka pelanggan`}
        </p>
      </div>

      <div className="mt-4">
        <FieldLabel required>Masuk ke Akun</FieldLabel>
        <Select
          className="w-full"
          placeholder="Pilih akun kas / bank"
          value={accountId}
          onChange={setAccountId}
          options={accounts?.map((a) => ({
            value: a.id,
            label: `${a.bank_name ?? a.account.name}${a.account_no ? ` ···· ${a.account_no.slice(-4)}` : ""}`,
          }))}
        />
      </div>

      <div className="mt-4">
        <FieldLabel>Metode</FieldLabel>
        <div className="flex gap-2">
          {METHODS.map((m) => (
            <button
              key={m.value}
              onClick={() => setMethod(m.value)}
              className={cn(
                "h-9 rounded-full border px-3.5 text-[13px] font-medium",
                method === m.value
                  ? "border-bo-accent bg-bo-cream text-bo-accent"
                  : "border-bo-border bg-bo-surface text-bo-muted hover:bg-bo-canvas",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <FieldLabel>Nomor Referensi</FieldLabel>
        <input
          className="h-[38px] w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
          placeholder="No. transfer / cek"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <FieldLabel>Potongan</FieldLabel>
          {deductions.length === 0 && (
            <button
              onClick={() => setDeductions([{ kind: CUSTOMER_DEDUCTION_KINDS[0].value, amount: 0 }])}
              className="cursor-pointer text-xs font-medium text-bo-accent transition-opacity hover:opacity-70"
            >
              + Potongan (admin bank, selisih kurs…)
            </button>
          )}
        </div>
        {deductions.length > 0 && (
          <DeductionRows rows={deductions} onChange={setDeductions} kinds={CUSTOMER_DEDUCTION_KINDS} />
        )}
      </div>

      <div className="mt-4">
        <FieldLabel>Bukti Pembayaran</FieldLabel>
        <PendingAttachmentPicker files={files} onChange={setFiles} bare />
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-lg bg-bo-cream p-3 text-[13px] text-bo-ink">
        <input type="checkbox" checked={receipt} onChange={(e) => setReceipt(e.target.checked)} />
        Kirim kwitansi pembayaran ke pelanggan
      </label>

      <div className="mt-5 flex justify-end gap-2">
        <PillButton onClick={onClose}>Batal</PillButton>
        <PillButton
          variant="accent"
          disabled={!accountId || amount <= 0 || create.isPending}
          onClick={submit}
        >
          Simpan Pembayaran
        </PillButton>
      </div>
    </Modal>
  );
}
