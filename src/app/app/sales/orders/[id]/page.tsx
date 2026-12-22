"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Modal, Skeleton, message } from "antd";
import {
  ArrowLeft, FileText, Mail, Pencil, Printer, Trash2, Truck, X,
} from "lucide-react";
import { PillButton, StatusBadge } from "@/components/app-ui";
import {
  useDeleteOrder, useDeliverOrder, useOrderAction, useSalesOrder,
} from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { ApiRequestError } from "@/lib/fetcher";
import { Th } from "../../../accounting/_components/shared";
import { AttachmentSection } from "@/components/attachments";
import { ActionRow } from "@/components/action-row";

const DELIVERY_STATUS_LABELS: Record<string, string> = {
  draft: "Dijadwalkan",
  shipped: "Perjalanan",
  delivered: "Terkirim",
  cancelled: "Dibatalkan",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: so, isLoading } = useSalesOrder(id);
  const del = useDeleteOrder();
  const deliver = useDeliverOrder(id);
  const confirm = useOrderAction(id, "confirm");
  const send = useOrderAction(id, "send");
  const cancel = useOrderAction(id, "cancel");
  const invoice = useOrderAction(id, "invoice");

  const [deliverOpen, setDeliverOpen] = useState(false);
  const [deliverQty, setDeliverQty] = useState<Record<string, number>>({});
  const [delOpen, setDelOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const busy =
    confirm.isPending || send.isPending || cancel.isPending || invoice.isPending ||
    deliver.isPending || del.isPending;
  const run = (m: { mutateAsync: () => Promise<unknown> }, ok: string, after?: () => void) =>
    m.mutateAsync().then(() => { message.success(ok); after?.(); }).catch((e) =>
      message.error(e instanceof ApiRequestError ? e.message : "Gagal"),
    );

  if (isLoading || !so) {
    return <div className="p-6"><Skeleton active paragraph={{ rows: 10 }} /></div>;
  }

  const canDeliver = ["confirmed", "partial"].includes(so.status);
  const canCancel = !["cancelled", "fulfilled"].includes(so.status);
  const canDelete = so.status !== "fulfilled";
  const remaining = (it: { qty: string | number; qty_delivered: string | number }) =>
    Number(it.qty) - Number(it.qty_delivered);
  const reservedUnits = so.items
    .filter((i) => i.product?.type === "stock")
    .reduce((a, i) => a + Number(i.qty_reserved), 0);

  const submitDelivery = async () => {
    const items = so.items
      .filter((it) => (deliverQty[it.id] ?? 0) > 0)
      .map((it) => ({ order_item_id: it.id, qty: deliverQty[it.id] }));
    if (!items.length) {
      message.error("Isi qty minimal satu item");
      return;
    }
    try {
      const d = (await deliver.mutateAsync({ items })) as { doc_no: string };
      message.success(`Pengiriman ${d.doc_no} dibuat — stok berkurang & jurnal HPP terposting`);
      setDeliverOpen(false);
      setDeliverQty({});
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal membuat pengiriman");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-bo-muted">
        <Link href="/app/sales/orders" className="flex items-center gap-1 hover:text-bo-ink">
          <ArrowLeft className="size-3.5" /> Sales
        </Link>
        <span className="text-bo-receding">/</span>
        <Link href="/app/sales/orders" className="hover:text-bo-ink">Sales Order</Link>
        <span className="text-bo-receding">/</span> {so.doc_no}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-semibold text-bo-ink">{so.doc_no}</h1>
          <StatusBadge status={so.status} />
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-3.5" />} onClick={() => window.print()}>Cetak</PillButton>
          <PillButton onClick={() => window.print()}>PDF</PillButton>
          {so.status !== "draft" && !so.sent_at && (
            <PillButton icon={<Mail className="size-3.5" />} disabled={busy} onClick={() => run(send, "SO dikirim ke pelanggan")}>
              Kirim ke Pelanggan
            </PillButton>
          )}
          {so.status === "draft" ? (
            <PillButton variant="accent" disabled={busy} onClick={() => run(confirm, "SO dikonfirmasi — stok direservasi")}>
              Konfirmasi SO
            </PillButton>
          ) : canDeliver ? (
            <PillButton variant="accent" icon={<Truck className="size-3.5" />} onClick={() => setDeliverOpen(true)}>
              Buat Pengiriman
            </PillButton>
          ) : null}
        </div>
      </div>
      <p className="mt-1 text-[13px] text-bo-muted">
        {so.customer.name} · order {dateFmt(so.order_date)}
        {so.quote ? ` · Ref. penawaran: ${so.quote.doc_no}` : ""} · jurnal terbit saat pengiriman &amp; invoice
      </p>

      <div className="mt-5 grid grid-cols-[1fr_320px] gap-4">
        <div className="flex flex-col gap-4">
          {/* Items + progress */}
          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="flex items-center justify-between border-b border-bo-border px-4 py-3">
              <h2 className="text-sm font-semibold text-bo-ink">Progress Pemenuhan</h2>
              <span className="text-xs text-bo-muted">
                {so.progress.delivered_qty} dari {so.progress.total_qty} item ·{" "}
                <b className="text-bo-ink">{so.progress.pct}% terpenuhi</b>
              </span>
            </div>
            <div className="h-1.5 w-full bg-bo-canvas">
              <div className="h-full bg-[#2f9e44]" style={{ width: `${so.progress.pct}%` }} />
            </div>
            <table className="w-full">
              <thead>
                <tr className="bo-thead border-b border-bo-border">
                  <Th className="w-[40px]">No</Th>
                  <Th>Item</Th>
                  <Th className="w-[70px] text-left">Qty</Th>
                  <Th className="w-[80px] text-left">Terkirim</Th>
                  <Th className="w-[70px] text-left">Sisa</Th>
                  <Th className="w-[110px] text-left">Harga</Th>
                  <Th className="w-[110px] text-left">Jumlah</Th>
                </tr>
              </thead>
              <tbody>
                {so.items.map((it, i) => (
                  <tr key={it.id} className="border-b border-bo-border last:border-0">
                    <td className="px-4 py-2.5 text-[13px] text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-2.5">
                      <div className="text-[13px] font-medium text-bo-ink">{it.description}</div>
                      {it.product && (
                        <div className="text-[11px] text-bo-receding">
                          {it.product.code}
                          {it.product.type === "stock" && ` · stok ${it.product.stock}`}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-left text-[13px] text-bo-muted">{Number(it.qty).toLocaleString("id-ID")}</td>
                    <td className="px-4 py-2.5 text-left text-[13px] font-medium text-[#2f9e44]">
                      {Number(it.qty_delivered).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-2.5 text-left text-[13px] text-bo-muted">
                      {remaining(it).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-2.5 text-left text-[13px] text-bo-muted">{rp(it.unit_price)}</td>
                    <td className="px-4 py-2.5 text-left text-[13px] font-medium text-bo-ink">{rp(it.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end border-t border-bo-border px-4 py-3">
              <div className="w-72 text-[13px]">
                <div className="flex justify-between py-1"><span className="text-bo-muted">Subtotal</span><span className="text-bo-ink">{rp(so.subtotal)}</span></div>
                {Number(so.discount) > 0 && (
                  <div className="flex justify-between py-1"><span className="text-bo-muted">Diskon</span><span className="text-bo-ink">− {rp(so.discount)}</span></div>
                )}
                <div className="flex justify-between py-1"><span className="text-bo-muted">Pajak (PPN 11%)</span><span className="text-bo-ink">{rp(so.tax_total)}</span></div>
                {Number(so.other_cost) > 0 && (
                  <div className="flex justify-between py-1"><span className="text-bo-muted">Biaya Lainnya</span><span className="text-bo-ink">{rp(so.other_cost)}</span></div>
                )}
                <div className="mt-1 flex justify-between border-t border-bo-border pt-2">
                  <span className="font-semibold text-bo-ink">Total Order</span>
                  <span className="font-display text-lg font-semibold text-bo-ink">{rp(so.total)}</span>
                </div>
              </div>
            </div>
          </section>

          {so.status !== "draft" && reservedUnits > 0 && (
            <div className="rounded-xl border border-bo-border bg-[#fff4e5] px-4 py-3 text-[13px] text-bo-warning">
              Reservasi stok: <b>Stok untuk {reservedUnits} unit direservasi</b> saat SO dikonfirmasi
            </div>
          )}

          {/* Pengiriman Terkait */}
          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="border-b border-bo-border px-4 py-3">
              <h2 className="text-sm font-semibold text-bo-ink">Pengiriman Terkait</h2>
            </div>
            {so.deliveries.length === 0 ? (
              <p className="px-4 py-6 text-center text-[13px] text-bo-muted">
                Belum ada pengiriman
              </p>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bo-thead border-b border-bo-border">
                    <Th className="w-[40px]">No</Th>
                    <Th className="w-[140px]">No. SJ</Th>
                    <Th className="w-[120px]">Tanggal</Th>
                    <Th>Item</Th>
                    <Th className="w-[120px] text-left">Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {so.deliveries.map((d, i) => (
                    <tr key={d.id} className="border-b border-bo-border last:border-0">
                      <td className="px-4 py-2.5 text-[13px] text-bo-muted">{i + 1}</td>
                      <td className="px-4 py-2.5 text-[13px] font-medium text-bo-accent">{d.doc_no}</td>
                      <td className="px-4 py-2.5 text-[13px] text-bo-muted">{dateFmt(d.delivery_date)}</td>
                      <td className="px-4 py-2.5 text-[13px] text-bo-muted">
                        {d.items.reduce((a, i) => a + Number(i.qty), 0)} unit ·{" "}
                        {d.items.map((i) => i.description).slice(0, 2).join(", ")}
                        {d.items.length > 2 ? "…" : ""}
                      </td>
                      <td className="px-4 py-2.5 text-left">
                        <span className="rounded-md bg-[#e3ebff] px-2 py-0.5 text-xs font-medium text-bo-accent">
                          {DELIVERY_STATUS_LABELS[d.status] ?? d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Detail</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between"><span className="text-bo-muted">Pelanggan</span><span className="text-bo-ink">{so.customer.name}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Tanggal Order</span><span className="text-bo-ink">{dateFmt(so.order_date)}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Est. Kirim</span><span className="text-bo-ink">{so.est_delivery ? dateFmt(so.est_delivery) : "—"}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Syarat</span><span className="text-bo-ink">Net {so.payment_terms}</span></div>
              <div className="flex justify-between"><span className="text-bo-muted">Dibuat oleh</span><span className="text-bo-ink">{so.created_by_name ?? "—"}</span></div>
            </div>
            {so.notes && (
              <p className="mt-3 border-t border-bo-border pt-3 text-xs leading-relaxed text-bo-muted whitespace-pre-line">{so.notes}</p>
            )}
            {so.invoice && (
              <Link
                href={`/app/sales/invoices/${so.invoice.id}`}
                className="mt-3 flex items-center gap-2 rounded-lg bg-[#e6f4ea] px-3 py-2 text-xs text-[#2f9e44]"
              >
                <FileText className="size-3.5" /> Invoice <b>{so.invoice.doc_no}</b> dibuat dari SO ini
              </Link>
            )}
          </section>

          <AttachmentSection entityType="sales_order" entityId={so.id} />

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="mb-2.5 text-sm font-semibold text-bo-ink">Aksi</h2>
            <div className="-mx-[18px] flex flex-col">
              {so.status === "draft" && (
                <ActionRow
                  icon={<Pencil className="size-3.5" />}
                  label="Edit"
                  onClick={() => router.push(`/app/sales/orders/${id}/edit`)}
                />
              )}
              {canDeliver && (
                <ActionRow
                  icon={<Truck className="size-3.5" />}
                  label="Buat Pengiriman"
                  onClick={() => setDeliverOpen(true)}
                />
              )}
              {["partial", "fulfilled", "confirmed"].includes(so.status) && !so.invoice && so.progress.delivered_qty > 0 && (
                <ActionRow
                  icon={<FileText className="size-3.5" />}
                  label="Buat Invoice"
                  onClick={() => run(invoice, "Invoice draft dibuat dari item terkirim")}
                  disabled={busy}
                />
              )}
              {so.quote && (
                <ActionRow
                  icon={<FileText className="size-3.5" />}
                  label={`Lihat Penawaran ${so.quote.doc_no}`}
                  onClick={() => router.push(`/app/sales/quotes/${so.quote!.id}`)}
                />
              )}
              {canCancel && (
                <ActionRow
                  icon={<X className="size-3.5" />}
                  label="Batalkan SO"
                  danger
                  onClick={() => setCancelOpen(true)}
                />
              )}
              {canDelete && (
                <ActionRow
                  icon={<Trash2 className="size-3.5" />}
                  label="Hapus Sales Order"
                  danger
                  onClick={() => setDelOpen(true)}
                />
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Buat Pengiriman modal */}
      <Modal open={deliverOpen} onCancel={() => setDeliverOpen(false)} footer={null} width={520} title="Buat Pengiriman">
        <p className="text-xs text-bo-muted">
          Isi qty yang dikirim — stok akan berkurang &amp; jurnal HPP terposting. Sisa item tetap menunggu pengiriman.
        </p>
        <table className="mt-3 w-full">
          <thead>
            <tr className="bo-thead border-b border-bo-border">
              <Th className="w-[40px]">No</Th>
              <Th>Item</Th>
              <Th className="w-[70px] text-left">Sisa</Th>
              <Th className="w-[110px] text-left">Qty Kirim</Th>
            </tr>
          </thead>
          <tbody>
            {so.items.filter((it) => remaining(it) > 0).map((it, i) => (
              <tr key={it.id} className="border-b border-bo-border">
                <td className="px-3 py-2 text-[13px] text-bo-muted">{i + 1}</td>
                <td className="px-3 py-2 text-[13px] text-bo-ink">{it.description}</td>
                <td className="px-3 py-2 text-left text-[13px] text-bo-muted">{remaining(it)}</td>
                <td className="px-3 py-2 text-left">
                  <input
                    className="h-8 w-24 rounded-md border border-bo-border bg-bo-surface px-2 text-left text-xs text-bo-ink outline-none focus:border-bo-accent"
                    placeholder="0"
                    value={deliverQty[it.id] || ""}
                    onChange={(e) => {
                      const n = Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, remaining(it));
                      setDeliverQty((q) => ({ ...q, [it.id]: n }));
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex justify-end gap-2">
          <PillButton onClick={() => setDeliverOpen(false)}>Batal</PillButton>
          <PillButton variant="accent" disabled={deliver.isPending} onClick={submitDelivery}>
            Kirim {Object.values(deliverQty).reduce((a, b) => a + b, 0)} item
          </PillButton>
        </div>
      </Modal>

      {/* Batalkan SO modal */}
      <Modal open={cancelOpen} onCancel={() => setCancelOpen(false)} footer={null} width={420} centered>
        <h3 className="text-[15px] font-semibold text-bo-ink">Batalkan Sales Order?</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-bo-muted">
          Reservasi stok untuk {reservedUnits} unit tersisa akan dilepas. SO yang sudah memiliki
          pengiriman <b>dibatalkan</b>, bukan dihapus.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <PillButton onClick={() => setCancelOpen(false)}>Batal</PillButton>
          <PillButton
            disabled={busy}
            onClick={() => run(cancel, "SO dibatalkan — reservasi dilepas", () => setCancelOpen(false))}
          >
            Batalkan SO
          </PillButton>
        </div>
      </Modal>

      {/* Hapus modal — design `poe` */}
      <Modal open={delOpen} onCancel={() => setDelOpen(false)} footer={null} width={440} centered>
        <div className="flex flex-col items-center gap-3 px-2 py-1">
          <div className="flex size-12 items-center justify-center rounded-full bg-bo-sand">
            <Trash2 className="size-5 text-bo-danger" />
          </div>
          <h3 className="text-[17px] font-semibold text-bo-ink">Hapus Sales Order?</h3>
          <p className="text-center text-[13px] leading-relaxed text-bo-muted">
            {so.doc_no} untuk {so.customer.name} akan dihapus permanen.
          </p>
          <div className="w-full rounded-lg bg-bo-canvas px-3 py-2 text-center text-xs text-bo-muted">
            Reservasi stok untuk {reservedUnits} unit tersisa akan dilepas. SO yang sudah memiliki
            pengiriman dibatalkan, bukan dihapus.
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
                  message.success("Sales Order dihapus");
                  router.push("/app/sales/orders");
                }).catch((e) =>
                  message.error(e instanceof ApiRequestError ? e.message : "Gagal menghapus"),
                )
              }
              className="flex h-10 flex-1 items-center justify-center rounded-lg bg-bo-danger text-[13px] font-medium text-white hover:opacity-90"
            >
              Hapus Sales Order
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
