"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Select, Skeleton } from "antd";
import { ArrowLeft, ArrowRight, Download, Plus, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useContacts } from "@/lib/hooks";
import { rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Contact } from "@/lib/api";

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const LIMIT = 20;

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts[0] && /^[A-Z]{1,3}\.?$/i.test(parts[0])) return parts[0].replace(".", "").toUpperCase().slice(0, 3);
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function CustomersPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const filters = useMemo(
    () => ({
      type: "customer" as const,
      search: search || undefined,
      status: status || undefined,
      page,
      limit: LIMIT,
    }),
    [search, status, page],
  );

  const { data, isLoading } = useContacts(filters);
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const resetPage = () => setPage(1);

  const exportCsv = async () => {
    const params = new URLSearchParams();
    params.set("type", "customer");
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    params.set("limit", "500");
    const res = await fetch(`/api/backend/v1/contacts?${params}`);
    const json = (await res.json()) as { data: Contact[] };
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["Nama", "Tipe", "NPWP", "Email", "Total Transaksi", "Status"].join(","),
      ...json.data.map((r) =>
        [
          esc(r.name),
          "Pelanggan",
          esc(r.npwp ?? ""),
          esc(r.email ?? ""),
          String(r.total_transaksi ?? 0),
          r.is_active === false ? "Nonaktif" : "Aktif",
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pelanggan-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Sales <span className="mx-1 text-bo-receding">/</span> Pelanggan
      </div>

      <div className="mt-1 flex items-end justify-between">
        <h1 className="font-display text-xl font-semibold text-bo-ink">
          Pelanggan
        </h1>
        <div className="flex items-center gap-2">
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/sales/customers/new")}
          >
            Tambah Pelanggan
          </PillButton>
        </div>
      </div>

      {/* Filter chips */}
      <div className="mb-3 mt-4 flex items-center gap-2">
        <div className="relative w-[320px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari nama / NPWP / email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Tipe:</span>
          <span className="text-xs text-bo-muted">Pelanggan</span>
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Status:</span>
          <Select
            variant="borderless"
            className="min-w-[92px]"
            value={status}
            onChange={(v) => {
              setStatus(v);
              resetPage();
            }}
            options={STATUS_OPTIONS}
          />
          {status && (
            <button onClick={() => { setStatus(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border text-left">
              <Th className="w-[48px]">No</Th>
              <Th>Nama</Th>
              <Th className="w-[100px]">Tipe</Th>
              <Th className="w-[160px]">NPWP</Th>
              <Th className="w-[180px]">Email</Th>
              <Th className="w-[130px] text-left">Total Transaksi</Th>
              <Th className="w-[90px] text-left">Status</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={7} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16">
                  <Empty description="Belum ada pelanggan yang cocok" />
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr
                  key={r.id}
                  onClick={() => router.push(`/app/sales/customers/${r.id}`)}
                  className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas/60"
                >
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                    {(page - 1) * LIMIT + i + 1}
                  </td>
                  <td className="px-4 py-[11px]">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-bo-sand text-[11px] font-medium text-bo-muted">
                        {initials(r.name)}
                      </span>
                      <span className="text-[13px] font-medium text-bo-ink">{r.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">Pelanggan</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{r.npwp || "—"}</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{r.email || "—"}</td>
                  <td className="px-4 py-[11px] text-left text-[13px] font-medium text-bo-ink">
                    {rp(r.total_transaksi ?? 0)}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-[11px] text-left text-[13px]",
                      r.is_active === false ? "text-bo-receding" : "text-bo-ink",
                    )}
                  >
                    {r.is_active === false ? "Nonaktif" : "Aktif"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {meta && meta.total > 0 && (
          <div className="flex items-center justify-between border-t border-bo-border px-0 py-3">
            <div className="px-4 text-xs text-bo-muted">
              Menampilkan {rows.length} dari {meta.total} pelanggan · Pemasok dikelola di Purchases › Pemasok
            </div>
            <div className="flex items-center gap-1 px-4">
              <PageBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ArrowLeft className="size-3.5" />
              </PageBtn>
              {Array.from({ length: meta.total_pages }).map((_, i) => (
                <PageBtn key={i} active={page === i + 1} onClick={() => setPage(i + 1)}>
                  {i + 1}
                </PageBtn>
              ))}
              <PageBtn disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)}>
                <ArrowRight className="size-3.5" />
              </PageBtn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
      {children}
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

function PageBtn({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs",
        active ? "bg-bo-accent text-white" : "border border-bo-border bg-bo-surface text-bo-muted hover:bg-bo-canvas",
        disabled && "opacity-40",
      )}
    >
      {children}
    </button>
  );
}
