"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Input, InputNumber, Select, message } from "antd";
import { ArrowLeft, Check, Plus, Save, Send, Trash2, TriangleAlert, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCreateJournal, usePostingAccounts } from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";

const thousandFmt = (v: string | number | undefined) =>
  `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

interface Line {
  account_id?: string;
  debit?: number | null;
  credit?: number | null;
}

const COLS = "grid grid-cols-[44px_1fr_140px_140px_36px] items-center gap-2.5";

export default function NewJournalPage() {
  const router = useRouter();
  const { data: glAccounts } = usePostingAccounts();
  const save = useCreateJournal();

  const [txnDate, setTxnDate] = useState(dayjs());
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<Line[]>([{}, {}]);
  const [busy, setBusy] = useState(false);

  const totalDebit = lines.reduce((s, l) => s + toNum(l.debit), 0);
  const totalCredit = lines.reduce((s, l) => s + toNum(l.credit), 0);
  const balanced = totalDebit > 0 && totalDebit === totalCredit;
  const filledLines = lines.filter((l) => l.account_id && (toNum(l.debit) > 0 || toNum(l.credit) > 0));

  const valid = Boolean(txnDate && description.trim() && filledLines.length >= 2 && balanced);

  const setLine = (i: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const journal = await save.mutateAsync({
        txn_date: txnDate.format("YYYY-MM-DD"),
        description: description.trim(),
        reference: reference.trim() || undefined,
        lines: filledLines.map((l) => ({
          account_id: l.account_id!,
          debit: toNum(l.debit),
          credit: toNum(l.credit),
        })),
      });
      message.success("Jurnal diposting");
      router.push(`/app/accounting/journals/${journal.id}`);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal memposting jurnal");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-bo-muted">
          <button
            onClick={() => router.push("/app/accounting/journals")}
            className="text-bo-muted hover:text-bo-ink"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span>Accounting</span>
          <span className="text-bo-receding">/</span>
          <button onClick={() => router.push("/app/accounting/journals")} className="hover:text-bo-ink">
            Jurnal Umum
          </button>
          <span className="text-bo-receding">/</span>
          <span className="text-bo-ink">Baru</span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<X className="size-[13px]" />} onClick={() => router.push("/app/accounting/journals")}>
            Batal
          </PillButton>
          <PillButton icon={<Save className="size-[13px]" />} disabled title="Jurnal langsung diposting">
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Send className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={submit}
          >
            Posting Jurnal
          </PillButton>
        </div>
      </div>

      <h1 className="mt-3 font-display text-xl font-semibold text-bo-ink">Jurnal Umum</h1>

      {/* Header fields */}
      <div className="mt-4 grid grid-cols-4 gap-3">
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Tanggal Jurnal *</div>
          <DatePicker
            className="w-full"
            value={txnDate}
            onChange={(d) => d && setTxnDate(d)}
            format="DD/MM/YYYY"
          />
        </div>
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Nomor Referensi</div>
          <Input
            placeholder="cth. JV-2025-001 / no. memo"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>
        <div className="col-span-2">
          <div className="mb-1 text-[11px] text-bo-muted">Deskripsi *</div>
          <Input
            placeholder="cth. Penyesuaian akrual beban listrik November"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      {/* Lines */}
      <section className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <div className="flex items-center justify-between border-b border-bo-border px-[18px] py-3">
          <h2 className="text-sm font-semibold text-bo-ink">Baris Jurnal</h2>
          <button
            onClick={() => setLines((prev) => [...prev, {}])}
            className="flex h-[30px] items-center gap-1.5 rounded-full bg-bo-accent px-3 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            <Plus className="size-3" />
            Tambah Baris
          </button>
        </div>
        <div className="px-[18px] py-2">
          <div className={cn(COLS, "pb-2 text-[10px] font-medium uppercase tracking-[0.4px] text-bo-muted")}>
            <span>#</span>
            <span>Akun</span>
            <span className="text-left">Debit</span>
            <span className="text-left">Kredit</span>
            <span />
          </div>
          {lines.map((l, i) => (
            <div key={i} className={cn(COLS, "border-b border-bo-border py-2.5 last:border-0")}>
              <span className="text-xs text-bo-receding">{i + 1}</span>
              <Select
                showSearch
                optionFilterProp="label"
                className="w-full"
                placeholder="Pilih akun"
                value={l.account_id}
                onChange={(v) => setLine(i, { account_id: v })}
                options={(glAccounts ?? []).map((a) => ({
                  value: a.id,
                  label: `${a.name} (${a.code})`,
                }))}
              />
              <InputNumber
                className="w-full"
                min={0}
                controls={false}
                value={l.debit ?? null}
                onChange={(v) => setLine(i, { debit: typeof v === "number" ? v : null })}
                formatter={(v) => thousandFmt(v as number)}
                parser={(v) => Number((v ?? "").replace(/\./g, "")) as 0}
                placeholder="—"
              />
              <InputNumber
                className="w-full"
                min={0}
                controls={false}
                value={l.credit ?? null}
                onChange={(v) => setLine(i, { credit: typeof v === "number" ? v : null })}
                formatter={(v) => thousandFmt(v as number)}
                parser={(v) => Number((v ?? "").replace(/\./g, "")) as 0}
                placeholder="—"
              />
              <button
                onClick={() => setLines((prev) => prev.filter((_, j) => j !== i))}
                className="flex justify-center text-bo-receding transition-colors hover:text-bo-danger"
                aria-label="Hapus baris"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-bo-border px-[18px] py-3">
          {totalDebit > 0 || totalCredit > 0 ? (
            balanced ? (
              <span className="flex items-center gap-1.5 text-xs text-bo-success">
                <Check className="size-3.5" />
                Seimbang — Total Debit = Total Kredit
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-bo-danger">
                <TriangleAlert className="size-3.5" />
                Tidak seimbang — selisih {rp(Math.abs(totalDebit - totalCredit))}
              </span>
            )
          ) : (
            <span className="text-xs text-bo-muted">Isi baris jurnal — debit dan kredit harus seimbang</span>
          )}
          <div className="flex items-center gap-6 text-xs">
            <span className="text-bo-muted">
              Total Debit <span className="ml-1.5 font-medium text-bo-ink">{rp(totalDebit)}</span>
            </span>
            <span className="text-bo-muted">
              Total Kredit <span className="ml-1.5 font-medium text-bo-ink">{rp(totalCredit)}</span>
            </span>
          </div>
        </div>
      </section>

    </div>
  );
}
