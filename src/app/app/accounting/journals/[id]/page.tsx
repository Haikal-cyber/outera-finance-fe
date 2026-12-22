"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, Skeleton, message } from "antd";
import {
  ArrowLeft, Check, Download, Pencil, Printer, RotateCcw, Send, TriangleAlert,
} from "lucide-react";
import { PillButton } from "@/components/app-ui";
import { ActionRow } from "@/components/action-row";
import { useAccountingPeriods, useJournalEntry, useReverseJournal } from "@/lib/hooks";
import { dateFmt, dateTime, rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { JournalStatusPill, PERIOD_MONTH, SOURCE_TYPE_ROUTES, sourceLabel } from "../../_components/shared";

export default function JournalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: j, isLoading } = useJournalEntry(id);
  const { data: periods } = useAccountingPeriods();
  const reverse = useReverseJournal();
  const [confirmReverse, setConfirmReverse] = useState(false);

  const totalDebit = toNum(j?.total_debit);
  const totalCredit = toNum(j?.total_credit);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.005;
  const posted = j?.status === "posted";
  const isReversalSource = j?.source_type === "journal_reversal";

  const periodOpen = j
    ? (periods ?? []).some(
        (p) => p.status === "open" && p.start_date <= j.posting_date && p.end_date >= j.posting_date,
      )
    : false;

  const sourceRoute =
    j?.source_type && j?.source_id && SOURCE_TYPE_ROUTES[j.source_type]
      ? `${SOURCE_TYPE_ROUTES[j.source_type]}/${j.source_id}`
      : null;

  const doReverse = async () => {
    try {
      const created = await reverse.mutateAsync(id);
      message.success(`Jurnal pembalik ${created.doc_no} dibuat`);
      router.push(`/app/accounting/journals/${created.id}`);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal membuat jurnal pembalik");
    } finally {
      setConfirmReverse(false);
    }
  };

  const exportCsv = () => {
    if (!j) return;
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["Akun", "Keterangan", "Debit", "Kredit"].join(","),
      ...j.lines.map((l) =>
        [esc(`${l.account.code} ${l.account.name}`), esc(l.description ?? ""), String(l.debit), String(l.credit)].join(","),
      ),
      ["", "Total", String(j.total_debit), String(j.total_credit)].join(","),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${j.doc_no}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading || !j) {
    return (
      <div className="mx-auto max-w-[1140px]">
        <Skeleton active paragraph={{ rows: 10 }} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <button
          onClick={() => router.push("/app/accounting/journals")}
          className="text-bo-muted hover:text-bo-ink"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-[13px]" />
        </button>
        <span>Accounting</span>
        <span className="text-bo-receding">/</span>
        <button onClick={() => router.push("/app/accounting/journals")} className="hover:text-bo-ink">
          Jurnal
        </button>
        <span className="text-bo-receding">/</span>
        <span>Detail</span>
      </div>

      <div className="mt-1.5 flex items-end justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-xl font-semibold text-bo-ink">Jurnal #{j.doc_no}</h1>
          <JournalStatusPill status={j.status} />
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-[13px]" />} onClick={() => window.print()}>
            Cetak Jurnal
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={() => window.print()}>
            PDF
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          {posted && !isReversalSource && (
            <PillButton
              variant="accent"
              icon={<RotateCcw className="size-[13px]" />}
              onClick={() => setConfirmReverse(true)}
            >
              Buat Reversal
            </PillButton>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_360px] items-start gap-5">
        {/* Left */}
        <div className="flex flex-col gap-4">
          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="border-b border-bo-border px-[18px] py-3">
              <h2 className="text-sm font-semibold text-bo-ink">Baris Jurnal</h2>
              <div className="mt-0.5 text-[11px] text-bo-muted">
                {j.doc_no} · {j.lines.length} baris
              </div>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-bo-border text-left">
                  <th className="w-[48px] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">No</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Akun</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Keterangan</th>
                  <th className="w-[130px] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Debit</th>
                  <th className="w-[130px] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Kredit</th>
                  <th className="w-[70px] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Status</th>
                </tr>
              </thead>
              <tbody>
                {j.lines.map((l, i) => {
                  const isDr = toNum(l.debit) > 0;
                  return (
                    <tr key={l.id} className="border-b border-bo-border last:border-0">
                      <td className="px-4 py-[11px] text-[13px] text-bo-muted">{i + 1}</td>
                      <td className="px-4 py-[11px] text-[13px] text-bo-body">
                        {l.account.code} {l.account.name}
                      </td>
                      <td className="px-4 py-[11px] text-xs text-bo-muted">{l.description ?? "—"}</td>
                      <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">
                        {isDr ? rp(l.debit) : "—"}
                      </td>
                      <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">
                        {!isDr ? rp(l.credit) : "—"}
                      </td>
                      <td className={cn("px-4 py-[11px] text-xs font-medium", isDr ? "text-bo-body" : "text-bo-muted")}>
                        {isDr ? "Dr" : "Cr"}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-bo-canvas/60">
                  <td className="px-4 py-[11px] text-[13px] font-semibold text-bo-ink" colSpan={2}>Total</td>
                  <td />
                  <td className="px-4 py-[11px] text-[13px] font-semibold text-bo-ink">{rp(totalDebit)}</td>
                  <td className="px-4 py-[11px] text-[13px] font-semibold text-bo-ink">{rp(totalCredit)}</td>
                  <td className="px-4 py-[11px] text-xs font-medium text-bo-success">
                    {balanced && "✓ Seimbang"}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {(j.source_doc || j.reversal_of || (j.reversals && j.reversals.length > 0)) && (
            <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
              <h2 className="text-sm font-semibold text-bo-ink">Dokumen Terkait</h2>
              <div className="mt-2 flex flex-col">
                {j.source_doc && (
                  <button
                    onClick={() => sourceRoute && router.push(sourceRoute)}
                    className={cn("flex items-center justify-between py-1 text-xs", sourceRoute && "hover:opacity-70")}
                  >
                    <span className="text-bo-muted">Berkaitan dengan: {sourceLabel(j.source_doc.type)}</span>
                    <span className="font-medium text-bo-ink">{j.source_doc.doc_no} →</span>
                  </button>
                )}
                {j.reversal_of && (
                  <button
                    onClick={() => router.push(`/app/accounting/journals/${j.reversal_of!.id}`)}
                    className="flex items-center justify-between py-1 text-xs hover:opacity-70"
                  >
                    <span className="text-bo-muted">Pembalik dari jurnal</span>
                    <span className="font-medium text-bo-ink">{j.reversal_of.doc_no} →</span>
                  </button>
                )}
                {(j.reversals ?? []).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => router.push(`/app/accounting/journals/${r.id}`)}
                    className="flex items-center justify-between py-1 text-xs hover:opacity-70"
                  >
                    <span className="text-bo-muted">Jurnal pembalik</span>
                    <span className="font-medium text-bo-ink">{r.doc_no} →</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <div className={cn(
            "flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs",
            balanced ? "border-[#b7e2c3] bg-[#eef9f0] text-bo-success" : "border-[#f5ddb0] bg-[#fdf6e7] text-bo-warning",
          )}>
            {balanced ? <Check className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
            {balanced
              ? `Jurnal seimbang · periode ${PERIOD_MONTH(j.posting_date)} ${periodOpen ? "terbuka" : "ditutup"}`
              : "Jurnal tidak seimbang"}
          </div>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Ringkasan Jurnal</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Total Debit" value={rp(totalDebit)} />
              <Row label="Total Kredit" value={rp(totalCredit)} />
              <Row label="Selisih" value={rp(Math.abs(totalDebit - totalCredit))} />
              <Row label="Periode" value={PERIOD_MONTH(j.posting_date)} />
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Detail</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Tanggal" value={dateFmt(j.posting_date)} />
              <Row
                label="Sumber"
                value={j.source_doc ? `${sourceLabel(j.source_type)} ${j.source_doc.doc_no}` : sourceLabel(j.source_type)}
              />
              <Row label="Dibuat oleh" value={j.created_by_name ?? "—"} />
              <Row label="Diposting" value={dateTime(j.posting_date)} />
              <Row label="Nomor Dokumen" value={j.doc_no} />
              <Row label="Referensi" value={j.reference ?? "—"} />
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Aksi</h2>
            <div className="-mx-[18px] flex flex-col">
              <ActionRow
                icon={<Pencil className="size-3.5" />}
                label="Edit Jurnal"
                disabled
                onClick={() => {}}
              />
              {posted && !isReversalSource && (
                <ActionRow
                  icon={<RotateCcw className="size-3.5" />}
                  label="Buat Reversal"
                  danger
                  onClick={() => setConfirmReverse(true)}
                />
              )}
              {sourceRoute && (
                <ActionRow
                  icon={<Send className="size-3.5" />}
                  label="Lihat Sumber"
                  onClick={() => router.push(sourceRoute)}
                />
              )}
              <ActionRow
                icon={<Printer className="size-3.5" />}
                label="Cetak Bukti"
                onClick={() => window.print()}
              />
              <ActionRow
                icon={<Download className="size-3.5" />}
                label="Unduh PDF"
                onClick={() => window.print()}
              />
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={confirmReverse}
        onCancel={() => setConfirmReverse(false)}
        onOk={doReverse}
        okText="Buat Reversal"
        cancelText="Batal"
        confirmLoading={reverse.isPending}
        title="Buat Jurnal Pembalik"
        width={400}
      >
        <p className="pt-2 text-[13px] text-bo-body">
          Jurnal pembalik akan dibuat untuk membatalkan <b>{j.doc_no}</b> — semua baris debit/kredit
          dibalik. Lanjutkan?
        </p>
      </Modal>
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

