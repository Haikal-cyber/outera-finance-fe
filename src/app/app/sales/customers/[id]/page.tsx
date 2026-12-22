"use client";

import { use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Select, Skeleton } from "antd";
import { ArrowLeft, FileText, NotebookText, Pencil } from "lucide-react";
import { PillButton, displayStatus, StatusBadge } from "@/components/app-ui";
import { useContact } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";

const METHOD_LABELS: Record<string, string> = {
  transfer: "Transfer Bank",
  cash: "Tunai",
  giro: "Cek/Giro",
  other: "QRIS",
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts[0] && /^[A-Z]{1,3}\.?$/i.test(parts[0])) return parts[0].replace(".", "").toUpperCase().slice(0, 3);
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: c, isLoading } = useContact(id);
  const [txnFilter, setTxnFilter] = useState("");

  const txns = useMemo(() => {
    const all = c?.transactions ?? [];
    if (!txnFilter) return all;
    return all.filter((t) => t.kind === txnFilter);
  }, [c, txnFilter]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton active paragraph={{ rows: 1 }} />
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    );
  }

  if (!c) {
    return <Empty description="Pelanggan tidak ditemukan" />;
  }

  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs text-bo-muted">
        <button
          onClick={() => router.push("/app/sales/customers")}
          className="text-bo-muted hover:text-bo-ink"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-3.5" />
        </button>
        <button onClick={() => router.push("/app/sales/customers")} className="hover:text-bo-ink">
          Pelanggan
        </button>
        <span className="text-bo-receding">/</span>
        <span className="text-bo-ink">{c.name}</span>
      </div>

      {/* Header card */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-bo-border bg-bo-surface px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-bo-sand text-xs font-medium text-bo-muted">
            {initials(c.name)}
          </span>
          <h1 className="font-display text-xl font-semibold text-bo-ink">{c.name}</h1>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
              c.is_active === false ? "bg-bo-canvas text-bo-muted" : "bg-[#e6f4ea] text-[#2f9e44]",
            )}
          >
            {c.is_active === false ? "Nonaktif" : "Aktif"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Pencil className="size-[13px]" />} onClick={() => router.push(`/app/sales/customers/${id}/edit`)}>
            Edit
          </PillButton>
          <PillButton icon={<NotebookText className="size-[13px]" />} onClick={() => router.push(`/app/sales/customers/${id}/statement`)}>
            Kartu Piutang
          </PillButton>
          <PillButton
            variant="accent"
            icon={<FileText className="size-[13px]" />}
            onClick={() => router.push(`/app/sales/invoices/new?customer_id=${id}`)}
          >
            Buat Invoice
          </PillButton>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-3 grid grid-cols-4 gap-3">
        <StatCard label="Total Piutang" value={rp(c.ar_outstanding)} color="text-bo-warning" />
        <StatCard label="Total Transaksi" value={rp(c.total_transaksi ?? 0)} color="text-bo-ink" />
        <StatCard label="Invoice" value={`${c.invoice_count} dokumen`} color="text-bo-ink" />
        <StatCard label="Pembayaran" value={`${c.payment_count} pembayaran`} color="text-bo-success" />
      </div>

      <div className="mt-3 grid grid-cols-[1fr_360px] items-start gap-3">
        {/* Riwayat Transaksi */}
        <div className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
          <div className="flex items-center justify-between border-b border-bo-border px-4 py-3">
            <h2 className="text-sm font-semibold text-bo-ink">Riwayat Transaksi</h2>
            <Select
              size="small"
              value={txnFilter}
              onChange={setTxnFilter}
              className="w-[140px]"
              options={[
                { value: "", label: "Semua Transaksi" },
                { value: "invoice", label: "Invoice" },
                { value: "payment", label: "Pembayaran" },
              ]}
            />
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-bo-border text-left">
                <Th className="w-[40px]">No</Th>
                <Th className="w-[90px]">Tanggal</Th>
                <Th className="w-[130px]">Dokumen</Th>
                <Th>Tipe</Th>
                <Th className="w-[110px] text-left">Jumlah</Th>
                <Th className="w-[80px] text-left">Status</Th>
              </tr>
            </thead>
            <tbody>
              {txns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14">
                    <Empty description="Belum ada transaksi" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  </td>
                </tr>
              ) : (
                txns.map((t, i) => (
                  <tr
                    key={`${t.kind}-${t.id}`}
                    onClick={() =>
                      router.push(t.kind === "invoice" ? `/app/sales/invoices/${t.id}` : `/app/sales/payments/${t.id}`)
                    }
                    className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas/60"
                  >
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(t.date)}</td>
                    <td className="px-4 py-[11px] text-[13px] font-medium text-bo-ink">{t.doc_no}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                      {t.kind === "invoice" ? "Invoice" : "Pembayaran"}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-ink">{rp(t.amount)}</td>
                    <td className="px-4 py-[11px] text-left">
                      <StatusBadge
                        status={
                          t.kind === "payment"
                            ? t.status === "confirmed"
                              ? "paid"
                              : "void"
                            : displayStatus(t.status, t.due_date ?? undefined, t.outstanding ?? undefined)
                        }
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Kontak</h2>
            <dl className="flex flex-col gap-2.5 border-t border-bo-border/60 pt-3">
              <KV k="PIC" v={c.pic_name || "—"} />
              <KV k="Email" v={c.email || "—"} />
              <KV k="Telepon" v={c.phone || "—"} />
              <KV k="Alamat" v={c.billing_address || "—"} />
            </dl>
          </div>
          <div className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
            <h2 className="mb-2 text-sm font-semibold text-bo-ink">Pengaturan</h2>
            <dl className="flex flex-col gap-2.5 border-t border-bo-border/60 pt-3">
              <KV k="Syarat pembayaran" v={`Net ${c.payment_terms ?? 30}`} right />
              <KV k="Mata uang" v="IDR" right />
              <KV
                k="Limit kredit"
                v={c.credit_limit && Number(c.credit_limit) > 0 ? rp(c.credit_limit) : "—"}
                right
              />
              <KV k="Metode preferensi" v={METHOD_LABELS[c.preferred_method ?? ""] ?? "—"} right />
            </dl>
          </div>
          {c.notes && (
            <div className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
              <h2 className="mb-2 text-sm font-semibold text-bo-ink">Catatan Internal</h2>
              <p className="border-t border-bo-border/60 pt-3 text-[11px] leading-relaxed text-bo-muted">{c.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-[10px] border border-bo-border bg-bo-surface px-3.5 py-2.5">
      <div className="text-[11px] text-bo-muted">{label}</div>
      <div className={cn("mt-0.5 text-[15px] font-medium", color)}>{value}</div>
    </div>
  );
}

function KV({ k, v, right }: { k: string; v: string; right?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-xs text-bo-muted">{k}</dt>
      <dd className={cn("text-xs text-bo-ink", right ? "text-left" : "text-left")}>{v}</dd>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink",
        className,
      )}
    >
      {children}
    </th>
  );
}
