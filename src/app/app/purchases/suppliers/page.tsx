"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Empty, Select, Skeleton } from "antd";
import { Download, Funnel, Plus, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useContacts } from "@/lib/hooks";
import { rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageBtn, Th } from "../../accounting/_components/shared";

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

export default function SuppliersPage() {
  const router = useRouter();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);

  const filters = useMemo(
    () => ({
      type: "supplier" as const,
      search: search || undefined,
      status: status || undefined,
      page,
      limit: LIMIT,
    }),
    [search, status, page],
  );
  const list = useContacts(filters);
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;
  const totalPages = meta?.total_pages ?? 1;

  const exportCsv = () => {
    const csv = [
      ["No", "Nama", "Telepon", "NPWP", "Email", "Saldo Hutang", "Status"].join(","),
      ...rows.map((c, i) =>
        [
          (page - 1) * LIMIT + i + 1,
          c.name.replaceAll(",", " "),
          c.phone ?? "",
          c.npwp ?? "",
          c.email ?? "",
          Number(c.ap_outstanding ?? 0),
          c.is_active === false ? "Nonaktif" : "Aktif",
        ].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `pemasok-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Purchases <span className="mx-1 text-bo-receding">/</span> Pemasok
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Pemasok</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Master pemasok &amp; kartu hutang
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Funnel className="size-[13px]" />}>
            Filter{status || search ? " •" : ""}
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/purchases/suppliers/new")}
          >
            Tambah Pemasok
          </PillButton>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
          <Search className="size-3.5 text-bo-receding" />
          <input
            className="w-44 bg-transparent text-xs outline-none placeholder:text-bo-receding"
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
          Tipe: <span className="font-medium text-bo-ink">Pemasok</span>
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Status:
          <Select
            variant="borderless"
            size="small"
            className="min-w-24"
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
          />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border bg-bo-canvas">
              <Th className="w-12 text-left">No</Th>
              <Th className="text-left">Nama</Th>
              <Th className="text-left">Telepon</Th>
              <Th className="text-left">NPWP</Th>
              <Th className="text-left">Email</Th>
              <Th className="text-left">Saldo Hutang</Th>
              <Th className="text-left">Status</Th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8">
                  <Skeleton active paragraph={{ rows: 4 }} />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10">
                  <Empty description="Belum ada pemasok — tambahkan pemasok pertama" />
                </td>
              </tr>
            ) : (
              rows.map((c, i) => (
                <tr key={c.id} className="border-b border-bo-border last:border-0">
                  <td className="px-4 py-3 text-xs text-bo-muted">{(page - 1) * LIMIT + i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                          AVATAR_COLORS[i % AVATAR_COLORS.length],
                        )}
                      >
                        {initials(c.name)}
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-bo-ink">{c.name}</div>
                        {c.code && <div className="text-[11px] text-bo-receding">{c.code}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-bo-muted">{c.phone ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-bo-muted">{c.npwp ?? "—"}</td>
                  <td className="px-4 py-3 text-[13px] text-bo-muted">{c.email ?? "—"}</td>
                  <td className={cn("px-4 py-3 text-left text-[13px]", Number(c.ap_outstanding) > 0 ? "font-medium text-bo-ink" : "text-bo-muted")}>
                    {rp(c.ap_outstanding ?? 0)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px]",
                        c.is_active === false
                          ? "bg-[#fdecea] text-bo-danger"
                          : "bg-[#e6f4ea] text-bo-success",
                      )}
                    >
                      {c.is_active === false ? "Nonaktif" : "Aktif"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            Menampilkan {rows.length} dari {meta?.total ?? 0} pemasok · Kelola pelanggan di{" "}
            <Link href="/app/sales/customers" className="text-bo-info">
              Sales › Pelanggan
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <PageBtn disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ←
            </PageBtn>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
              <PageBtn key={p} active={p === page} onClick={() => setPage(p)}>
                {p}
              </PageBtn>
            ))}
            <PageBtn disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              →
            </PageBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
