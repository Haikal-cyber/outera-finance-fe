"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal, Skeleton, message } from "antd";
import {
  ArrowLeft,
  FileDown,
  FileText,
  Printer,
  RotateCcw,
  Send,
} from "lucide-react";
import { PillButton, displayStatus } from "@/components/app-ui";
import { useCompanies, useMe, useSupplierPayment, useVoidSupplierPayment } from "@/lib/hooks";
import { dateFmt, dateTime, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ApiRequestError } from "@/lib/fetcher";
import { AttachmentSection } from "@/components/attachments";
import { ActionRow } from "@/components/action-row";
import { SUPPLIER_DEDUCTION_KINDS, deductionKindLabel } from "@/components/payment-deductions";
import { methodLabel, PayStatusPill } from "@/app/app/sales/payments/_components/shared";
import { SendProofModal } from "../_components/send-proof-modal";

const num = (v: string | number | null | undefined) => Number(v ?? 0) || 0;

export default function SupplierPaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: p, isLoading, refetch } = useSupplierPayment(id);
  const { data: me } = useMe();
  const companies = useCompanies();
  const voidAction = useVoidSupplierPayment(id);
  const [sendOpen, setSendOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);

  if (isLoading || !p) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const allocated = num(p.allocated_amount) || p.allocations.reduce((s, a) => s + num(a.amount), 0);
  const unallocated = num(p.unallocated);
  const pct = num(p.amount) > 0 ? Math.round((allocated / num(p.amount)) * 100) : 0;
  const isCancelled = p.status === "cancelled";
  const method = methodLabel(p.method, p.cash_account?.bank_name);

  const doVoid = async () => {
    try {
      await voidAction.mutateAsync();
      message.success("Pembayaran di-void — jurnal pembalik dibuat");
      setVoidOpen(false);
      refetch();
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal void pembayaran");
    }
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/purchases/payments" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-[13px]" /> Purchases
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/purchases/payments" className="hover:text-bo-ink">
          Pembayaran Supplier
        </Link>
        <span className="text-bo-receding">/</span> Detail
      </div>

      <div className="mb-4 flex items-end justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-xl font-semibold text-bo-ink">
            Pembayaran #{p.doc_no}
          </h1>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium",
              isCancelled ? "bg-[#fdeaea] text-bo-danger" : "bg-[#e6f4ea] text-[#2f9e44]",
            )}
          >
            {isCancelled ? "Void" : "Posted"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-[13px]" />} onClick={() => window.print()}>
            Cetak Bukti
          </PillButton>
          <PillButton
            icon={<FileDown className="size-[13px]" />}
            onClick={() => window.print()}
            title="Simpan sebagai PDF lewat dialog cetak"
          >
            PDF
          </PillButton>
          <PillButton
            icon={<Send className="size-[13px]" />}
            disabled={isCancelled}
            onClick={() => setSendOpen(true)}
          >
            Kirim Bukti
          </PillButton>
          <PillButton
            variant="accent"
            icon={<RotateCcw className="size-[13px]" />}
            disabled={isCancelled}
            onClick={() => setVoidOpen(true)}
          >
            Void
          </PillButton>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_360px] gap-5">
        {/* Left */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface">
            <div className="border-b border-bo-border px-[18px] py-3">
              <span className="text-sm font-semibold text-bo-ink">Alokasi ke Tagihan</span>
            </div>
            <div className="px-[18px] py-2">
              <div className="grid grid-cols-[48px_110px_110px_110px_1fr_110px] gap-2.5 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
                <span>No</span>
                <span>No Tagihan</span>
                <span className="text-left">Tanggal</span>
                <span className="text-left">Jatuh Tempo</span>
                <span className="text-left">Alokasi</span>
                <span className="text-left">Status</span>
              </div>
              {p.allocations.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-bo-receding">
                  Belum ada alokasi — dicatat sebagai uang muka pemasok
                </div>
              ) : (
                p.allocations.map((a, i) => (
                  <div
                    key={a.id}
                    className="grid grid-cols-[48px_110px_110px_110px_1fr_110px] items-center gap-2.5 border-b border-bo-border py-[11px] text-[13px] last:border-0"
                  >
                    <span className="text-bo-muted">{i + 1}</span>
                    <Link
                      href={`/app/purchases/bills/${a.invoice.id}`}
                      className="font-medium text-bo-ink hover:text-bo-accent"
                    >
                      {a.invoice.doc_no}
                    </Link>
                    <span className="text-left text-bo-muted">{dateFmt(a.invoice.invoice_date)}</span>
                    <span className="text-left text-bo-muted">{dateFmt(a.invoice.due_date)}</span>
                    <span className="text-left text-bo-ink">{rp(a.amount)}</span>
                    <span className="justify-self-end">
                      <PayStatusPill
                        status={displayStatus(a.invoice.status, a.invoice.due_date, 0)}
                      />
                    </span>
                  </div>
                ))
              )}
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs font-medium text-bo-muted">Total Dialokasikan</span>
                <span className="text-xs font-medium text-bo-ink">{rp(allocated)}</span>
              </div>
              {p.deductions && p.deductions.length > 0 && (
                <div className="border-t border-bo-border py-2.5">
                  <div className="mb-1 text-[11px] font-medium text-bo-muted">Potongan</div>
                  {p.deductions.map((d) => (
                    <div key={d.id} className="flex items-center justify-between py-0.5 text-xs">
                      <span className="text-bo-muted">
                        {deductionKindLabel(SUPPLIER_DEDUCTION_KINDS, d.kind)}
                        {d.account && ` · ${d.account.code} ${d.account.name}`}
                      </span>
                      <span className="text-bo-ink">{rp(d.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {p.journal_entry && (
            <section className="rounded-xl border border-bo-border bg-bo-surface">
              <div className="border-b border-bo-border px-[18px] py-3 text-sm font-semibold text-bo-ink">
                Jurnal Terkait
              </div>
              <div className="px-[18px] py-1.5">
                <div className="grid grid-cols-[48px_130px_1fr_120px_120px] gap-3 border-b border-bo-border bo-thead -mx-[18px] px-[18px]">
                  <span>No</span>
                  <span>Tanggal</span>
                  <span>Referensi</span>
                  <span className="text-left">Jumlah</span>
                  <span className="text-left">Status</span>
                </div>
                <div className="grid grid-cols-[48px_130px_1fr_120px_120px] items-center gap-3 border-b border-bo-border py-2.5 text-xs">
                  <span className="text-bo-muted">1</span>
                  <span className="text-bo-muted">{dateFmt(p.payment_date)}</span>
                  <span className="font-medium text-bo-ink">{p.journal_entry.doc_no}</span>
                  <span className="text-left text-bo-ink">{rp(p.amount)}</span>
                  <span className="justify-self-end">
                    <PayStatusPill status={isCancelled ? "void" : "posted"} />
                  </span>
                </div>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-bo-border bg-bo-surface">
            <div className="border-b border-bo-border px-[18px] py-3 text-sm font-semibold text-bo-ink">
              Dampak Akuntansi
            </div>
            <div className="px-[18px] py-2.5 text-xs leading-[1.6] text-bo-muted">
              <ImpactRow
                label="Debit:"
                lines={
                  p.journal_entry?.lines
                    .filter((l) => num(l.debit) > 0)
                    .map((l) => `${l.account.name} ${l.account.code} — ${rp(l.debit)}`) ?? [
                    `Utang Usaha — ${rp(allocated)}`,
                  ]
                }
              />
              <ImpactRow
                label="Kredit:"
                lines={
                  p.journal_entry?.lines
                    .filter((l) => num(l.credit) > 0)
                    .map((l) => `${l.account.name} ${l.account.code} — ${rp(l.credit)}`) ?? [
                    `${p.cash_account ? `${p.cash_account.account.name} ${p.cash_account.account.code}` : "Kas/Bank"} — ${rp(p.amount)}`,
                  ]
                }
              />
              <div className="mt-1.5 text-[11px] text-bo-receding">
                {isCancelled
                  ? `✓ Pembayaran di-void · jurnal ${p.journal_entry?.doc_no ?? p.doc_no} dibalik`
                  : `✓ Pembayaran teralokasi penuh · jurnal ${p.journal_entry?.doc_no ?? p.doc_no} ter-posting`}
              </div>
            </div>
          </section>

          <AttachmentSection entityType="supplier_payment" entityId={p.id} />
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Status Pembayaran</h2>
            <DRow k="Total Dibayar" v={rp(p.amount)} />
            <DRow k="Teralokasi" v={rp(allocated)} />
            <DRow k="Unallocated" v={rp(unallocated)} />
            <DRow k="Tanggal" v={dateFmt(p.payment_date)} strong />
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-bo-border">
              <div
                className={cn("h-full rounded-full", isCancelled ? "bg-bo-danger" : "bg-bo-accent")}
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </div>
            <div className="mt-1 text-left text-[10px] text-bo-receding">{pct}% teralokasi</div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Detail</h2>
            <DRow k="Tanggal" v={dateFmt(p.payment_date)} />
            <DRow k="Metode" v={method} />
            <DRow k="Referensi Bank" v={p.reference || "—"} />
            <DRow k="Pemasok" v={p.supplier.name} />
            <DRow
              k="Dibuat oleh"
              v={p.created_by && me?.id === p.created_by ? me.full_name : "—"}
            />
            <DRow k="Diposting" v={p.created_at ? dateTime(p.created_at) : "—"} />
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Aksi</h2>
            <div className="-mx-[18px] flex flex-col">
              <ActionRow
                icon={<RotateCcw className="size-3.5" />}
                label="Void Pembayaran"
                danger
                disabled={isCancelled}
                onClick={() => setVoidOpen(true)}
              />
              <ActionRow
                icon={<Printer className="size-3.5" />}
                label="Cetak Bukti"
                onClick={() => window.print()}
              />
              <ActionRow
                icon={<Send className="size-3.5" />}
                label="Kirim Bukti"
                disabled={isCancelled}
                onClick={() => setSendOpen(true)}
              />
              {p.journal_entry && (
                <ActionRow
                  icon={<FileText className="size-3.5" />}
                  label="Lihat Jurnal"
                  onClick={() => router.push("/app/accounting/journals")}
                />
              )}
            </div>
          </section>
        </div>
      </div>

      <SendProofModal
        payment={p}
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        companyName={companyName}
        senderEmail={me?.email}
      />

      <Modal
        open={voidOpen}
        onCancel={() => setVoidOpen(false)}
        title="Void Pembayaran"
        footer={null}
        width={420}
      >
        <p className="text-[13px] text-bo-muted">
          Pembayaran <b>{p.doc_no}</b> sebesar <b>{rp(p.amount)}</b> akan di-void
          {p.journal_entry && ` dan jurnal ${p.journal_entry.doc_no} dibalik`}. Alokasi tagihan
          dikembalikan. Tindakan ini tidak bisa di-undo.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <PillButton onClick={() => setVoidOpen(false)}>Batal</PillButton>
          <PillButton
            className="border-bo-danger text-bo-danger hover:bg-red-50"
            disabled={voidAction.isPending}
            onClick={doVoid}
          >
            Void Pembayaran
          </PillButton>
        </div>
      </Modal>
    </div>
  );
}

function ImpactRow({ label, lines }: { label: string; lines: string[] }) {
  return (
    <>
      {lines.map((line, i) => (
        <div key={i} className="flex items-center gap-2.5 py-1">
          <span className="w-[90px] text-xs font-medium text-bo-ink">{i === 0 ? label : ""}</span>
          <span className="text-xs text-bo-muted">{line}</span>
        </div>
      ))}
    </>
  );
}

function DRow({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1 text-xs">
      <dt className="text-bo-muted">{k}</dt>
      <dd className={cn("text-bo-ink", strong && "font-medium")}>{v}</dd>
    </div>
  );
}

