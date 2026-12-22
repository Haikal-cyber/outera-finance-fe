"use client";

import { useMemo, useState } from "react";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { ChevronDown, ChevronLeft, ChevronRight, Download, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useTaxTransactions } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { rpAmt } from "../reports/_components/shared";
import { PageBtn } from "../accounting/_components/shared";

const TYPES = [
  { value: "", label: "Semua" },
  { value: "PPN_OUT", label: "PPN Keluaran" },
  { value: "PPN_IN", label: "PPN Masukan" },
  { value: "PPH_WHT", label: "PPh Terpotong" },
  { value: "E_METERAI", label: "e-Meterai" },
];
const TYPE_LABEL: Record<string, string> = {
  PPN_OUT: "PPN Keluaran",
  PPN_IN: "PPN Masukan",
  PPH_WHT: "PPh Terpotong",
  E_METERAI: "e-Meterai",
  LAINNYA: "Lainnya",
};
const TYPE_TONE: Record<string, string> = {
  PPN_OUT: "bg-bo-info/10 text-bo-info",
  PPN_IN: "bg-bo-purple/10 text-bo-purple",
  PPH_WHT: "bg-bo-warning/10 text-bo-warning",
};
const STATUS_LABEL: Record<string, string> = {
  posted: "Posted",
  draft: "Draft",
  void: "Void",
};

function StatCard({ title, value, sub, tone }: { title: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="flex-1 rounded-xl border border-bo-border bg-bo-surface px-4 py-3.5">
      <div className="text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">{title}</div>
      <div className={cn("mt-1 font-display text-xl font-semibold text-bo-ink", tone)}>{value}</div>
      <div className="mt-0.5 text-[11px] text-bo-muted">{sub}</div>
    </div>
  );
}

