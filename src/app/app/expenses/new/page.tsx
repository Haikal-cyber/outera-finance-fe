"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AutoComplete, DatePicker, InputNumber, Select, message } from "antd";
import { ArrowLeft, Save, Send, TriangleAlert, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import {
  useCashAccounts,
  useContacts,
  useCreateExpense,
  useExpenseAccounts,
} from "@/lib/hooks";
import { api } from "@/lib/fetcher";
import { rp } from "@/lib/format";
import { EXPENSE_CATEGORIES } from "../_components/shared";

const METHOD_OPTIONS = [
  { value: "cash", label: "Tunai" },
  { value: "transfer", label: "Transfer Bank" },
  { value: "giro", label: "Cek/Giro" },
  { value: "credit", label: "Hutang (AP)" },
];

const TYPE_OPTIONS = [
  { value: "company", label: "Biaya perusahaan" },
  { value: "reimburse", label: "Reimburse karyawan" },
];

const APPROVAL_THRESHOLD = 500_000;

const num = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function NewExpensePage() {
  const router = useRouter();
  const { data: accounts } = useExpenseAccounts();
  const { data: cashAccounts } = useCashAccounts();
  const { data: contactsPage } = useContacts({ limit: 100 });
  const save = useCreateExpense();

  const [expenseDate, setExpenseDate] = useState(dayjs());
  const [amount, setAmount] = useState<number | null>(null);
  const [category, setCategory] = useState<string>();
  const [accountId, setAccountId] = useState<string>();
  const [cashAccountId, setCashAccountId] = useState<string>();
  const [method, setMethod] = useState("cash");
  const [description, setDescription] = useState("");
  const [payee, setPayee] = useState("");
  const [taxTotal, setTaxTotal] = useState<number | null>(null);
  const [expenseType, setExpenseType] = useState("company");
  const [busy, setBusy] = useState(false);

  const total = num(amount) + num(taxTotal);
  const cashAccount = cashAccounts?.find((c) => c.id === cashAccountId);
  const expenseAccount = accounts?.find((a) => a.id === accountId);
  const contacts = contactsPage?.data ?? [];

  const valid = Boolean(
    expenseDate && num(amount) > 0 && category && accountId && description.trim() &&
      (method === "credit" || cashAccountId),
  );

  const payload = () => {
    const contact = contacts.find((c) => c.name === payee);
    return {
      contact_id: contact?.id,
      expense_date: expenseDate.format("YYYY-MM-DD"),
      payment_method: method === "credit" ? "credit" : "cash",
      cash_account_id: method === "credit" ? undefined : cashAccountId,
      category,
      payee: payee || undefined,
      is_reimbursable: expenseType === "reimburse",
      tax_total: num(taxTotal) || undefined,
      notes: description,
      items: [
        { account_id: accountId!, description: description.trim(), amount: num(amount) },
      ],
    };
  };

  const submit = async (thenPost: boolean) => {
    setBusy(true);
    try {
      const expense = await save.mutateAsync(payload());
      if (thenPost) {
        await api(`expenses/${expense.id}/post`, { method: "POST" });
        message.success("Pengeluaran diposting");
      } else {
        message.success("Draft pengeluaran tersimpan");
      }
      router.push("/app/expenses");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan pengeluaran");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-bo-muted">
          <button
            onClick={() => router.push("/app/expenses")}
            className="text-bo-muted hover:text-bo-ink"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span>Expenses</span>
          <span className="text-bo-receding">/</span>
          <button onClick={() => router.push("/app/expenses")} className="hover:text-bo-ink">
            Pengeluaran
          </button>
          <span className="text-bo-receding">/</span>
          <span className="text-bo-ink">Baru</span>
          <span className="ml-1.5 rounded-md bg-bo-sand px-2 py-0.5 text-[11px] font-medium text-bo-muted">
            Draft
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<X className="size-[13px]" />} onClick={() => router.push("/app/expenses")}>
            Batal
          </PillButton>
          <PillButton
            icon={<Save className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={() => submit(false)}
          >
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Send className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={() => submit(true)}
          >
            Posting
          </PillButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_340px] items-start gap-5">
        {/* Left */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Detail Pengeluaran</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Field label="Tanggal" required>
                <DatePicker
                  className="w-full"
                  value={expenseDate}
                  onChange={(d) => d && setExpenseDate(d)}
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
                />
              </Field>
              <Field label="Kategori" required>
                <Select
                  showSearch
                  className="w-full"
                  placeholder="Pilih kategori"
                  value={category}
                  onChange={setCategory}
                  options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                />
              </Field>
              <Field label="Akun Beban">
                <Select
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  placeholder="Pilih akun beban"
                  value={accountId}
                  onChange={setAccountId}
                  options={accounts?.map((a) => ({
                    value: a.id,
                    label: `${a.name} (${a.code})`,
                  })) ?? []}
                />
              </Field>
              <Field label="Dibayar Via" required={method !== "credit"}>
                <Select
                  className="w-full"
                  placeholder="Pilih akun kas/bank"
                  value={cashAccountId}
                  onChange={setCashAccountId}
                  disabled={method === "credit"}
                  options={cashAccounts?.map((c) => ({
                    value: c.id,
                    label: c.bank_name ? `${c.bank_name} — ${c.account.name}` : c.account.name,
                  })) ?? []}
                />
              </Field>
              <Field label="Metode">
                <Select
                  className="w-full"
                  value={method}
                  onChange={setMethod}
                  options={METHOD_OPTIONS}
                />
              </Field>
              <Field label="Deskripsi" required className="col-span-2">
                <textarea
                  className="w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                  rows={2}
                  placeholder="Keterangan pengeluaran…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
              <Field label="Vendor / Penerima" className="col-span-2">
                <AutoComplete
                  className="w-full"
                  placeholder="Opsional — nama orang/vendor"
                  value={payee}
                  onChange={setPayee}
                  options={contacts.map((c) => ({ value: c.name }))}
                  filterOption={(input, opt) =>
                    (opt?.value ?? "").toLowerCase().includes(input.toLowerCase())
                  }
                />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Pajak &amp; Reimburse</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Field label="PPN" hint="PPN Masukan (jika ada)">
                <InputNumber
                  className="w-full"
                  prefix="Rp"
                  min={0}
                  value={taxTotal}
                  onChange={(v) => setTaxTotal(typeof v === "number" ? v : null)}
                  formatter={(v) => thousandFmt(v as number)}
                  parser={(v) => Number((v ?? "").replace(/\./g, "")) as 0}
                  placeholder="Rp 0"
                />
              </Field>
              <Field label="Tipe">
                <Select
                  className="w-full"
                  value={expenseType}
                  onChange={setExpenseType}
                  options={TYPE_OPTIONS}
                />
              </Field>
            </div>
          </section>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Ringkasan</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Jumlah" value={rp(num(amount))} />
              <Row label="PPN Masukan" value={rp(num(taxTotal))} />
              <div className="mt-2 flex items-center justify-between border-t border-bo-border pt-3">
                <span className="text-sm font-semibold text-bo-ink">Total</span>
                <span className="font-display text-xl font-semibold text-bo-ink">{rp(total)}</span>
              </div>
              {method !== "credit" && cashAccount && (
                <div className="mt-2.5 border-t border-bo-border pt-2.5 text-[11px] text-bo-muted">
                  Saldo {cashAccount.bank_name ?? cashAccount.account.name} setelah posting:{" "}
                  <span className="font-medium text-bo-body">
                    {rp(num(cashAccount.balance) - total)}
                  </span>
                </div>
              )}
            </div>
          </section>
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Dampak Akuntansi</h2>
            <p className="mt-2 text-xs leading-relaxed text-bo-muted">
              <b>Dr.</b> {expenseAccount ? `${expenseAccount.name} (${expenseAccount.code})` : "Akun beban"}
              {num(taxTotal) > 0 && " + PPN Masukan"} · <b>Cr.</b>{" "}
              {method === "credit"
                ? "Utang Usaha (AP)"
                : cashAccount
                  ? `${cashAccount.account.name} (${cashAccount.account.code})`
                  : "Kas/Bank"}
              . Pengeluaran yang diposting membuat jurnal otomatis.
            </p>
          </section>
          {total > APPROVAL_THRESHOLD && (
            <div className="flex items-start gap-2 rounded-xl border border-bo-border bg-bo-surface p-[18px]">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-bo-warning" />
              <p className="text-[11px] leading-relaxed text-bo-muted">
                Pengeluaran melebihi ambang {rp(APPROVAL_THRESHOLD)} — pertimbangkan simpan sebagai
                draft untuk direview sebelum diposting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-baseline justify-between text-[11px]">
        <span className="text-bo-muted">
          {label}
          {required ? " *" : ""}
        </span>
        {hint && <span className="text-bo-receding">{hint}</span>}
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
