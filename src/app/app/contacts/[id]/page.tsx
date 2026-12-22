"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Empty, Modal, Select, Skeleton, Switch, message } from "antd";
import { ArrowLeft, FileText, Pencil } from "lucide-react";
import dayjs from "dayjs";
import { PillButton, inputCls, FieldLabel } from "@/components/app-ui";
import { useContact, useContactMutation } from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { ContactDetail, ContactPayload, ContactTransaction } from "@/lib/api";

const initials = (name: string) =>
  name
    .split(" ")
    .filter((w) => /^[A-Za-zÀ-ÿ]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const TYPE_PILLS = (c: ContactDetail) => {
  const pills: { label: string; cls: string }[] = [];
  if (c.is_customer) pills.push({ label: "Pelanggan", cls: "bg-[#e8f0fe] text-bo-info" });
  if (c.is_supplier) pills.push({ label: "Pemasok", cls: "bg-[#fef3e2] text-bo-warning" });
  if (!c.is_customer && !c.is_supplier) pills.push({ label: "Lainnya", cls: "bg-bo-canvas text-bo-muted" });
  return pills;
};

const METHOD_LABEL: Record<string, string> = {
  transfer: "Transfer Bank",
  cash: "Tunai",
  giro: "Giro",
  qris: "QRIS",
};

function statusLabel(t: ContactTransaction): { label: string; cls: string } {
  const overdue = t.due_date && dayjs(t.due_date).isBefore(dayjs(), "day") && (t.status === "posted" || t.status === "partial");
  if (overdue) return { label: "Overdue", cls: "bg-[#fdecea] text-bo-danger" };
  switch (t.status) {
    case "paid":
    case "confirmed":
      return { label: "Lunas", cls: "bg-[#e6f4ea] text-bo-success" };
    case "partial":
      return { label: "Sebagian", cls: "bg-[#fef3e2] text-bo-warning" };
    case "draft":
      return { label: "Draft", cls: "bg-bo-canvas text-bo-muted" };
    case "void":
      return { label: "Void", cls: "bg-[#fdecea] text-bo-danger" };
    default:
      return { label: "Posted", cls: "bg-[#e8f0fe] text-bo-info" };
  }
}

const TX_ROUTE: Record<ContactTransaction["kind"], string> = {
  invoice: "/app/sales/invoices",
  bill: "/app/purchases/bills",
  payment: "/app/sales/payments",
};

function StatCard({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
      <div className="text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">{title}</div>
      <div className="mt-1 font-display text-xl font-semibold text-bo-ink">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-bo-muted">{sub}</div>}
    </div>
  );
}

function RailCard({ title, rows }: { title: string; rows: [string, string | null | undefined][] }) {
  return (
    <section className="rounded-xl border border-bo-border bg-bo-surface p-4">
      <h3 className="mb-3 text-[13px] font-medium text-bo-ink">{title}</h3>
      <dl className="space-y-2.5">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] uppercase tracking-[0.5px] text-bo-receding">{k}</dt>
            <dd className="mt-0.5 text-[13px] text-bo-ink">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const c = useContact(id);
  const mut = useContactMutation(id);
  const [tab, setTab] = useState<"transaksi" | "jurnal">("transaksi");
  const [editOpen, setEditOpen] = useState(false);

  const d = c.data;
  const isCustomer = Boolean(d?.is_customer);
  const txs = d?.transactions ?? [];

  const stats = useMemo(() => {
    if (!d) return [];
    return [
      isCustomer
        ? { title: "Total Piutang", value: rp(d.ar_outstanding), sub: "tagihan belum lunas" }
        : { title: "Total Hutang", value: rp(d.ap_outstanding), sub: "tagihan belum lunas" },
      { title: "Total Transaksi", value: rp(d.total_transaksi), sub: "nilai dokumen posted" },
      isCustomer
        ? { title: "Invoice", value: `${d.invoice_count} dokumen` }
        : { title: "Tagihan", value: `${d.bill_count ?? 0} dokumen` },
      isCustomer
        ? { title: "Pembayaran", value: `${d.payment_count} pembayaran` }
        : { title: "Pembayaran", value: `${d.supplier_payment_count ?? 0} pembayaran` },
    ];
  }, [d, isCustomer]);

  if (c.isLoading)
    return (
      <div className="p-1">
        <Skeleton active paragraph={{ rows: 12 }} />
      </div>
    );
  if (!d) return <Empty description="Kontak tidak ditemukan" />;

  return (
    <div>
      <Link href="/app/contacts" className="mb-1.5 flex items-center gap-2 text-xs text-bo-muted hover:text-bo-ink">
        <ArrowLeft className="size-[13px]" /> Contacts / {d.name}
      </Link>

      <div className="flex items-end justify-between">
        <div className="flex items-center gap-3.5">
          <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-bo-sand text-lg font-medium text-bo-ink">
            {initials(d.name)}
          </span>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-[26px] leading-[1.1] tracking-[-0.52px] text-bo-ink">{d.name}</h1>
              {TYPE_PILLS(d).map((p) => (
                <span key={p.label} className={cn("rounded-full px-2.5 py-[3px] text-[11px]", p.cls)}>
                  {p.label}
                </span>
              ))}
              <span className={cn("rounded-full px-2.5 py-[3px] text-[11px]", d.is_active === false ? "bg-bo-canvas text-bo-muted" : "bg-[#e6f4ea] text-bo-success")}>
                {d.is_active === false ? "Nonaktif" : "Aktif"}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-bo-muted">
              {d.code} · NPWP {d.npwp ?? "—"} · Sejak {d.created_at ? dayjs(d.created_at).format("MMM YYYY") : "—"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Pencil className="size-[13px]" />} onClick={() => setEditOpen(true)}>
            Edit
          </PillButton>
          {isCustomer && (
            <PillButton
              variant="accent"
              icon={<FileText className="size-[13px]" />}
              onClick={() => router.push(`/app/sales/invoices/new?customer_id=${d.id}`)}
            >
              Buat Invoice
            </PillButton>
          )}
          {d.is_supplier && !isCustomer && (
            <PillButton
              variant="accent"
              icon={<FileText className="size-[13px]" />}
              onClick={() => router.push(`/app/purchases/bills/new?supplier_id=${d.id}`)}
            >
              Buat Tagihan
            </PillButton>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_360px] gap-5">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-4 gap-3">
            {stats.map((s) => (
              <StatCard key={s.title} title={s.title} value={s.value} sub={s.sub} />
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
            <div className="flex gap-1 border-b border-bo-border px-4 pt-3">
              {(["transaksi", "jurnal"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "rounded-t-md px-3 pb-2.5 pt-1 text-[13px] capitalize",
                    tab === t ? "border-b-2 border-bo-ink font-medium text-bo-ink" : "text-bo-muted hover:text-bo-ink",
                  )}
                >
                  {t === "transaksi" ? "Transaksi" : "Jurnal"}
                </button>
              ))}
            </div>
            {tab === "transaksi" ? (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-bo-border text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">
                    <th className="w-[48px] px-4 py-2.5">No</th>
                    <th className="w-[100px] px-4 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5">No. Dokumen</th>
                    <th className="px-3 py-2.5">Jenis</th>
                    <th className="w-[130px] px-3 py-2.5 text-left">Jumlah</th>
                    <th className="w-[90px] px-4 py-2.5 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <Empty description="Belum ada transaksi untuk kontak ini" />
                      </td>
                    </tr>
                  )}
                  {txs.map((t, i) => {
                    const s = statusLabel(t);
                    return (
                      <tr
                        key={`${t.kind}-${t.id}`}
                        className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas"
                        onClick={() => {
                          const base = TX_ROUTE[t.kind];
                          if (t.kind === "payment") router.push(`${t.kind === "payment" && d.is_supplier ? "/app/purchases/payments" : base}/${t.id}`);
                          else router.push(`${base}/${t.id}`);
                        }}
                      >
                        <td className="px-4 py-2.5 text-xs text-bo-muted">{i + 1}</td>
                        <td className="px-4 py-2.5 text-xs text-bo-muted">{dayjs(t.date).format("DD/MM/YYYY")}</td>
                        <td className="px-3 py-2.5 text-xs font-medium text-bo-accent hover:underline">{t.doc_no}</td>
                        <td className="px-3 py-2.5 text-xs text-bo-muted">
                          {t.kind === "invoice" ? "Invoice" : t.kind === "bill" ? "Tagihan" : "Pembayaran"}
                        </td>
                        <td className="px-3 py-2.5 text-left text-[13px] font-medium text-bo-ink">{rp(t.amount)}</td>
                        <td className="px-4 py-2.5 text-left">
                          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", s.cls)}>{s.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="px-4 py-10 text-center text-xs text-bo-muted">
                Jurnal terkait kontak ini dapat dilihat di{" "}
                <Link href="/app/accounting/journals" className="text-bo-accent hover:underline">
                  Accounting › Jurnal
                </Link>
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <RailCard
            title="Kontak"
            rows={[
              ["PIC", d.pic_name],
              ["Email", d.email],
              ["Telepon", d.phone],
              ["Alamat", d.billing_address],
            ]}
          />
          <RailCard
            title="Pengaturan"
            rows={[
              ["Syarat pembayaran", `Net ${d.payment_terms ?? 30}`],
              ["Mata uang", "IDR"],
              ["Limit kredit", d.credit_limit != null && toNum(d.credit_limit) > 0 ? rp(d.credit_limit) : "—"],
              ["Metode preferensi", METHOD_LABEL[d.preferred_method ?? ""] ?? d.preferred_method],
            ]}
          />
          <RailCard title="Catatan Internal" rows={[["", d.notes || "—"]]} />
        </div>
      </div>

      <EditContactModal open={editOpen} onClose={() => setEditOpen(false)} contact={d} saving={mut.isPending} onSave={(body) => mut.mutate(body, { onSuccess: () => { message.success("Kontak diperbarui"); setEditOpen(false); }, onError: (e) => message.error(e instanceof Error ? e.message : "Gagal menyimpan") })} />
    </div>
  );
}

function EditContactModal({
  open,
  onClose,
  contact,
  saving,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  contact: ContactDetail;
  saving: boolean;
  onSave: (body: ContactPayload) => void;
}) {
  const [f, setF] = useState(() => ({
    name: contact.name,
    email: contact.email ?? "",
    phone: contact.phone ?? "",
    npwp: contact.npwp ?? "",
    pic_name: contact.pic_name ?? "",
    billing_address: contact.billing_address ?? "",
    payment_terms: contact.payment_terms ?? 30,
    credit_limit: contact.credit_limit ? Number(contact.credit_limit) : 0,
    preferred_method: contact.preferred_method ?? "transfer",
    notes: contact.notes ?? "",
    is_active: contact.is_active !== false,
  }));

  return (
    <Modal key={contact.id + String(open)} open={open} onCancel={onClose} footer={null} title={`Edit — ${contact.name}`} width={560} destroyOnHidden>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <FieldLabel>Nama Kontak *</FieldLabel>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div>
          <FieldLabel>Email</FieldLabel>
          <input className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </div>
        <div>
          <FieldLabel>Telepon</FieldLabel>
          <input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </div>
        <div>
          <FieldLabel>NPWP</FieldLabel>
          <input className={inputCls} value={f.npwp} onChange={(e) => setF({ ...f, npwp: e.target.value })} />
        </div>
        <div>
          <FieldLabel>PIC</FieldLabel>
          <input className={inputCls} value={f.pic_name} onChange={(e) => setF({ ...f, pic_name: e.target.value })} />
        </div>
        <div className="col-span-2">
          <FieldLabel>Alamat Penagihan</FieldLabel>
          <input className={inputCls} value={f.billing_address} onChange={(e) => setF({ ...f, billing_address: e.target.value })} />
        </div>
        <div>
          <FieldLabel>Syarat Pembayaran (hari)</FieldLabel>
          <Select
            className="w-full"
            value={f.payment_terms}
            onChange={(v) => setF({ ...f, payment_terms: v })}
            options={[7, 14, 30, 45, 60, 0].map((n) => ({ value: n, label: n === 0 ? "COD" : `Net ${n}` }))}
          />
        </div>
        <div>
          <FieldLabel>Metode Preferensi</FieldLabel>
          <Select
            className="w-full"
            value={f.preferred_method}
            onChange={(v) => setF({ ...f, preferred_method: v })}
            options={[
              { value: "transfer", label: "Transfer Bank" },
              { value: "cash", label: "Tunai" },
              { value: "giro", label: "Giro" },
              { value: "qris", label: "QRIS" },
            ]}
          />
        </div>
        <div>
          <FieldLabel>Limit Kredit (Rp)</FieldLabel>
          <input className={inputCls} type="number" min={0} value={f.credit_limit} onChange={(e) => setF({ ...f, credit_limit: Number(e.target.value) })} />
        </div>
        <div className="flex items-end justify-between pb-1">
          <div>
            <FieldLabel>Status Aktif</FieldLabel>
            <div className="text-[11px] text-bo-muted">Nonaktif = tak bisa dipilih di dokumen baru</div>
          </div>
          <Switch checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} />
        </div>
        <div className="col-span-2">
          <FieldLabel>Catatan Internal</FieldLabel>
          <textarea className={cn(inputCls, "min-h-16 resize-y")} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </div>
        <div className="col-span-2 flex justify-end gap-2 pt-1">
          <PillButton onClick={onClose}>Batal</PillButton>
          <PillButton variant="accent" disabled={saving} onClick={() => {
            if (!f.name.trim()) return message.warning("Nama wajib diisi");
            onSave({ ...f, credit_limit: f.credit_limit || undefined });
          }}>
            {saving ? "Menyimpan…" : "Simpan Perubahan"}
          </PillButton>
        </div>
      </div>
    </Modal>
  );
}
