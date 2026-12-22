"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Input, InputNumber, Select, message } from "antd";
import { ArrowLeft, ArrowLeftRight, Check, Save, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCashAccounts, useCompanies, useCreateTransfer } from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";
import type { CashBankAccount } from "@/lib/api";

const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function accOption(a: CashBankAccount): string {
  const base = a.bank_name
    ? `${a.bank_name} — ${a.account_no ?? a.account.name}`
    : a.account.name;
  return `${base} (${rp(a.balance ?? 0)})`;
}

export default function TransfersPage() {
  const router = useRouter();
  const { data: cashAccounts } = useCashAccounts();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const save = useCreateTransfer();

  const [fromId, setFromId] = useState<string>();
  const [toId, setToId] = useState<string>();
  const [txnDate, setTxnDate] = useState(dayjs());
  const [amount, setAmount] = useState<number | null>(null);
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const from = cashAccounts?.find((c) => c.id === fromId);
  const to = cashAccounts?.find((c) => c.id === toId);
  const amountNum = toNum(amount);

  const valid = Boolean(fromId && toId && fromId !== toId && txnDate && amountNum > 0);
  const insufficient = Boolean(from && amountNum > toNum(from.balance));

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await save.mutateAsync({
        from_account_id: fromId!,
        to_account_id: toId!,
        amount: amountNum,
        txn_date: txnDate.format("YYYY-MM-DD"),
        reference: reference || undefined,
        description: description || undefined,
      });
      message.success("Transfer diproses");
      router.push("/app/cash-bank/transactions");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal memproses transfer");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-bo-muted">
          <button
            onClick={() => router.push("/app/cash-bank/accounts")}
            className="text-bo-muted hover:text-bo-ink"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span>Cash &amp; Bank</span>
          <span className="text-bo-receding">/</span>
          <span className="text-bo-ink">Transfer</span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<X className="size-[13px]" />} onClick={() => router.push("/app/cash-bank/accounts")}>
            Batal
          </PillButton>
          <PillButton icon={<Save className="size-[13px]" />} disabled title="Transfer langsung diproses">
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<ArrowLeftRight className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={submit}
          >
            Proses Transfer
          </PillButton>
        </div>
      </div>

      <div className="mt-3">
        <h1 className="font-display text-xl font-semibold text-bo-ink">Transfer Antar Akun</h1>
        <div className="mt-0.5 text-xs text-bo-muted">
          {companyName ?? ""} · Pindahkan dana antar kas/bank
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[380px_1fr] items-start gap-5">
        {/* Detail */}
        <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
          <h2 className="text-sm font-semibold text-bo-ink">Detail Transfer</h2>
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Dari Akun" required>
              <Select
                className="w-full"
                placeholder="Pilih akun asal"
                value={fromId}
                onChange={setFromId}
                options={(cashAccounts ?? [])
                  .filter((a) => a.id !== toId)
                  .map((a) => ({ value: a.id, label: accOption(a) }))}
              />
            </Field>
            <Field label="Ke Akun" required>
              <Select
                className="w-full"
                placeholder="Pilih akun tujuan"
                value={toId}
                onChange={setToId}
                options={(cashAccounts ?? [])
                  .filter((a) => a.id !== fromId)
                  .map((a) => ({ value: a.id, label: accOption(a) }))}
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
                status={insufficient ? "error" : undefined}
              />
              {insufficient && (
                <div className="mt-1 text-[11px] text-bo-danger">
                  Jumlah melebihi saldo akun asal ({rp(from!.balance ?? 0)})
                </div>
              )}
            </Field>
            <Field label="No. Referensi">
              <Input
                placeholder="cth. TRF-INT-001"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </Field>
            <Field label="Keterangan">
              <textarea
                className="w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                rows={2}
                placeholder="cth. Isi kas kecil November"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </div>
        </section>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-bo-ink">Ringkasan Transfer</h2>
              <span className="text-[11px] text-bo-muted">IDR</span>
            </div>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Jumlah transfer" value={rp(amountNum)} />
              <Row
                label={`Saldo ${from ? (from.bank_name ?? from.account.name) : "Dari"} setelah transfer`}
                value={from ? rp(toNum(from.balance) - amountNum) : "—"}
              />
              <Row
                label={`Saldo ${to ? (to.bank_name ?? to.account.name) : "Ke"} setelah transfer`}
                value={to ? rp(toNum(to.balance) + amountNum) : "—"}
              />
            </div>
          </section>
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Dampak Akuntansi</h2>
            <p className="mt-2 text-xs leading-relaxed text-bo-muted">
              <b>Dr.</b> {to ? to.account.name : "Kas tujuan"} · <b>Cr.</b>{" "}
              {from ? from.account.name : "Kas asal"}. Transfer tidak mempengaruhi laba rugi.
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-bo-success">
              <Check className="size-3.5" />
              Transfer seketika mengubah saldo kedua akun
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
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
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
    <div className="flex items-center justify-between gap-3">
      <span className="text-bo-muted">{label}</span>
      <span className="shrink-0 font-medium text-bo-ink">{value}</span>
    </div>
  );
}
