"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Empty, Popover, Select, Skeleton } from "antd";
import { ArrowLeft, ArrowRight, Download, Funnel, Plus, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useSupplierPayments, useSuppliers } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { SupplierPaymentListItem } from "@/lib/api";
import { methodLabel } from "@/app/app/sales/payments/_components/shared";

const METHOD_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "giro", label: "Cek/Giro" },
  { value: "other", label: "QRIS" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "confirmed", label: "Posted" },
  { value: "cancelled", label: "Void" },
];

const LIMIT = 20;

/** Status teks berwarna ala desain: Sebagian amber, lainnya hijau/netral. */
function payStatusText(r: SupplierPaymentListItem) {
  if (r.status === "cancelled") return { label: "Void", cls: "text-bo-danger" };
  if (Number(r.unallocated) > 0) return { label: "Sebagian", cls: "text-bo-warning" };
  return { label: "Posted", cls: "text-[#2f9e44]" };
}

export default function SupplierPaymentsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState<dayjs.Dayjs | null>(null);
  const [supplierId, setSupplierId] = useState<string | undefined>();
  const [range, setRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      method: method || undefined,
      status: status || undefined,
      supplier_id: supplierId,
      from: month ? month.startOf("month").format("YYYY-MM-DD") : range?.[0]?.format("YYYY-MM-DD"),
      to: month ? month.endOf("month").format("YYYY-MM-DD") : range?.[1]?.format("YYYY-MM-DD"),
      page,
      limit: LIMIT,
    }),
    [search, method, status, supplierId, month, range, page],
  );

  const { data, isLoading } = useSupplierPayments(filters);
  // Kartu "Dibayar bulan ini" — total bulan berjalan terlepas dari filter aktif.
  const { data: thisMonth } = useSupplierPayments({
    from: dayjs().startOf("month").format("YYYY-MM-DD"),
    to: dayjs().endOf("month").format("YYYY-MM-DD"),
    limit: 1,
  });
  const { data: suppliers } = useSuppliers();
  const { data: companies } = useCompanies();

  const rows = data?.data ?? [];
  const meta = data?.meta;
  const summary = data?.summary;
  const oldestDays = summary?.oldest_payable_due
    ? Math.max(0, dayjs().diff(dayjs(summary.oldest_payable_due), "day"))
    : 0;
  const activeExtra = Boolean(supplierId || range?.[0]);
  const companyName = companies?.data.find((c) => c.id === companies?.current)?.name;
  const periodLabel = month
    ? `Periode ${month.startOf("month").format("DD/MM/YYYY")} – ${month.endOf("month").format("DD/MM/YYYY")}`
    : `Periode ${dayjs().startOf("month").format("DD/MM/YYYY")} – ${dayjs().endOf("month").format("DD/MM/YYYY")}`;

  const resetPage = () => setPage(1);

  const exportCsv = async () => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== "" && k !== "page" && k !== "limit") params.set(k, String(v));
    }
    params.set("limit", "500");
    const res = await fetch(`/api/backend/v1/supplier-payments?${params}`);
    const json = (await res.json()) as { data: SupplierPaymentListItem[] };
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["No. Pembayaran", "Pemasok", "Tanggal", "Metode", "Total", "Terkait Tagihan", "Status"].join(","),
      ...json.data.map((r) =>
        [
          esc(r.doc_no),
          esc(r.supplier.name),
          dateFmt(r.payment_date),
          esc(methodLabel(r.method, r.cash_account?.bank_name)),
          String(r.amount),
          esc(r.allocations.map((a) => a.invoice.doc_no).join("; ")),
          r.status === "confirmed" ? "Posted" : "Void",
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pembayaran-pemasok-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Purchases <span className="mx-1 text-bo-receding">/</span> Pembayaran Supplier
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">
            Pembayaran Supplier
          </h1>
          <p className="mt-1 text-[13px] text-bo-muted">
            {companyName ?? "…"} · {periodLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Popover
            open={filterOpen}
            onOpenChange={setFilterOpen}
            trigger="click"
            placement="bottomRight"
            content={
              <div className="flex w-64 flex-col gap-3 p-1">
                <div>
                  <div className="mb-1 text-[11px] text-bo-muted">Pemasok</div>
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    className="w-full"
                    placeholder="Semua pemasok"
                    value={supplierId}
                    onChange={(v) => {
                      setSupplierId(v);
                      resetPage();
                    }}
                    options={suppliers?.map((c) => ({ value: c.id, label: c.name })) ?? []}
                  />
                </div>
                <div>
                  <div className="mb-1 text-[11px] text-bo-muted">Rentang tanggal</div>
                  <DatePicker.RangePicker
                    className="w-full"
                    value={range as never}
                    onChange={(v) => {
                      setRange(v);
                      resetPage();
                    }}
                  />
                </div>
              </div>
            }
          >
            <PillButton icon={<Funnel className="size-[13px]" />}>
              Filter{activeExtra ? " •" : ""}
            </PillButton>
          </Popover>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/purchases/payments/new")}
          >
            Buat Pembayaran
          </PillButton>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-4 mb-3 grid grid-cols-4 gap-3">
        <StatCard label="Dibayar bulan ini" value={rp(thisMonth?.summary?.total_amount ?? 0)} color="text-bo-success" />
        <StatCard label="Menunggu approval" value={String(summary?.unallocated_count ?? 0)} color="text-bo-warning" />
        <StatCard label="Belum teralokasi" value={rp(summary?.total_unallocated ?? 0)} color="text-bo-info" />
        <StatCard label="Hutang tertua" value={summary ? `${oldestDays} hari` : "—"} color="text-bo-danger" />
      </div>

      {/* Filter chips */}
      <div className="mb-3 flex items-center gap-2">
        <div className="relative w-[320px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari no. pembayaran / pemasok…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
          />
        </div>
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
          <span className="text-xs text-bo-ink">Metode:</span>
          <Select
            variant="borderless"
            className="min-w-[104px]"
            value={method}
            onChange={(v) => {
              setMethod(v);
              resetPage();
            }}
            options={METHOD_OPTIONS}
          />
          {method && (
            <button onClick={() => { setMethod(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Status:</span>
          <Select
            variant="borderless"
            className="min-w-[86px]"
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
              <Th className="w-[130px]">No Pembayaran</Th>
              <Th>Pemasok</Th>
              <Th className="w-[100px]">Tanggal</Th>
              <Th className="w-[120px]">Metode</Th>
              <Th className="w-[120px] text-left">Total</Th>
              <Th className="w-[180px]">Terkait Tagihan</Th>
              <Th className="w-[90px] text-left">Status</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={8} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16">
                  <Empty description="Belum ada pembayaran yang cocok" />
                </td>
              </tr>
            ) : (
              rows.map((r, i) => {
                const st = payStatusText(r);
                return (
                  <tr
                    key={r.id}
                    onClick={() => router.push(`/app/purchases/payments/${r.id}`)}
                    className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas/60"
                  >
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                      {(page - 1) * LIMIT + i + 1}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] font-medium text-bo-ink">{r.doc_no}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-ink">{r.supplier.name}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(r.payment_date)}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                      {methodLabel(r.method, r.cash_account?.bank_name)}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] font-medium text-bo-ink">
                      {rp(r.amount)}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                      {r.allocations.map((a) => a.invoice.doc_no).join(", ") || "—"}
                    </td>
                    <td className={cn("px-4 py-[11px] text-left text-[13px]", st.cls)}>{st.label}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {meta && meta.total > 0 && (
          <div className="flex items-center justify-between border-t border-bo-border px-0 py-3">
            <div className="px-4 text-xs text-bo-muted">
              Menampilkan {rows.length} dari {meta.total} pembayaran
              {summary && Number(summary.total_amount) > 0 && ` · Total dibayar ${rp(summary.total_amount)}`}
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

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-[10px] border border-bo-border bg-bo-surface px-4 py-3">
      <div className="text-[11px] text-bo-muted">{label}</div>
      <div className={cn("mt-1 text-[15px] font-medium", color)}>{value}</div>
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
