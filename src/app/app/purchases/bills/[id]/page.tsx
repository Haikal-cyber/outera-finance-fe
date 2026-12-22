"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Skeleton, message } from "antd";
import { ArrowLeft, Check, Download, FileText, Printer, RotateCcw, Send, Wallet } from "lucide-react";
import dayjs from "dayjs";
import { ActionRow } from "@/components/action-row";
import { PillButton, StatusBadge } from "@/components/app-ui";
import { useBill, useBillAction, useMe } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { billDisplayStatus } from "../_components/shared";
import { PayBillModal } from "../_components/pay-modal";

export default function BillDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: b, isLoading } = useBill(id);
  const { data: me } = useMe();
  const post = useBillAction(id, "post");
  const voidBill = useBillAction(id, "void");
  const [payOpen, setPayOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton active paragraph={{ rows: 1 }} />
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }
  if (!b) return <Empty description="Tagihan tidak ditemukan" />;

  const status = billDisplayStatus(b.status, b.due_date, b.outstanding);
  const paid = Number(b.total) - Number(b.outstanding);
  const paidPct = Number(b.total) > 0 ? Math.round((paid / Number(b.total)) * 100) : 0;
  const lastPay = b.allocations
    .slice()
    .sort((x, y) => dayjs(y.payment.payment_date).diff(dayjs(x.payment.payment_date)))[0];
  const isDraft = b.status === "draft";
  const outstanding = Number(b.outstanding);
  const journalLines = b.journal_entry?.lines ?? [];
  const debitLines = journalLines.filter((l) => Number(l.debit) > 0);
  const creditLines = journalLines.filter((l) => Number(l.credit) > 0);

  const sendToSupplier = () => {
    const email = (b.supplier as { email?: string | null }).email;
    if (!email) {
      message.info("Pemasok belum punya alamat email");
      return;
    }
    const subject = encodeURIComponent(`Tagihan ${b.doc_no} — ${b.supplier.name}`);
    const body = encodeURIComponent(
      `Yth. ${b.supplier.name},\n\nBerikut rincian tagihan ${b.doc_no}:\nTotal: ${rp(b.total)}\nSisa: ${rp(b.outstanding)}\nJatuh tempo: ${dateFmt(b.due_date)}\n\nTerima kasih.`,
    );
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs text-bo-muted">
        <button
          onClick={() => router.push("/app/purchases/bills")}
          className="text-bo-muted hover:text-bo-ink"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-3.5" />
        </button>
        <span>Purchases</span>
        <span className="text-bo-receding">/</span>
        <button onClick={() => router.push("/app/purchases/bills")} className="hover:text-bo-ink">
          Tagihan
        </button>
        <span className="text-bo-receding">/</span>
        <span className="text-bo-ink">Detail</span>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-xl font-semibold text-bo-ink">
            Tagihan #{b.doc_no}
          </h1>
          <StatusBadge status={status} />
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-[13px]" />} onClick={() => window.print()}>
            Cetak Tagihan
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={() => window.print()}>
            PDF
          </PillButton>
          <PillButton icon={<Send className="size-[13px]" />} onClick={sendToSupplier}>
            Kirim ke Supplier
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Wallet className="size-[13px]" />}
            disabled={outstanding <= 0 || isDraft}
            onClick={() => setPayOpen(true)}
          >
            Buat Pembayaran
          </PillButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_360px] items-start gap-4">
        {/* Left */}
        <div className="flex flex-col gap-4">
          {/* Rincian */}
          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="border-b border-bo-border px-4 py-3">
              <h2 className="text-sm font-semibold text-bo-ink">Rincian Tagihan</h2>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-bo-border text-left">
                  <Th className="w-[40px]">No</Th>
                  <Th>Deskripsi</Th>
                  <Th className="w-[70px] text-left">Qty</Th>
                  <Th className="w-[110px] text-left">Harga</Th>
                  <Th className="w-[90px] text-left">Diskon</Th>
                  <Th className="w-[110px] text-left">PPN</Th>
                  <Th className="w-[120px] text-left">Total</Th>
                </tr>
              </thead>
              <tbody>
                {b.items.map((it, i) => (
                  <tr key={it.id} className="border-b border-bo-border last:border-0">
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-ink">{it.description}</td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-muted">
                      {Number(it.qty).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-muted">
                      {Number(it.unit_price).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-muted">
                      {Number(it.discount ?? 0).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-muted">
                      {Number(it.tax_amount ?? 0).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] font-medium text-bo-ink">
                      {Number(it.line_total ?? 0).toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-col items-end gap-1 border-t border-bo-border px-4 py-3 text-[13px]">
              <div className="flex w-64 justify-between">
                <span className="text-bo-muted">Subtotal</span>
                <span className="text-bo-ink">{rp(b.subtotal)}</span>
              </div>
              <div className="flex w-64 justify-between">
                <span className="text-bo-muted">Pajak (PPN 11%)</span>
                <span className="text-bo-ink">{rp(b.tax_total)}</span>
              </div>
              <div className="flex w-64 justify-between">
                <span className="font-medium text-bo-ink">Total</span>
                <span className="font-semibold text-bo-ink">{rp(b.total)}</span>
              </div>
            </div>
          </section>

          {/* Pembayaran Diterima */}
          <section className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Pembayaran Diterima</h2>
            <dl className="flex flex-col gap-2.5 border-t border-bo-border/60 pt-3 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-bo-muted">Dibayar</dt>
                <dd className="text-bo-ink">{rp(paid)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bo-muted">Tanggal Bayar</dt>
                <dd className="text-bo-ink">{lastPay ? dateFmt(lastPay.payment.payment_date) : "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bo-muted">Sisa Tagihan</dt>
                <dd className="font-medium text-bo-warning">{rp(b.outstanding)}</dd>
              </div>
            </dl>
          </section>

          {/* Dampak Akuntansi */}
          <section className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Dampak Akuntansi</h2>
            <dl className="flex flex-col gap-2 border-t border-bo-border/60 pt-3 text-[13px]">
              {debitLines.map((l, i) => (
                <div key={i} className="flex justify-between gap-6">
                  <dt className="shrink-0 text-bo-muted">
                    {l.description?.startsWith("PPN") ? "Debit PPN:" : "Debit:"}
                  </dt>
                  <dd className="text-bo-ink">
                    {l.account?.name ?? "—"} {l.account?.code ?? ""} — {rp(l.debit)}
                  </dd>
                </div>
              ))}
              {creditLines.map((l, i) => (
                <div key={i} className="flex justify-between gap-6">
                  <dt className="shrink-0 text-bo-muted">Kredit:</dt>
                  <dd className="text-bo-ink">
                    {l.account?.name ?? "—"} {l.account?.code ?? ""} — {rp(l.credit)}
                  </dd>
                </div>
              ))}
              {journalLines.length === 0 && (
                <p className="text-xs text-bo-muted">
                  Jurnal terbentuk saat tagihan diposting — Dr Beban/Persediaan, Dr PPN Masukan,
                  Cr Utang Usaha.
                </p>
              )}
            </dl>
            {b.journal_entry && (
              <div className="mt-3 flex flex-col gap-1 border-t border-bo-border/60 pt-3">
                <span className="flex items-center gap-1.5 text-[11px] text-bo-success">
                  <Check className="size-3" /> Tagihan posted · jurnal {b.journal_entry.doc_no}
                </span>
              </div>
            )}
          </section>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Ringkasan Tagihan</h2>
            <dl className="flex flex-col gap-2.5 border-t border-bo-border/60 pt-3 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-bo-muted">Total Tagihan</dt>
                <dd className="text-bo-ink">{rp(b.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bo-muted">Dibayar</dt>
                <dd className="text-bo-ink">{rp(paid)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bo-muted">Sisa</dt>
                <dd className="font-medium text-bo-warning">{rp(b.outstanding)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bo-muted">Jatuh Tempo</dt>
                <dd className="text-bo-ink">{dateFmt(b.due_date)}</dd>
              </div>
            </dl>
            <div className="mt-3">
              <div className="h-1.5 overflow-hidden rounded-full bg-bo-canvas">
                <div className="h-full rounded-full bg-bo-accent" style={{ width: `${paidPct}%` }} />
              </div>
              <div className="mt-1 text-left text-[11px] text-bo-receding">{paidPct}% terbayar</div>
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Detail</h2>
            <dl className="flex flex-col gap-2.5 border-t border-bo-border/60 pt-3 text-xs">
              <KV k="Tanggal" v={dateFmt(b.invoice_date)} />
              <KV k="Jatuh Tempo" v={dateFmt(b.due_date)} />
              <KV k="Referensi Supplier" v={b.supplier_invoice_no || "—"} />
              <KV k="Supplier" v={b.supplier.name} />
              <KV k="Dibuat oleh" v={me && b.created_by === me.id ? me.full_name : "—"} />
              <KV
                k="Diposting"
                v={b.journal_entry ? dayjs(b.journal_entry.created_at).format("DD/MM/YYYY HH:mm") : "—"}
              />
            </dl>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Aksi</h2>
            <div className="-mx-[18px] flex flex-col">
              {isDraft ? (
                <ActionRow
                  icon={<Check className="size-3.5" />}
                  label="Posting Tagihan"
                  onClick={() =>
                    post.mutate(undefined, {
                      onSuccess: () => message.success("Tagihan diposting"),
                      onError: (e) => message.error(e instanceof Error ? e.message : "Gagal posting"),
                    })
                  }
                  disabled={post.isPending}
                />
              ) : (
                <ActionRow icon={<Check className="size-3.5" />} label="Approve Tagihan" disabled />
              )}
              <ActionRow
                icon={<Wallet className="size-3.5" />}
                label="Buat Pembayaran"
                onClick={() => setPayOpen(true)}
                disabled={outstanding <= 0 || isDraft}
              />
              <ActionRow icon={<Printer className="size-3.5" />} label="Cetak Tagihan" onClick={() => window.print()} />
              <ActionRow
                icon={<FileText className="size-3.5" />}
                label="Lihat Jurnal"
                onClick={() => b.journal_entry && router.push("/app/accounting/journals")}
                disabled={!b.journal_entry}
              />
              {!isDraft && outstanding > 0 && b.status !== "cancelled" && (
                <ActionRow
                  icon={<RotateCcw className="size-3.5" />}
                  label="Void Tagihan"
                  danger
                  disabled={voidBill.isPending}
                  onClick={() =>
                    voidBill.mutate(undefined, {
                      onSuccess: () => message.success("Tagihan di-void"),
                      onError: (e) => message.error(e instanceof Error ? e.message : "Gagal void"),
                    })
                  }
                />
              )}
            </div>
          </section>
        </div>
      </div>

      <PayBillModal
        billId={b.id}
        supplierId={b.supplier.id}
        outstanding={outstanding}
        open={payOpen}
        onClose={() => setPayOpen(false)}
      />
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink", className)}>
      {children}
    </th>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-bo-muted">{k}</dt>
      <dd className="text-left text-bo-ink">{v}</dd>
    </div>
  );
}

