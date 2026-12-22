"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal, Skeleton, message } from "antd";
import {
  ArrowLeft,
  Bell,
    FileCheck,
  FileDown,
  Pencil,
  Printer,
  RotateCcw,
  ScrollText,
  Send,
  Wallet,
} from "lucide-react";
import { PillButton, StatusBadge, displayStatus } from "@/components/app-ui";
import { ActionRow } from "@/components/action-row";
import { useInvoice, useInvoiceAction } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ApiRequestError } from "@/lib/fetcher";
import { ReceivePaymentModal } from "../_components/receive-payment-modal";
import { AttachmentSection } from "@/components/attachments";
import { SendInvoiceModal } from "../_components/send-modal";

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: inv, isLoading, refetch } = useInvoice(id);
  const voidAction = useInvoiceAction(id, "void");
  const postAction = useInvoiceAction(id, "post");
  const [payOpen, setPayOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);

  if (isLoading || !inv) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  const paid = inv.allocations.reduce((a, al) => a + Number(al.amount), 0);
  const pct = Number(inv.total) > 0 ? Math.round((paid / Number(inv.total)) * 100) : 0;
  const status = displayStatus(inv.status, inv.due_date, inv.outstanding);
  const canPay =
    Number(inv.outstanding) > 0 && inv.status !== "draft" && inv.status !== "cancelled";

  const doPost = async () => {
    try {
      await postAction.mutateAsync();
      message.success("Invoice diposting — jurnal piutang dibuat");
      refetch();
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal memposting invoice");
    }
  };

  const doVoid = async () => {
    try {
      await voidAction.mutateAsync();
      message.success("Invoice dibatalkan — jurnal pembalik dibuat");
      setVoidOpen(false);
      refetch();
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal membatalkan invoice");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/sales/invoices" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-3.5" /> Sales
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/sales/invoices" className="hover:text-bo-ink">
          Invoice Penjualan
        </Link>
        <span className="text-bo-receding">/</span> Detail
      </div>

      <div className="mt-2 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-xl font-semibold text-bo-ink">
              Invoice #{inv.doc_no}
            </h1>
            <StatusBadge status={status} />
          </div>
          <p className="mt-1 text-[13px] text-bo-muted">
            {inv.customer.name} · {dateFmt(inv.invoice_date)} · Jatuh tempo {dateFmt(inv.due_date)}
            {inv.sent_at && ` · Dikirim ${dateFmt(inv.sent_at)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-3.5" />} onClick={() => window.print()}>
            Cetak
          </PillButton>
          <PillButton
            icon={<FileDown className="size-3.5" />}
            onClick={() => window.print()}
            title="Simpan sebagai PDF lewat dialog cetak"
          >
            PDF
          </PillButton>
          <PillButton
            icon={<Send className="size-3.5" />}
            disabled={inv.status === "draft" || inv.status === "cancelled"}
            onClick={() => setSendOpen(true)}
          >
            Kirim
          </PillButton>
          {inv.status === "draft" ? (
            <PillButton
              variant="accent"
              icon={<FileCheck className="size-3.5" />}
              disabled={postAction.isPending}
              onClick={doPost}
            >
              Posting Invoice
            </PillButton>
          ) : (
            <PillButton
              variant="accent"
              icon={<Wallet className="size-3.5" />}
              disabled={!canPay}
              onClick={() => setPayOpen(true)}
            >
              Terima Pembayaran
            </PillButton>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_360px] gap-4">
        {/* Left */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-bo-ink">{inv.customer.name}</div>
                <div className="mt-0.5 text-xs text-bo-muted">
                  {[inv.customer.npwp && `NPWP ${inv.customer.npwp}`, inv.customer.billing_address]
                    .filter(Boolean)
                    .join(" · ") || inv.customer.email || ""}
                </div>
              </div>
              <div className="text-left">
                <div className="text-[11px] text-bo-muted">Total</div>
                <div className="font-display text-xl font-semibold text-bo-ink">{rp(inv.total)}</div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="grid grid-cols-[48px_1fr_90px_110px_110px_110px] gap-2 border-b border-bo-border px-[18px] bo-thead">
              <span>No</span>
              <span>Item</span>
              <span className="text-left">Qty</span>
              <span className="text-left">Harga</span>
              <span className="text-left">Diskon</span>
              <span className="text-left">Jumlah</span>
            </div>
            {inv.items.map((it, i) => (
              <div
                key={it.id ?? i}
                className="grid grid-cols-[48px_1fr_90px_110px_110px_110px] items-center gap-2 border-b border-bo-border px-[18px] py-3 last:border-0"
              >
                <div className="text-[13px] text-bo-muted">{i + 1}</div>
                <div>
                  <div className="text-[13px] font-medium text-bo-ink">{it.description}</div>
                  <div className="text-[11px] text-bo-receding">
                    {[it.product?.code, it.uom, it.tax_code?.code].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div className="text-left text-[13px] text-bo-muted">{Number(it.qty)}</div>
                <div className="text-left text-[13px] text-bo-muted">{rp(it.unit_price)}</div>
                <div className="text-left text-[13px] text-bo-muted">
                  {Number(it.discount) > 0 ? `- ${rp(it.discount)}` : "—"}
                </div>
                <div className="text-left text-[13px] font-medium text-bo-ink">
                  {rp(it.line_total)}
                </div>
              </div>
            ))}
            <div className="flex justify-end px-[18px] py-4">
              <div className="w-[280px] text-[13px]">
                <Row label="Subtotal" value={rp(inv.subtotal)} />
                {Number(inv.discount) > 0 && (
                  <Row label="Diskon" value={`- ${rp(inv.discount)}`} />
                )}
                <Row label="Pajak (PPN)" value={rp(inv.tax_total)} />
                {Number(inv.other_cost) > 0 && (
                  <Row label="Biaya Lainnya" value={rp(inv.other_cost)} />
                )}
                <div className="mt-2 flex items-center justify-between border-t border-bo-border pt-3">
                  <span className="text-sm font-semibold text-bo-ink">Total</span>
                  <span className="font-display text-xl font-semibold text-bo-ink">
                    {rp(inv.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-bo-muted">Terhutang</span>
                  <span className="font-medium text-bo-danger">{rp(inv.outstanding)}</span>
                </div>
              </div>
            </div>
          </section>

          {inv.notes && (
            <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
              <div className="text-sm font-semibold text-bo-ink">
                Catatan
              </div>
              <p className="mt-2 whitespace-pre-line text-[13px] text-bo-ink">{inv.notes}</p>
            </section>
          )}
          <AttachmentSection entityType="sales_invoice" entityId={inv.id} />
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Pembayaran</h2>
            <div className="mt-3 flex items-center justify-between text-[13px]">
              <span className="text-bo-muted">{pct}% lunas</span>
              <span className="font-medium text-bo-ink">
                {rp(paid)} / {rp(inv.total)}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-bo-canvas">
              <div
                className="h-full rounded-full bg-bo-accent transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            {inv.allocations.length > 0 && (
              <div className="mt-3 flex flex-col gap-2 border-t border-bo-border pt-3">
                {inv.allocations.map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-[13px]">
                    <div>
                      <div className="font-medium text-bo-ink">{a.payment.doc_no}</div>
                      <div className="text-[11px] text-bo-receding">
                        {dateFmt(a.payment.payment_date)}
                      </div>
                    </div>
                    <span className="font-medium text-bo-ink">{rp(a.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Detail</h2>
            <dl className="mt-3 flex flex-col gap-2.5 text-[13px]">
              <DRow k="Tanggal" v={dateFmt(inv.invoice_date)} />
              <DRow k="Jatuh Tempo" v={dateFmt(inv.due_date)} />
              <DRow k="Pelanggan" v={inv.customer.name} />
              <DRow
                k="Diposting"
                v={inv.journal_entry ? inv.journal_entry.doc_no : "—"}
              />
            </dl>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Aksi</h2>
            <div className="-mx-[18px] flex flex-col">
              {inv.status === "draft" && (
                <ActionRow
                  icon={<Pencil className="size-3.5" />}
                  label="Edit Invoice"
                  onClick={() => router.push(`/app/sales/invoices/${inv.id}/edit`)}
                />
              )}
              {inv.status !== "cancelled" && inv.status !== "draft" && (
                <>
                  <ActionRow
                    icon={<Bell className="size-3.5" />}
                    label="Kirim Reminder"
                    onClick={() => setSendOpen(true)}
                  />
                  <ActionRow
                    icon={<RotateCcw className="size-3.5" />}
                    label="Void (jurnal pembalik)"
                    danger
                    onClick={() => setVoidOpen(true)}
                  />
                </>
              )}
              {inv.journal_entry && (
                <ActionRow
                  icon={<ScrollText className="size-3.5" />}
                  label="Lihat Jurnal"
                  onClick={() => router.push("/app/accounting/journals")}
                />
              )}
            </div>
          </section>
        </div>
      </div>

      <ReceivePaymentModal invoice={inv} open={payOpen} onClose={() => setPayOpen(false)} />
      <SendInvoiceModal
        invoice={inv}
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        onSent={() => refetch()}
      />
      <Modal
        open={voidOpen}
        onCancel={() => setVoidOpen(false)}
        title="Void Invoice"
        footer={null}
        width={420}
      >
        <p className="text-[13px] text-bo-muted">
          Invoice <b>{inv.doc_no}</b> akan dibatalkan
          {inv.journal_entry && ` dan jurnal ${inv.journal_entry.doc_no} dibalik`}. Tindakan ini
          tidak bisa di-undo.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <PillButton onClick={() => setVoidOpen(false)}>Batal</PillButton>
          <PillButton
            className="border-bo-danger text-bo-danger hover:bg-red-50"
            disabled={voidAction.isPending}
            onClick={doVoid}
          >
            Void Invoice
          </PillButton>
        </div>
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-bo-muted">{label}</span>
      <span className="font-medium text-bo-ink">{value}</span>
    </div>
  );
}

function DRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-[11px] text-bo-muted">{k}</dt>
      <dd className="font-medium text-bo-ink">{v}</dd>
    </div>
  );
}

