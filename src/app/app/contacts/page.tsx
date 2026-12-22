"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Modal, Select, Skeleton, message } from "antd";
import { ChevronDown, ChevronLeft, ChevronRight, Download, Funnel, Plus, Search, X } from "lucide-react";
import { PillButton, inputCls, FieldLabel } from "@/components/app-ui";
import { useContacts, useContactMutation } from "@/lib/hooks";
import { rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageBtn, Th } from "../accounting/_components/shared";

const LIMIT = 20;

const initials = (name: string) =>
  name
    .split(" ")
    .filter((w) => /^[A-Za-zÀ-ÿ]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const AVATAR_COLORS = [
  "bg-[#e8f0fe] text-bo-info",
  "bg-[#e6f4ea] text-bo-success",
  "bg-[#fef3e2] text-bo-warning",
  "bg-[#fdecea] text-bo-danger",
];
const avatarColor = (name: string) => AVATAR_COLORS[(name.charCodeAt(0) + (name.charCodeAt(1) || 0)) % AVATAR_COLORS.length];

const TYPE_LABEL = (c: { is_customer?: boolean; is_supplier?: boolean }) =>
  c.is_customer && c.is_supplier ? "Pelanggan & Pemasok" : c.is_customer ? "Pelanggan" : c.is_supplier ? "Pemasok" : "Lainnya";
const TYPE_TONE = (c: { is_customer?: boolean; is_supplier?: boolean }) =>
  c.is_customer ? "bg-[#e8f0fe] text-bo-info" : c.is_supplier ? "bg-[#fef3e2] text-bo-warning" : "bg-bo-canvas text-bo-muted";

export default function ContactsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const filters = useMemo(
    () => ({
      type: (type || undefined) as "customer" | "supplier" | "other" | undefined,
      status: status || undefined,
      search: search || undefined,
      page,
      limit: LIMIT,
    }),
    [type, status, search, page],
  );
  const list = useContacts(filters);
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;
  const tc = list.data?.type_counts;
  const totalPages = meta?.total_pages ?? 1;

  const exportCsv = () => {
    const csv = [
      ["Nama", "Kode", "Tipe", "NPWP", "Email", "Total Transaksi", "Status"].join(","),
      ...rows.map((c) =>
        [c.name, c.code ?? "", TYPE_LABEL(c), c.npwp ?? "—", c.email ?? "—", Number(c.total_transaksi ?? 0), c.is_active === false ? "Nonaktif" : "Aktif"].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "kontak.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Contacts <span className="mx-1 text-bo-receding">/</span> Kontak
      </div>

      <div className="mt-1 flex items-end justify-between">
        <h1 className="font-display text-[28px] leading-[1.1] tracking-[-0.56px] text-bo-ink">Kontak</h1>
        <div className="flex items-center gap-2">
          <PillButton icon={<Funnel className="size-[13px]" />} onClick={() => message.info("Gunakan chip filter di bawah")}>
            Filter
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton variant="accent" icon={<Plus className="size-3.5" />} onClick={() => setCreateOpen(true)}>
            Tambah Kontak
          </PillButton>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] w-[320px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
          <Search className="size-3.5 text-bo-receding" />
          <input
            className="w-full bg-transparent text-xs outline-none placeholder:text-bo-receding"
            placeholder="Cari nama / NPWP / email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X className="size-3 text-bo-muted" />
            </button>
          )}
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Tipe:
          <Select
            variant="borderless"
            size="small"
            className="min-w-24"
            value={type}
            onChange={(v) => {
              setType(v);
              setPage(1);
            }}
            options={[
              { value: "", label: "Semua" },
              { value: "customer", label: "Pelanggan" },
              { value: "supplier", label: "Pemasok" },
              { value: "other", label: "Lainnya" },
            ]}
            suffixIcon={<ChevronDown className="size-3.5" />}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Status:
          <Select
            variant="borderless"
            size="small"
            className="min-w-20"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={[
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Nonaktif" },
              { value: "", label: "Semua" },
            ]}
            suffixIcon={<ChevronDown className="size-3.5" />}
          />
        </div>
      </div>

      <section className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-bo-border text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">
              <Th className="w-[48px]">No</Th>
              <Th>Nama</Th>
              <Th>Tipe</Th>
              <Th>NPWP</Th>
              <Th>Email</Th>
              <Th className="text-left">Total Transaksi</Th>
              <Th className="text-left">Status</Th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-4">
                  <Skeleton active paragraph={{ rows: 6 }} title={false} />
                </td>
              </tr>
            )}
            {!list.isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <Empty description="Belum ada kontak" />
                </td>
              </tr>
            )}
            {rows.map((c, i) => (
              <tr
                key={c.id}
                className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas"
                onClick={() => router.push(`/app/contacts/${c.id}`)}
              >
                <td className="px-4 py-2.5 text-[13px] text-bo-muted">
                  {(page - 1) * LIMIT + i + 1}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className={cn("flex size-8 items-center justify-center rounded-[10px] text-[11px] font-semibold", avatarColor(c.name))}>
                      {initials(c.name)}
                    </span>
                    <div>
                      <div className="text-[13px] font-medium text-bo-ink">{c.name}</div>
                      <div className="text-[11px] text-bo-receding">{c.code}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", TYPE_TONE(c))}>{TYPE_LABEL(c)}</span>
                </td>
                <td className="px-3 py-2.5 text-xs text-bo-muted">{c.npwp ?? "—"}</td>
                <td className="px-3 py-2.5 text-xs text-bo-muted">{c.email ?? "—"}</td>
                <td className="px-3 py-2.5 text-left text-[13px] font-medium text-bo-ink">{rp(c.total_transaksi)}</td>
                <td className="px-4 py-2.5 text-left">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      c.is_active === false ? "bg-bo-canvas text-bo-muted" : "bg-[#e6f4ea] text-bo-success",
                    )}
                  >
                    {c.is_active === false ? "Nonaktif" : "Aktif"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            Menampilkan {rows.length} dari {meta?.total ?? 0} kontak
            {tc && (
              <>
                {" "}
                · Pelanggan: {tc.customer} · Pemasok: {tc.supplier} · Lainnya: {tc.other}
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <PageBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="size-3.5" />
            </PageBtn>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
              <PageBtn key={p} active={p === page} onClick={() => setPage(p)}>
                {p}
              </PageBtn>
            ))}
            <PageBtn disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              <ChevronRight className="size-3.5" />
            </PageBtn>
          </div>
        </div>
      </section>

      <CreateContactModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(id) => router.push(`/app/contacts/${id}`)} />
    </div>
  );
}

function CreateContactModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"customer" | "supplier">("customer");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [npwp, setNpwp] = useState("");
  const mut = useContactMutation();

  const submit = () => {
    if (!name.trim()) {
      message.warning("Nama kontak wajib diisi");
      return;
    }
    mut.mutate(
      { name: name.trim(), is_customer: kind === "customer", is_supplier: kind === "supplier", email: email || undefined, phone: phone || undefined, npwp: npwp || undefined },
      {
        onSuccess: (c) => {
          message.success(`Kontak ${c.name} tersimpan`);
          setName("");
          setEmail("");
          setPhone("");
          setNpwp("");
          onCreated(c.id);
        },
        onError: (e) => message.error(e instanceof Error ? e.message : "Gagal menyimpan kontak"),
      },
    );
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Kontak Baru" width={440} destroyOnHidden>
      <div className="mt-2 space-y-3">
        <div>
          <FieldLabel>Nama Kontak *</FieldLabel>
          <input className={inputCls} placeholder="cth. CV Maju Jaya" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Tipe</FieldLabel>
          <Select
            className="w-full"
            value={kind}
            onChange={setKind}
            options={[
              { value: "customer", label: "Pelanggan" },
              { value: "supplier", label: "Pemasok" },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Email</FieldLabel>
            <input className={inputCls} placeholder="email@contoh.co.id" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Telepon</FieldLabel>
            <input className={inputCls} placeholder="+62 …" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>
        <div>
          <FieldLabel>NPWP</FieldLabel>
          <input className={inputCls} placeholder="01.234.567.8-012.345" value={npwp} onChange={(e) => setNpwp(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <PillButton onClick={onClose}>Batal</PillButton>
          <PillButton variant="accent" onClick={submit} disabled={mut.isPending}>
            {mut.isPending ? "Menyimpan…" : "Simpan Kontak"}
          </PillButton>
        </div>
      </div>
    </Modal>
  );
}
