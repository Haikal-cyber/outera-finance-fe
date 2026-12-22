"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Empty, Popover, Select, Skeleton } from "antd";
import { ArrowLeft, ArrowRight, Download, Funnel, Plus, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useJournalEntries } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import type { JournalEntryListItem } from "@/lib/api";
import { Chip, JournalStatusPill, PageBtn, Th, sourceLabel } from "../_components/shared";

const LIMIT = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "posted", label: "Posted" },
  { value: "draft", label: "Draft" },
  { value: "reversed", label: "Reversed" },
];

const SOURCE_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "manual", label: "Manual" },
  { value: "sales_invoice", label: "Invoice" },
  { value: "customer_payment", label: "Pembayaran Pelanggan" },
  { value: "purchase_invoice", label: "Tagihan" },
  { value: "supplier_payment", label: "Pembayaran Supplier" },
  { value: "expense", label: "Pengeluaran" },
  { value: "cash_transaction", label: "Mutasi Kas" },
  { value: "bank_transfer", label: "Transfer" },
  { value: "journal_reversal", label: "Reversal" },
];

export default function JournalsPage() {
  const router = useRouter();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [search, setSearch] = useState("");
  const [reference, setReference] = useState("");
  const [status, setStatus] = useState("");
  const [sourceType, setSourceType] = useState("");
  const [month, setMonth] = useState<dayjs.Dayjs | null>(null);
  const [range, setRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      reference: reference || undefined,
      status: status || undefined,
      source_type: sourceType || undefined,
      from: month ? month.startOf("month").format("YYYY-MM-DD") : range?.[0]?.format("YYYY-MM-DD"),
      to: month ? month.endOf("month").format("YYYY-MM-DD") : range?.[1]?.format("YYYY-MM-DD"),
      page,
      limit: LIMIT,
    }),
    [search, reference, status, sourceType, month, range, page],
  );

  const { data, isLoading } = useJournalEntries(filters);
  const rows = data?.data ?? [];
  const meta = data?.meta;
  const resetPage = () => setPage(1);

  const exportCsv = async () => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== "" && k !== "page" && k !== "limit") params.set(k, String(v));
    }
    params.set("limit", "500");
    const res = await fetch(`/api/backend/v1/journal-entries?${params}`);
    const json = (await res.json()) as { data: JournalEntryListItem[] };
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["No Jurnal", "Tanggal", "Keterangan", "Referensi", "Sumber", "Debit", "Kredit", "Status"].join(","),
      ...json.data.map((r) =>
        [
          esc(r.doc_no), dateFmt(r.posting_date), esc(r.description ?? ""), esc(r.reference ?? ""),
          sourceLabel(r.source_type), String(r.total_debit), String(r.total_credit), r.status,
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `jurnal-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Accounting <span className="mx-1 text-bo-receding">/</span> Jurnal
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Jurnal</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · {dayjs().format("MMMM YYYY")}
          </div>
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
                  <div className="mb-1 text-[11px] text-bo-muted">Referensi</div>
                  <input
                    className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                    placeholder="cth. JV-2025-001 / no. memo"
                    value={reference}
                    onChange={(e) => {
                      setReference(e.target.value);
                      resetPage();
                    }}
                  />
                </div>
                <div>
                  <div className="mb-1 text-[11px] text-bo-muted">Rentang tanggal</div>
                  <DatePicker.RangePicker
                    className="w-full"
                    value={range as never}
                    onChange={(v) => {
                      setRange(v);
                      setMonth(null);
                      resetPage();
                    }}
                  />
                </div>
              </div>
            }
          >
            <PillButton icon={<Funnel className="size-[13px]" />}>
              Filter{range?.[0] || reference ? " •" : ""}
            </PillButton>
          </Popover>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/accounting/journals/new")}
          >
            Buat Jurnal
          </PillButton>
        </div>
      </div>

      {/* Filter chips */}
      <div className="mb-3 mt-4 flex items-center gap-2">
        <div className="relative w-[300px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari no. jurnal / keterangan / referensi…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Status:</span>
          <Select
            variant="borderless"
            className="min-w-[86px]"
            value={status}
            onChange={(v) => { setStatus(v); resetPage(); }}
            options={STATUS_OPTIONS}
          />
          {status && (
            <button onClick={() => { setStatus(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Periode:</span>
          <DatePicker
            picker="month"
            variant="borderless"
            className="w-[110px] !px-0"
            placeholder="Semua"
            format="MMMM YYYY"
            value={month}
            onChange={(v) => { setMonth(v); resetPage(); }}
            allowClear={false}
          />
          {month && (
            <button onClick={() => { setMonth(null); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Sumber:</span>
          <Select
            variant="borderless"
            className="min-w-[110px]"
            value={sourceType}
            onChange={(v) => { setSourceType(v); resetPage(); }}
            options={SOURCE_OPTIONS}
          />
          {sourceType && (
            <button onClick={() => { setSourceType(""); resetPage(); }} className="text-bo-receding hover:text-bo-ink">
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
              <Th className="w-[150px]">No Jurnal</Th>
              <Th className="w-[110px]">Tanggal</Th>
              <Th>Keterangan</Th>
              <Th className="w-[120px]">Referensi</Th>
              <Th className="w-[110px]">Sumber</Th>
              <Th className="w-[120px]">Debit</Th>
              <Th className="w-[120px]">Kredit</Th>
              <Th className="w-[100px]">Status</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={9} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16">
                  <Empty description="Belum ada jurnal yang cocok" />
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr
                  key={r.id}
                  onClick={() => router.push(`/app/accounting/journals/${r.id}`)}
                  className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas/60"
                >
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                    {(page - 1) * LIMIT + i + 1}
                  </td>
                  <td className="whitespace-nowrap px-4 py-[11px] text-[13px] font-medium text-bo-body">{r.doc_no}</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(r.posting_date)}</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-body">
                    {r.description ?? "—"}
                  </td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{r.reference ?? "—"}</td>
                  <td className="px-4 py-[11px] text-xs text-bo-muted">{sourceLabel(r.source_type)}</td>
                  <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">{rp(r.total_debit)}</td>
                  <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">{rp(r.total_credit)}</td>
                  <td className="px-4 py-[11px]">
                    <JournalStatusPill status={r.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-end border-t border-bo-border py-3">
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