export default function TaxTransactionsPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [month, setMonth] = useState<dayjs.Dayjs | null>(dayjs());
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const from = month?.startOf("month").format("YYYY-MM-DD");
  const to = month?.endOf("month").format("YYYY-MM-DD");
  const tx = useTaxTransactions({ type: type || undefined, from, to, page });
  const meta = tx.data?.meta;
  const s = tx.data?.summary;

  const rows = useMemo(() => {
    let r = tx.data?.data ?? [];
    if (status) r = r.filter((x) => x.doc_status === status);
    if (search) {
      const q = search.toLowerCase();
      r = r.filter(
        (x) =>
          x.doc_no.toLowerCase().includes(q) ||
          (x.contact ?? "").toLowerCase().includes(q) ||
          x.tax_code.code.toLowerCase().includes(q),
      );
    }
    return r;
  }, [tx.data, status, search]);

  const exportCsv = () => {
    const lines = [["Tanggal", "No. Dokumen", "Jenis Pajak", "Kontak", "DPP", "Pajak", "Status"].join(",")];
    for (const r of rows)
      lines.push(
        [
          r.doc_date,
          r.doc_no,
          TYPE_LABEL[r.tax_code.type] ?? r.tax_code.type,
          (r.contact ?? "-").replaceAll(",", " "),
          toNum(r.taxable_base),
          toNum(r.tax_amount),
          STATUS_LABEL[r.doc_status ?? ""] ?? r.doc_status ?? "-",
        ].join(","),
      );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `transaksi-pajak-${month?.format("YYYYMM") ?? "all"}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Reports <span className="mx-1 text-bo-receding">/</span> Pajak <span className="mx-1 text-bo-receding">/</span> Transaksi
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Transaksi Pajak</h1>
          <div className="mt-0.5 text-xs text-bo-muted">{companyName ?? ""} · Periode {month?.format("MMMM YYYY") ?? "semua"}</div>
        </div>
        <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
          Ekspor
        </PillButton>
      </div>

      <div className="mt-4 flex gap-3">
        <StatCard title="PPN Keluaran" value={rpAmt(s?.ppn_keluaran)} sub="Faktur pajak keluaran · PKP" />
        <StatCard title="PPN Masukan" value={rpAmt(s?.ppn_masukan)} sub="Pajak masukan · kreditable" />
        <StatCard title="PPh Terpotong" value={rpAmt(s?.pph_terpotong)} sub="Dipungut / dipotong pihak lain" tone="text-bo-warning" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
          <Search className="size-3.5 text-bo-receding" />
          <input
            className="w-40 bg-transparent text-xs outline-none placeholder:text-bo-receding"
            placeholder="Cari no. dokumen / kontak…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X className="size-3 text-bo-muted" />
            </button>
          )}
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Jenis:
          <Select
            variant="borderless"
            size="small"
            className="min-w-32"
            value={type}
            onChange={(v) => {
              setType(v);
              setPage(1);
            }}
            options={TYPES}
            suffixIcon={<ChevronDown className="size-3.5" />}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Periode:
          <DatePicker
            variant="borderless"
            size="small"
            className="w-24"
            picker="month"
            value={month}
            onChange={(v) => {
              setMonth(v);
              setPage(1);
            }}
            format="MMM YYYY"
            allowClear
            placeholder="Semua"
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Status:
          <Select
            variant="borderless"
            size="small"
            className="min-w-20"
            value={status}
            onChange={setStatus}
            options={[
              { value: "", label: "Semua" },
              { value: "posted", label: "Posted" },
              { value: "draft", label: "Draft" },
              { value: "void", label: "Void" },
            ]}
            suffixIcon={<ChevronDown className="size-3.5" />}
          />
        </div>
      </div>

      <section className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-bo-border text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">
              <th className="w-[48px] px-4 py-2.5">No</th>
              <th className="w-[90px] px-4 py-2.5">Tanggal</th>
              <th className="px-3 py-2.5">No. Dokumen</th>
              <th className="px-3 py-2.5">Jenis Pajak</th>
              <th className="px-3 py-2.5">Kontak</th>
              <th className="w-[140px] px-3 py-2.5 text-left">DPP</th>
              <th className="w-[120px] px-3 py-2.5 text-left">Pajak</th>
              <th className="w-[80px] px-4 py-2.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {tx.isLoading && (
              <tr>
                <td colSpan={8} className="px-4 py-4">
                  <Skeleton active paragraph={{ rows: 6 }} title={false} />
                </td>
              </tr>
            )}
            {!tx.isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={8}>
                  <Empty description="Belum ada transaksi pajak pada periode ini" />
                </td>
              </tr>
            )}
            {rows.map((r, i) => (
              <tr key={r.id} className="border-b border-bo-border last:border-0 hover:bg-bo-canvas">
                <td className="px-4 py-2.5 text-xs text-bo-muted">{(page - 1) * 20 + i + 1}</td>
                <td className="px-4 py-2.5 text-xs text-bo-muted">{dayjs(r.doc_date).format("DD/MM/YYYY")}</td>
                <td className="px-3 py-2.5 text-xs font-medium text-bo-ink">{r.doc_no}</td>
                <td className="px-3 py-2.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", TYPE_TONE[r.tax_code.type] ?? "bg-bo-canvas text-bo-muted")}>
                    {TYPE_LABEL[r.tax_code.type] ?? r.tax_code.type}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-xs text-bo-muted">{r.contact ?? "-"}</td>
                <td className="px-3 py-2.5 text-left text-xs text-bo-ink">{rpAmt(r.taxable_base)}</td>
                <td className="px-3 py-2.5 text-left text-xs font-medium text-bo-ink">{rpAmt(r.tax_amount)}</td>
                <td className="px-4 py-2.5 text-left">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      r.doc_status === "void"
                        ? "bg-bo-danger/10 text-bo-danger"
                        : r.doc_status === "draft"
                          ? "bg-bo-warning/10 text-bo-warning"
                          : "bg-bo-success/10 text-bo-success",
                    )}
                  >
                    {STATUS_LABEL[r.doc_status ?? ""] ?? r.doc_status ?? "-"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">✓ Semua transaksi pajak terhubung ke jurnal · PPN 11%</div>
          <div className="flex items-center gap-2 text-xs text-bo-muted">
            <span>
              Menampilkan {rows.length} dari {meta?.total ?? 0} transaksi
            </span>
            <PageBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="size-3.5" />
            </PageBtn>
            {Array.from({ length: Math.min(meta?.total_pages ?? 1, 5) }, (_, i) => i + 1).map((p) => (
              <PageBtn key={p} active={p === page} onClick={() => setPage(p)}>
                {p}
              </PageBtn>
            ))}
            <PageBtn disabled={page >= (meta?.total_pages ?? 1)} onClick={() => setPage(page + 1)}>
              <ChevronRight className="size-3.5" />
            </PageBtn>
          </div>
        </div>
      </section>
    </div>
  );
}
