"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Modal, Popover, Select, Skeleton, Switch, Input, message } from "antd";
import { Download, Funnel, Pencil, Plus, Search, TriangleAlert, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useAccountingPeriods, useCoaAccounts, useUpdateCoaAccount } from "@/lib/hooks";
import { rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { CoaAccount } from "@/lib/api";
import { Chip } from "../_components/shared";

const SALDO_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "nonzero", label: "Ada saldo" },
  { value: "zero", label: "Saldo nol" },
];

const COLS = "grid grid-cols-[48px_90px_1fr_140px_130px_120px_80px] items-center gap-4 px-4";

export default function CoaPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [saldo, setSaldo] = useState("");
  const [editAccount, setEditAccount] = useState<CoaAccount | null>(null);

  const { data: accounts, isLoading } = useCoaAccounts(search || undefined);
  const { data: periods } = useAccountingPeriods();

  const activePeriod = useMemo(() => {
    const today = dayjs().format("YYYY-MM-DD");
    return (periods ?? []).find(
      (p) => p.status === "open" && p.start_date <= today && p.end_date >= today,
    ) ?? (periods ?? []).find((p) => p.status === "open");
  }, [periods]);

  const categories = useMemo(() => {
    const map = new Map<string, { code: string; name: string; sort_order: number }>();
    for (const a of accounts ?? []) map.set(a.category.code, a.category);
    return [...map.values()].sort((x, y) => x.sort_order - y.sort_order);
  }, [accounts]);

  /** Saldo akun + seluruh anak (header = agregat anak). */
  const balanceOf = useMemo(() => {
    const children = new Map<string | null, CoaAccount[]>();
    for (const a of accounts ?? []) {
      const key = a.parent?.code ?? null;
      const arr = children.get(key) ?? [];
      arr.push(a);
      children.set(key, arr);
    }
    const byCode = new Map((accounts ?? []).map((a) => [a.code, a]));
    const memo = new Map<string, number>();
    const sum = (code: string): number => {
      if (memo.has(code)) return memo.get(code)!;
      const acc = byCode.get(code);
      if (!acc) return 0;
      let total = acc.balance ?? 0;
      for (const child of children.get(code) ?? []) total += sum(child.code);
      memo.set(code, total);
      return total;
    };
    return (a: CoaAccount) => sum(a.code);
  }, [accounts]);

  const rows = useMemo(() => {
    let list = accounts ?? [];
    if (categoryCode) list = list.filter((a) => a.category.code === categoryCode);
    if (saldo === "nonzero") list = list.filter((a) => Math.abs(balanceOf(a)) > 0.005);
    if (saldo === "zero") list = list.filter((a) => Math.abs(balanceOf(a)) <= 0.005);
    return list;
  }, [accounts, categoryCode, saldo, balanceOf]);

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; sort: number; rows: CoaAccount[] }>();
    for (const a of rows) {
      const g = map.get(a.category.code) ?? { name: a.category.name, sort: a.category.sort_order, rows: [] };
      g.rows.push(a);
      map.set(a.category.code, g);
    }
    return [...map.entries()].sort((x, y) => x[1].sort - y[1].sort);
  }, [rows]);

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["Kode", "Nama Akun", "Kategori", "Normal", "Saldo", "Status"].join(","),
      ...rows.map((a) =>
        [
          esc(a.code), esc(a.name), esc(a.category.name),
          a.normal_balance === "D" ? "Debit" : "Kredit",
          String(balanceOf(a)),
          a.is_active ? "Aktif" : "Nonaktif",
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const el = document.createElement("a");
    el.href = url;
    el.download = `daftar-akun-${dayjs().format("YYYYMMDD")}.csv`;
    el.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Accounting <span className="mx-1 text-bo-receding">/</span> Akuntansi{" "}
        <span className="mx-1 text-bo-receding">/</span> Daftar Akun
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Daftar Akun (COA)</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            Template: UMKM Standar Indonesia · {accounts?.length ?? 0} akun
            {activePeriod && ` · Periode aktif: ${dayjs(activePeriod.start_date).format("MMM YYYY")}`}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Popover
            trigger="click"
            placement="bottomRight"
            content={
              <div className="w-56 p-1">
                <div className="mb-1 text-[11px] text-bo-muted">Tipe akun</div>
                <Select
                  className="w-full"
                  value={categoryCode}
                  onChange={setCategoryCode}
                  options={[
                    { value: "", label: "Semua" },
                    ...categories.map((c) => ({ value: c.code, label: c.name })),
                  ]}
                />
              </div>
            }
          >
            <PillButton icon={<Funnel className="size-[13px]" />}>
              Filter{categoryCode ? " •" : ""}
            </PillButton>
          </Popover>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/accounting/coa/new")}
          >
            Tambah Akun
          </PillButton>
        </div>
      </div>

      {/* Filter chips */}
      <div className="mb-3 mt-4 flex items-center gap-2">
        <div className="relative w-[300px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari kode / nama akun…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Tipe:</span>
          <Select
            variant="borderless"
            className="min-w-[100px]"
            value={categoryCode}
            onChange={setCategoryCode}
            options={[
              { value: "", label: "Semua" },
              ...categories.map((c) => ({ value: c.code, label: c.name })),
            ]}
          />
          {categoryCode && (
            <button onClick={() => setCategoryCode("")} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Saldo:</span>
          <Select
            variant="borderless"
            className="min-w-[96px]"
            value={saldo}
            onChange={setSaldo}
            options={SALDO_OPTIONS}
          />
          {saldo && (
            <button onClick={() => setSaldo("")} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
      </div>

      {/* Warning */}
      <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#f5ddb0] bg-[#fdf6e7] px-3.5 py-2.5 text-xs text-[#8a6d1d]">
        <TriangleAlert className="size-3.5 shrink-0" />
        Akun yang dipakai transaksi tidak dapat dihapus — nonaktifkan saja
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <div className={cn(COLS, "border-b border-bo-border py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink")}>
          <span>No</span>
          <span>Kode</span>
          <span>Nama Akun</span>
          <span>Tipe</span>
          <span>Normal</span>
          <span className="text-left">Saldo</span>
          <span />
        </div>
        {isLoading ? (
          <div className="p-4">
            <Skeleton active paragraph={{ rows: 8 }} title={false} />
          </div>
        ) : grouped.length === 0 ? (
          <Empty className="py-16" description="Tidak ada akun yang cocok" />
        ) : (
          grouped.map(([code, g]) => (
            <div key={code}>
              <div className={cn(COLS, "border-b border-bo-border bg-bo-canvas py-2")}>
                <span />
                <span className="text-xs text-bo-receding">{g.rows[0]?.code.slice(0, 1) ?? ""}</span>
                <span className="text-xs font-medium text-bo-ink">{g.name}</span>
                <span />
                <span />
                <span />
                <span />
              </div>
              {g.rows.map((a) => (
                <div
                  key={a.id}
                  className={cn(COLS, "border-b border-bo-border py-2 text-xs last:border-0 hover:bg-bo-canvas/60")}
                >
                  <span className="text-bo-muted">{rows.indexOf(a) + 1}</span>
                  <span className="text-bo-receding">{a.code}</span>
                  <span className={cn("truncate", a.is_header ? "font-medium text-bo-ink" : "text-bo-body", !a.is_active && "line-through opacity-60")}>
                    {a.name}
                  </span>
                  <span className="text-bo-muted">{a.category.name}</span>
                  <span className="text-bo-muted">{a.normal_balance === "D" ? "Debit" : "Kredit"}</span>
                  <span className="text-left text-bo-body">{rp(balanceOf(a))}</span>
                  <span className="flex justify-end">
                    <button
                      onClick={() => setEditAccount(a)}
                      className="text-bo-receding transition-colors hover:text-bo-ink"
                      aria-label={`Edit ${a.name}`}
                    >
                      <Pencil className="size-3" />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ))
        )}
        <div className="border-t border-bo-border px-4 py-3 text-xs text-bo-muted">
          {rows.length} akun · Kelompok: {categories.map((c) => c.name).join(" / ")}
        </div>
        <div className="border-t border-bo-border px-4 py-2.5 text-[11px] text-bo-receding">
          Saldo per {dayjs().format("DD/MM/YYYY")} — read-only dari GL
        </div>
      </div>

      {editAccount && (
        <EditAccountModal key={editAccount.id} account={editAccount} onClose={() => setEditAccount(null)} />
      )}
    </div>
  );
}

function EditAccountModal({ account, onClose }: { account: CoaAccount; onClose: () => void }) {
  const update = useUpdateCoaAccount();
  const [name, setName] = useState(account.name);
  const [description, setDescription] = useState(account.description ?? "");
  const [active, setActive] = useState(account.is_active);

  const submit = async () => {
    try {
      await update.mutateAsync({ id: account.id, name, description, is_active: active });
      message.success("Akun diperbarui");
      onClose();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal memperbarui akun");
    }
  };

  return (
    <Modal
      open
      onCancel={onClose}
      onOk={submit}
      okText="Simpan"
      cancelText="Batal"
      confirmLoading={update.isPending}
      title={`Edit Akun ${account.code}`}
      width={420}
    >
      <div className="flex flex-col gap-3 pt-2">
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Nama Akun</div>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Deskripsi</div>
          <Input.TextArea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-bo-muted">Akun aktif</span>
          <Switch size="small" checked={active} onChange={setActive} disabled={account?.is_system} />
        </div>
        {account?.is_system && (
          <div className="text-[11px] text-bo-receding">Akun sistem tidak bisa dinonaktifkan.</div>
        )}
      </div>
    </Modal>
  );
}
