"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { ArrowLeft, ArrowRight, Download, Plus, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCashAccounts, useCashTransactions } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { CashTransaction } from "@/lib/api";

const LIMIT = 20;

const TIPE_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "in", label: "Masuk" },
  { value: "out", label: "Keluar" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "unrecon", label: "Belum direkonsiliasi" },
  { value: "matched", label: "Tercocok" },
  { value: "recon", label: "Direkonsiliasi" },
];

function accLabel(r: CashTransaction): string {
  const ca = r.cash_account;
  if (!ca) return "—";
  return ca.bank_name ? ca.bank_name : ca.account.name;
}

export default function CashTransactionsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [accountId, setAccountId] = useState("");
  const [direction, setDirection] = useState("");
  const [recon, setRecon] = useState("");
  const [month, setMonth] = useState<dayjs.Dayjs | null>(null);
  const [page, setPage] = useState(1);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      cash_account_id: accountId || undefined,
      direction: direction || undefined,
      recon: recon || undefined,
      from: month ? month.startOf("month").format("YYYY-MM-DD") : undefined,
      to: month ? month.endOf("month").format("YYYY-MM-DD") : undefined,
      page,
      limit: LIMIT,
    }),
    [search, accountId, direction, recon, month, page],
  );

  const { data, isLoading } = useCashTransactions(filters);
  const { data: accounts } = useCashAccounts();

  const rows = data?.data ?? [];
  const meta = data?.meta;
  const resetPage = () => setPage(1);

  const totalBalance = (accounts ?? []).reduce((s, a) => s + Number(a.balance ?? 0), 0);

  const exportCsv = async () => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== "" && k !== "page" && k !== "limit") {
        params.set(k, String(v));
      }
    }
    params.set("limit", "500");
    const res = await fetch(`/api/backend/v1/cash-bank/transactions?${params}`);
    const json = (await res.json()) as { data: CashTransaction[] };
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["Tanggal", "No. Transaksi", "Akun", "Keterangan", "Tipe", "Jumlah", "Referensi"].join(","),
      ...json.data.map((r) =>
        [
          dateFmt(r.txn_date),
          esc(r.doc_no),
          esc(accLabel(r)),
          esc(r.description ?? ""),
          r.direction === "in" ? "Masuk" : "Keluar",
          String(r.amount),
          esc(r.reference ?? ""),
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `transaksi-kas-bank-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Cash &amp; Bank <span className="mx-1 text-bo-receding">/</span> Transaksi
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">
            Transaksi Kas &amp; Bank
          </h1>
          <div className="mt-0.5 text-xs text-bo-muted">Semua akun kas &amp; bank</div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/cash-bank/transactions/new")}
          >
            Catat Transaksi
          </PillButton>
        </div>
      </div>

      {/* Balance chips per account */}
      <div className="mb-3 mt-4 flex items-stretch gap-3">
        {(accounts ?? []).map((a) => (
          <div
            key={a.id}
            className="rounded-[10px] border border-bo-border bg-bo-surface px-3.5 py-2.5"
          >
            <div className="text-[11px] text-bo-muted">
              {a.bank_name ?? a.account.name}
            </div>
            <div className="mt-0.5 text-[15px] font-medium text-bo-body">
              {rp(a.balance ?? 0)}
            </div>
          </div>
        ))}
        <div className="rounded-[10px] border border-bo-border bg-bo-canvas px-3.5 py-2.5">
          <div className="text-[11px] text-bo-muted">Total Kas &amp; Bank</div>
          <div className="mt-0.5 text-[15px] font-semibold text-bo-ink">{rp(totalBalance)}</div>
        </div>
      </div>

      {/* Filter chips */}
      <div className="mb-3 flex items-center gap-2">
        <div className="relative w-[300px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari no. transaksi / keterangan…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Akun:</span>
          <Select
            variant="borderless"
            className="min-w-[110px]"
            value={accountId}
            onChange={(v) => {
              setAccountId(v);
              resetPage();
            }}
            options={[
              { value: "", label: "Semua" },
              ...(accounts ?? []).map((a) => ({
                value: a.id,
                label: a.bank_name ?? a.account.name,
              })),
            ]}
          />
          {accountId && (
            <button onClick={() => { setAccountId(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Tipe:</span>
          <Select
            variant="borderless"
            className="min-w-[76px]"
            value={direction}
            onChange={(v) => {
              setDirection(v);
              resetPage();
            }}
            options={TIPE_OPTIONS}
          />
          {direction && (
            <button onClick={() => { setDirection(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Periode:</span>
          <DatePicker
            picker="month"
            variant="borderless"
            className="w-[104px] !px-0"
            placeholder="Semua"
            format="MMM YYYY"
            value={month}
            onChange={(v) => {
              setMonth(v);
              resetPage();
            }}
            allowClear={false}
          />
          {month && (
            <button onClick={() => { setMonth(null); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Status:</span>
          <Select
            variant="borderless"
            className="min-w-[130px]"
            value={recon}
            onChange={(v) => {
              setRecon(v);
              resetPage();
            }}
            options={STATUS_OPTIONS}
          />
          {recon && (
            <button onClick={() => { setRecon(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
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
              <Th className="w-[110px]">Tanggal</Th>
              <Th className="w-[130px]">No. Transaksi</Th>
              <Th className="w-[120px]">Akun</Th>
              <Th>Keterangan</Th>
              <Th className="w-[90px]">Tipe</Th>
              <Th className="w-[120px]">Jumlah</Th>
              <Th className="w-[100px]">Status</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={8} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16">
                  <Empty description="Belum ada transaksi yang cocok" />
                </td>
              </tr>
            ) : (
              rows.map((r, i) => {
                const isIn = r.direction === "in";
                return (
                  <tr key={r.id} className="border-b border-bo-border last:border-0 hover:bg-bo-canvas/60">
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                      {(page - 1) * LIMIT + i + 1}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(r.txn_date)}</td>
                    <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">{r.doc_no}</td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">{accLabel(r)}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-body">
                      {r.description ?? r.contact?.name ?? "—"}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-[11px] text-[13px]",
                        isIn ? "text-bo-success" : "text-bo-danger",
                      )}
                    >
                      {isIn ? "Masuk" : "Keluar"}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">{rp(r.amount)}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-body">Posted</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t border-bo-border py-3">
          <div className="px-4 text-xs text-bo-muted">
            {meta && meta.total > 0
              ? `Menampilkan ${rows.length} dari ${meta.total} transaksi · ✓ Semua transaksi terhubung ke jurnal · saldo real-time`
              : "✓ Semua transaksi terhubung ke jurnal · saldo real-time"}
          </div>
          {meta && meta.total > 0 && (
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
          )}
        </div>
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
    <th className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink", className)}>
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
