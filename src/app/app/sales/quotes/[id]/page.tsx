"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Modal, Skeleton, message } from "antd";
import {
  ArrowLeft, Check, Copy, FileDown, Mail, Pencil, Printer, ShoppingCart, Trash2, X,
} from "lucide-react";
import { PillButton, StatusBadge } from "@/components/app-ui";
import { useDeleteQuote, useQuoteAction, useSalesQuote } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { ApiRequestError } from "@/lib/fetcher";
import { Th } from "../../../accounting/_components/shared";
import { AttachmentSection } from "@/components/attachments";
import { ActionRow } from "@/components/action-row";

export default function QuoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: q, isLoading } = useSalesQuote(id);
  const del = useDeleteQuote();
  const send = useQuoteAction(id, "send");
  const accept = useQuoteAction(id, "accept");
  const reject = useQuoteAction(id, "reject");
  const duplicate = useQuoteAction(id, "duplicate");
  const convert = useQuoteAction(id, "convert");
  const [delOpen, setDelOpen] = useState(false);

  const busy = send.isPending || accept.isPending || reject.isPending || duplicate.isPending || convert.isPending || del.isPending;
  const run = (m: { mutateAsync: () => Promise<unknown> }, ok: string) =>
    m.mutateAsync().then(() => message.success(ok)).catch((e) =>
      message.error(e instanceof ApiRequestError ? e.message : "Gagal"),
    );

  if (isLoading || !q) {
    return <div className="p-6"><Skeleton active paragraph={{ rows: 10 }} /></div>;
  }

  const ds = q.display_status;
  const so = q.sales_orders?.[0];

  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/sales/quotes" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-3.5" /> Sales
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/sales/quotes" className="hover:text-bo-ink">Penawaran</Link>
        <span className="text-bo-receding">/</span> {q.doc_no}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-semibold text-bo-ink">{q.doc_no}</h1>
          <StatusBadge status={ds} />
          <span className="rounded-md bg-bo-sand px-2 py-0.5 text-[11px] font-medium text-bo-muted">
            Rev {q.revision}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-3.5" />} onClick={() => window.print()}>
            Cetak
          </PillButton>
          <PillButton icon={<FileDown className="size-3.5" />} onClick={() => window.print()}>
            PDF
          </PillButton>
          {ds === "draft" && (
            <PillButton icon={<Mail className="size-3.5" />} disabled={busy} onClick={() => run(send, "Penawaran dikirim")}>
              Kirim ke Pelanggan
            </PillButton>
          )}
          {["sent", "accepted"].includes(ds) && (
            <PillButton
              variant="accent"
              icon={<ShoppingCart className="size-3.5" />}
              disabled={busy}
              onClick={() => run(convert, `Dikonversi ke Sales Order`)}
            >
              Buat Sales Order
            </PillButton>
          )}
        </div>
      </div>
      <p className="mt-1 text-[13px] text-bo-muted">
        {q.customer.name} · {dateFmt(q.quote_date)} · berlaku hingga {dateFmt(q.valid_until)}
        {q.reference ? ` · Ref ${q.reference}` : ""}
      </p>

      <div className="mt-5 grid grid-cols-[1fr_320px] gap-4">
        <div className="flex flex-col gap-4">
          {/* Items */}
          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <table className="w-full">
              <thead>
                <tr className="bo-thead border-b border-bo-border">
                  <Th className="w-[40px]">No</Th>
                  <Th>Item</Th>
                  <Th className="w-[80px] text-left">Qty</Th>
                  <Th className="w-[120px] text-left">Harga</Th>
                  <Th className="w-[80px] text-left">Diskon</Th>
                  <Th className="w-[110px]">Pajak</Th>
                  <Th className="w-[120px] text-left">Jumlah</Th>
                </tr>
              </thead>
              <tbody>
                {q.items.map((it, i) => (
                  <tr key={it.id} className="border-b border-bo-border last:border-0">
                    <td className="px-4 py-2.5 text-[13px] text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-2.5">
                      <div className="text-[13px] font-medium text-bo-ink">{it.description}</div>
                      {it.product && (
                        <div className="text-[11px] text-bo-receding">{it.product.code}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-left text-[13px] text-bo-muted">
                      {Number(it.qty).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-2.5 text-left text-[13px] text-bo-muted">{rp(it.unit_price)}</td>
                    <td className="px-4 py-2.5 text-left text-[13px] text-bo-muted">
                      {Number(it.discount_pct) > 0 ? `${it.discount_pct}%` : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-[13px] text-bo-muted">
                      {it.tax_code?.code ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-left text-[13px] font-medium text-bo-ink">
                      {rp(it.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end border-t border-bo-border px-4 py-3">
              <div className="w-72 text-[13px]">
                <div className="flex justify-between py-1">
                  <span className="text-bo-muted">Subtotal</span>
                  <span className="text-bo-ink">{rp(q.subtotal)}</span>
                </div>
                {Number(q.discount) > 0 && (
                  <div className="flex justify-between py-1">
                    <span className="text-bo-muted">Diskon</span>
                    <span className="text-bo-ink">− {rp(q.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between py-1">
                  <span className="text-bo-muted">PPN</span>
                  <span className="text-bo-ink">{rp(q.tax_total)}</span>
                </div>
                {Number(q.other_cost) > 0 && (
                  <div className="flex justify-between py-1">
                    <span className="text-bo-muted">Biaya Lainnya</span>
                    <span className="text-bo-ink">{rp(q.other_cost)}</span>
                  </div>
                )}
                <div className="mt-1 flex justify-between border-t border-bo-border pt-2">
                  <span className="font-semibold text-bo-ink">Total</span>
                  <span className="font-display text-lg font-semibold text-bo-ink">{rp(q.total)}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Riwayat Revisi */}
          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="border-b border-bo-border px-4 py-3">
              <h2 className="text-sm font-semibold text-bo-ink">Riwayat Revisi</h2>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bo-thead border-b border-bo-border">
                  <Th className="w-[40px]">No</Th>
                  <Th className="w-[90px]">Versi</Th>
                  <Th className="w-[110px]">Tanggal</Th>
                  <Th>Perubahan</Th>
                  <Th className="w-[140px]">Oleh</Th>
                </tr>
              </thead>
              <tbody>
                {(q.revisions ?? []).slice().reverse().map((r, i) => (
                  <tr key={i} className="border-b border-bo-border last:border-0">
                    <td className="px-4 py-2.5 text-[13px] text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-2.5 text-[13px] font-medium text-bo-ink">Rev {r.rev}</td>
                    <td className="px-4 py-2.5 text-[13px] text-bo-muted">{dateFmt(r.date)}</td>
                    <td className="px-4 py-2.5 text-[13px] text-bo-ink">{r.note}</td>
                    <td className="px-4 py-2.5 text-[13px] text-bo-muted">{r.by ? q.created_by_name ?? "—" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Status Penawaran</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between"><span className="text-bo-muted">Total</span><span className="font-semibold text-bo-ink">{rp(q.total)}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Berlaku Hingga</span><span className="text-bo-ink">{dateFmt(q.valid_until)}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Revisi</span><span className="text-bo-ink">Rev {q.revision}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Direspons</span><span className="text-bo-ink">{q.responded_at ? dateFmt(q.responded_at) : "—"}</span></div>
            </div>
            {so && (
              <div className="mt-3 rounded-lg bg-[#e6f4ea] px-3 py-2 text-xs text-[#2f9e44]">
                Dikonversi ke Sales Order <b>{so.doc_no}</b>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Detail</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between"><span className="text-bo-muted">Pelanggan</span><span className="text-bo-ink">{q.customer.name}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Tanggal</span><span className="text-bo-ink">{dateFmt(q.quote_date)}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Syarat Bayar</span><span className="text-bo-ink">Net {q.payment_terms}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Mata Uang</span><span className="text-bo-ink">{q.currency}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Dibuat oleh</span><span className="text-bo-ink">{q.created_by_name ?? "—"}</span></div>
            </div>
            {q.notes && (
              <p className="mt-3 border-t border-bo-border pt-3 text-xs leading-relaxed text-bo-muted whitespace-pre-line">{q.notes}</p>
            )}
          </section>

          <AttachmentSection entityType="sales_quote" entityId={q.id} />

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Aksi</h2>
            <div className="-mx-[18px] flex flex-col">
              {["draft", "sent", "accepted"].includes(ds) && (
                <ActionRow
                  icon={<Pencil className="size-3.5" />}
                  label={ds !== "draft" ? "Edit → Revisi Baru" : "Edit"}
                  onClick={() => router.push(`/app/sales/quotes/${id}/edit`)}
                />
              )}
              {ds === "sent" && (
                <>
                  <ActionRow
                    icon={<Check className="size-3.5" />}
                    label="Tandai Diterima"
                    onClick={() => run(accept, "Penawaran ditandai diterima")}
                    disabled={busy}
                  />
                  <ActionRow
                    icon={<X className="size-3.5" />}
                    label="Tolak Penawaran"
                    danger
                    onClick={() => run(reject, "Penawaran ditolak")}
                    disabled={busy}
                  />
                </>
              )}
              <ActionRow
                icon={<Copy className="size-3.5" />}
                label="Duplikat"
                onClick={() => duplicate.mutateAsync().then((r) => {
                  message.success("Penawaran diduplikat");
                  router.push(`/app/sales/quotes/${(r as { id: string }).id}`);
                }).catch((e) => message.error(e instanceof ApiRequestError ? e.message : "Gagal"))}
                disabled={busy}
              />
              {["sent", "accepted"].includes(ds) && (
                <ActionRow
                  icon={<ShoppingCart className="size-3.5" />}
                  label="Konversi ke SO"
                  onClick={() => run(convert, "Dikonversi ke Sales Order")}
                  disabled={busy}
                />
              )}
              {ds !== "converted" && (
                <ActionRow
                  icon={<Trash2 className="size-3.5" />}
                  label="Hapus"
                  danger
                  onClick={() => setDelOpen(true)}
                />
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Hapus modal — design `pet` */}
      <Modal open={delOpen} onCancel={() => setDelOpen(false)} footer={null} width={440} centered>
        <div className="flex flex-col items-center gap-3 px-2 py-1">
          <div className="flex size-12 items-center justify-center rounded-full bg-bo-sand">
            <Trash2 className="size-5 text-bo-danger" />
          </div>
          <h3 className="text-[17px] font-semibold text-bo-ink">Hapus Penawaran?</h3>
          <p className="text-center text-[13px] leading-relaxed text-bo-muted">
            {q.doc_no} untuk {q.customer.name} akan dihapus permanen.
          </p>
          <div className="w-full rounded-lg bg-bo-canvas px-3 py-2 text-center text-xs text-bo-muted">
            Penawaran yang sudah dikonversi ke Sales Order tidak dapat dihapus — tolak atau buat revisi sebagai gantinya.
          </div>
          <div className="mt-2 flex w-full gap-3">
            <button
              onClick={() => setDelOpen(false)}
              className="flex h-10 flex-1 items-center justify-center rounded-lg border border-bo-border text-[13px] font-medium text-bo-ink hover:bg-bo-canvas"
            >
              Batal
            </button>
            <button
              disabled={del.isPending}
              onClick={() =>
                del.mutateAsync(id).then(() => {
                  message.success("Penawaran dihapus");
                  router.push("/app/sales/quotes");
                }).catch((e) =>
                  message.error(e instanceof ApiRequestError ? e.message : "Gagal menghapus"),
                )
              }
              className="flex h-10 flex-1 items-center justify-center rounded-lg bg-bo-danger text-[13px] font-medium text-white hover:opacity-90"
            >
              Hapus Penawaran
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
