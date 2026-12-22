"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Input, InputNumber, Select, message } from "antd";
import { ArrowLeft, Check, Save, Send, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCashAccounts, useCompanies, useCreateCashTransaction, usePostingAccounts } from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";

const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const TIPE_OPTIONS = [
  { value: "in", label: "Pemasukan" },
  { value: "out", label: "Pengeluaran" },
];

export default function NewCashTransactionPage() {
  const router = useRouter();
  const { data: cashAccounts } = useCashAccounts();
  const { data: glAccounts } = usePostingAccounts();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const save = useCreateCashTransaction();

  const [cashAccountId, setCashAccountId] = useState<string>();
  const [txnDate, setTxnDate] = useState(dayjs());
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [accountId, setAccountId] = useState<string>();
  const [amount, setAmount] = useState<number | null>(null);
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const cashAccount = cashAccounts?.find((c) => c.id === cashAccountId);
  const offsetAccount = glAccounts?.find((a) => a.id === accountId);

  const valid = Boolean(cashAccountId && txnDate && toNum(amount) > 0 && accountId);

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await save.mutateAsync({
        cash_account_id: cashAccountId!,
        txn_date: txnDate.format("YYYY-MM-DD"),
        direction,
        amount: toNum(amount),
        account_id: accountId,
        reference: reference || undefined,
        description: description || undefined,
      });
      message.success("Transaksi diposting");
      router.push("/app/cash-bank/transactions");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal memposting transaksi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-bo-muted">
          <button
            onClick={() => router.push("/app/cash-bank/transactions")}
            className="text-bo-muted hover:text-bo-ink"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span>Cash &amp; Bank</span>
          <span className="text-bo-receding">/</span>
          <button onClick={() => router.push("/app/cash-bank/transactions")} className="hover:text-bo-ink">
            Transaksi
          </button>
          <span className="text-bo-receding">/</span>
          <span className="text-bo-ink">Baru</span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<X className="size-[13px]" />} onClick={() => router.push("/app/cash-bank/transactions")}>
            Batal
          </PillButton>
          <PillButton icon={<Save className="size-[13px]" />} disabled title="Transaksi kas langsung diposting">
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Send className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={submit}
          >
            Posting
          </PillButton>
        </div>
      </div>

      <div className="mt-3">
        <h1 className="font-display text-xl font-semibold text-bo-ink">Transaksi Kas Baru</h1>
        <div className="mt-0.5 text-xs text-bo-muted">
          {companyName ?? ""} · Pencatatan manual kas/bank
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_340px] items-start gap-5">
        {/* Detail */}
        <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
          <h2 className="text-sm font-semibold text-bo-ink">Detail Transaksi</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Field label="Akun Kas &amp; Bank" required>
              <Select
                className="w-full"
                placeholder="Pilih akun kas/bank"
                value={cashAccountId}
                onChange={setCashAccountId}
                options={(cashAccounts ?? []).map((c) => ({
                  value: c.id,
                  label: c.bank_name
                    ? `${c.bank_name} — ${c.account_no ?? c.account.name}`
                    : c.account.name,
                }))}
              />
            </Field>
            <Field label="Tanggal" required>
              <DatePicker
                className="w-full"
                value={txnDate}
                onChange={(d) => d && setTxnDate(d)}
                format="DD/MM/YYYY"
              />
            </Field>
            <Field label="Tipe" required>
              <Select
                className="w-full"
                value={direction}
                onChange={(v) => setDirection(v)}
                options={TIPE_OPTIONS}
              />
            </Field>
            <Field label="Akun Lawan" required>
              <Select
                showSearch
                optionFilterProp="label"
                className="w-full"
                placeholder="Pilih akun GL"
                value={accountId}
                onChange={setAccountId}
                options={(glAccounts ?? []).map((a) => ({
                  value: a.id,
                  label: `${a.code} ${a.name}`,
                }))}
              />
            </Field>
            <Field label="Jumlah" required>
              <InputNumber
                className="w-full"
                prefix="Rp"
                min={0}
                value={amount}
                onChange={(v) => setAmount(typeof v === "number" ? v : null)}
                formatter={(v) => thousandFmt(v as number)}
                parser={(v) => Number((v ?? "").replace(/\./g, "")) as 0}
                placeholder="Rp 0"
              />
            </Field>
            <Field label="No. Referensi">
              <Input
                placeholder="Opsional"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </Field>
            <Field label="Keterangan" className="col-span-2">
              <textarea
                className="w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                rows={2}
                placeholder="cth. Pendapatan bunga rekening"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </div>
        </section>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Ringkasan</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Jumlah" value={rp(toNum(amount))} />
              <Row
                label="Akun lawan"
                value={offsetAccount ? `${offsetAccount.code} ${offsetAccount.name}` : "—"}
              />
              <div className="mt-2 flex items-center justify-between border-t border-bo-border pt-3">
                <span className="text-sm font-semibold text-bo-ink">Total</span>
                <span className="font-display text-xl font-semibold text-bo-ink">
                  {rp(toNum(amount))}
                </span>
              </div>
              {cashAccount && (
                <div className="mt-2.5 border-t border-bo-border pt-2.5 text-[11px] text-bo-muted">
                  Saldo {cashAccount.bank_name ?? cashAccount.account.name} setelah posting:{" "}
                  <span className="font-medium text-bo-body">
                    {rp(toNum(cashAccount.balance) + (direction === "in" ? 1 : -1) * toNum(amount))}
                  </span>
                </div>
              )}
            </div>
          </section>
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Dampak Akuntansi</h2>
            <p className="mt-2 text-xs leading-relaxed text-bo-muted">
              {direction === "in" ? (
                <>
                  <b>Dr.</b> {cashAccount ? cashAccount.account.name : "Kas/Bank"} · <b>Cr.</b>{" "}
                  {offsetAccount ? `${offsetAccount.name} (${offsetAccount.code})` : "Akun lawan"}.
                </>
              ) : (
                <>
                  <b>Dr.</b> {offsetAccount ? `${offsetAccount.name} (${offsetAccount.code})` : "Akun lawan"}{" "}
                  · <b>Cr.</b> {cashAccount ? cashAccount.account.name : "Kas/Bank"}.
                </>
              )}
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-bo-success">
              <Check className="size-3.5" />
              Transaksi akan membuat jurnal otomatis saat diposting
            </div>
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-bo-muted">{label}</span>
      <span className="font-medium text-bo-ink">{value}</span>
    </div>
  );
}
