"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { Calendar, Download, Plus, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton, StatusBadge } from "@/components/app-ui";
import { useSalesQuotes } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageBtn, Th } from "../../accounting/_components/shared";
import type { QuoteListItem } from "@/lib/api";

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Terkirim" },
  { value: "accepted", label: "Diterima" },
  { value: "rejected", label: "Ditolak" },
  { value: "converted", label: "Dikonversi" },
  { value: "expired", label: "Kedaluwarsa" },
];

const LIMIT = 20;

export default function QuotesPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState<dayjs.Dayjs | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [page, setPage] = useState(1);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      status: status || undefined,
      open: openOnly || undefined,
      from: month?.startOf("month").format("YYYY-MM-DD"),
      to: month?.endOf("month").format("YYYY-MM-DD"),
      page,
      limit: LIMIT,
    }),
    [search, status, openOnly, month, page],
  );
  const { data, isLoading } = useSalesQuotes(filters);
  const resetPage = () => setPage(1);

  const exportCsv = () => {
    if (!data?.data?.length) return;
    const rows = [
      ["No. Penawaran", "Tanggal", "Pelanggan", "Versi", "Total", "Berlaku Hingga", "Status"],
      ...data.data.map((r) => [
        r.doc_no,
        dateFmt(r.quote_date),
        r.customer.name,
        `Rev ${r.revision}`,
        String(r.total),
        dateFmt(r.valid_until),
        r.display_status,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "penawaran.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Sales <span className="text-bo-receding">/</span> Penawaran
      </div>
      <div className="mt-1 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-bo-ink">Penawaran</h1>
          <p className="mt-0.5 text-[13px] text-bo-muted">
            Penawaran harga ke pelanggan — konversi ke Sales Order saat disetujui
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Download className="size-3.5" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Plus className="size-3.5" />}
            onClick={() => router.push("/app/sales/quotes/new")}
          >
            Buat Penawaran
          </PillButton>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-bo-receding" />
          <input
            className="h-9 w-full rounded-full border border-bo-border bg-bo-surface pl-9 pr-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari no. penawaran / pelanggan…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); resetPage(); }}
          />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-bo-border bg-bo-surface px-3.5 h-9">
          <span className="text-[13px] text-bo-muted">Status:</span>
          <Select
            variant="borderless"
            className="min-w-24"
            value={status}
            onChange={(v) => { setStatus(v); resetPage(); }}
            options={STATUS_OPTIONS}
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3.5 h-9">
          <Calendar className="size-3.5 text-bo-muted" />
          <DatePicker
            picker="month"
            variant="borderless"
            className="w-28"
            placeholder="Semua periode"
            value={month}
            onChange={(v) => { setMonth(v); resetPage(); }}
            allowClear
          />
        </div>
        <button
          onClick={() => { setOpenOnly((v) => !v); resetPage(); }}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
            openOnly
              ? "border-bo-accent bg-bo-cream text-bo-accent"
              : "border-bo-border bg-bo-surface text-bo-muted hover:bg-bo-canvas",
          )}
        >
          Berlaku
          {openOnly && <X className="size-3" />}
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="bo-thead border-b border-bo-border">
              <Th className="w-[48px]">No</Th>
              <Th className="w-[150px]">No. Penawaran</Th>
              <Th className="w-[100px]">Tanggal</Th>
              <Th>Pelanggan</Th>
              <Th className="w-[70px] text-center">Versi</Th>
              <Th className="w-[130px] text-left">Total</Th>
              <Th className="w-[120px]">Berlaku Hingga</Th>
              <Th className="w-[120px] text-left">Status</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border">
                  <td colSpan={8} className="px-4 py-2.5">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))}
            {data?.data.map((r: QuoteListItem, i: number) => (
              <tr
                key={r.id}
                onClick={() => router.push(`/app/sales/quotes/${r.id}`)}
                className="cursor-pointer border-b border-bo-border transition-colors hover:bg-bo-canvas"
              >
                <td className="px-4 py-2.5 text-[13px] text-bo-muted">
                  {(page - 1) * LIMIT + i + 1}
                </td>
                <td className="px-4 py-2.5 text-[13px] font-medium text-bo-accent">{r.doc_no}</td>
                <td className="px-4 py-2.5 text-[13px] text-bo-muted">{dateFmt(r.quote_date)}</td>
                <td className="px-4 py-2.5 text-[13px] text-bo-ink">{r.customer.name}</td>
                <td className="px-4 py-2.5 text-center text-[13px] text-bo-muted">Rev {r.revision}</td>
                <td className="px-4 py-2.5 text-left text-[13px] font-medium text-bo-ink">{rp(r.total)}</td>
                <td className="px-4 py-2.5 text-[13px] text-bo-muted">{dateFmt(r.valid_until)}</td>
                <td className="px-4 py-2.5 text-left">
                  <StatusBadge status={r.display_status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!isLoading && !data?.data.length && (
          <div className="py-12">
            <Empty description="Belum ada penawaran" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-bo-muted">
        <span>
          Menampilkan {data?.data.length ?? 0} dari {data?.meta.total ?? 0} penawaran
          {data ? <> · Nilai pipeline <b className="text-bo-ink">{rp(data.pipeline_total)}</b></> : null}
        </span>
        <div className="flex items-center gap-1">
          <PageBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>←</PageBtn>
          <span className="px-2">
            {page} / {data?.meta.total_pages ?? 1}
          </span>
          <PageBtn
            disabled={page >= (data?.meta.total_pages ?? 1)}
            onClick={() => setPage(page + 1)}
          >
            →
          </PageBtn>
        </div>
      </div>
    </div>
  );
}
