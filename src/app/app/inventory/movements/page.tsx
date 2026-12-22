"use client";

import { useMemo, useState } from "react";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { Search, X } from "lucide-react";
import dayjs, { type Dayjs } from "dayjs";
import { useCompanies, useProducts, useStockMovements } from "@/lib/hooks";
import { dateFmt, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Chip, PageBtn, Th } from "../../accounting/_components/shared";

const TYPE_META: Record<string, { label: string; cls: string }> = {
  sale: { label: "Penjualan", cls: "text-bo-warning" },
  purchase: { label: "Pembelian", cls: "text-bo-success" },
  opname: { label: "Opname", cls: "text-bo-info" },
};

const JENIS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "sale", label: "Penjualan" },
  { value: "purchase", label: "Pembelian" },
  { value: "opname", label: "Opname" },
];

const LIMIT = 20;

export default function StockMovementsPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const { data: products } = useProducts();

  const [page, setPage] = useState(1);
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("");
  const [period, setPeriod] = useState<Dayjs | null>(dayjs());
  const [search, setSearch] = useState("");

  const params = useMemo(
    () => ({
      page, limit: LIMIT,
      product_id: productId || undefined,
      type: type || undefined,
      search: search || undefined,
      from: period?.startOf("month").format("YYYY-MM-DD"),
      to: period?.endOf("month").format("YYYY-MM-DD"),
    }),
    [page, productId, type, search, period],
  );
  const { data, isLoading, isFetching } = useStockMovements(params);
  const meta = data?.meta;
  const rows = data?.data ?? [];

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Inventory <span className="mx-1 text-bo-receding">/</span> Mutasi Stok
      </div>

      <div className="mt-1">
        <h1 className="font-display text-xl font-semibold text-bo-ink">Mutasi Stok</h1>
        <div className="mt-0.5 text-xs text-bo-muted">
          {companyName ?? ""} · Pergerakan persediaan per produk
        </div>
      </div>

      {/* Filter chips */}
      <div className="mb-3.5 mt-4 flex items-center gap-2">
        <div className="relative w-[220px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari no. mutasi / referensi…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Produk:</span>
          <Select
            variant="borderless" className="min-w-[150px]" showSearch optionFilterProp="label"
            value={productId}
            onChange={(v) => { setProductId(v); setPage(1); }}
            options={[
              { value: "", label: "Semua Produk" },
              ...(products ?? []).filter((p) => p.type === "stock").map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          {productId && (
            <button onClick={() => setProductId("")} className="text-bo-receding hover:text-bo-ink"><X className="size-3" /></button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Jenis:</span>
          <Select
            variant="borderless" className="min-w-[100px]" value={type}
            onChange={(v) => { setType(v); setPage(1); }} options={JENIS_OPTIONS}
          />
          {type && (
            <button onClick={() => setType("")} className="text-bo-receding hover:text-bo-ink"><X className="size-3" /></button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Periode:</span>
          <DatePicker
            picker="month" variant="borderless" className="w-[130px] px-0"
            value={period} onChange={setPeriod} format="MMMM YYYY" allowClear={false}
          />
        </Chip>
      </div>

      {/* Table */}
      <div className={cn("overflow-hidden rounded-xl border border-bo-border bg-bo-surface", isFetching && "opacity-70")}>
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border text-left">
              <Th className="w-[48px]">No</Th>
              <Th className="w-[110px]">Tanggal</Th>
              <Th className="w-[140px]">No. Mutasi</Th>
              <Th>Produk</Th>
              <Th className="w-[110px]">Jenis</Th>
              <Th className="w-[90px]">Qty</Th>
              <Th className="w-[90px]">Saldo</Th>
              <Th className="w-[150px]">Referensi</Th>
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
                  <Empty description="Belum ada mutasi stok" />
                </td>
              </tr>
            ) : (
              rows.map((m, i) => {
                const t = TYPE_META[m.type] ?? { label: m.type, cls: "text-bo-muted" };
                const qty = toNum(m.qty);
                return (
                  <tr key={m.id} className="border-b border-bo-border last:border-0 hover:bg-bo-canvas/60">
                    <td className="px-4 py-[11px] text-xs text-bo-muted">
                      {(page - 1) * LIMIT + i + 1}
                    </td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">{dateFmt(m.txn_date)}</td>
                    <td className="px-4 py-[11px] text-xs font-medium text-bo-body">{m.doc_no}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-body">{m.product.name}</td>
                    <td className="px-4 py-[11px]">
                      <span className={cn("rounded-full bg-bo-canvas px-2.5 py-[3px] text-[11px]", t.cls)}>
                        {t.label}
                      </span>
                    </td>
                    <td className={cn("px-4 py-[11px] text-[13px]", qty < 0 ? "text-bo-danger" : "text-bo-body")}>
                      {qty > 0 ? `+${Number(qty).toLocaleString("id-ID")}` : Number(qty).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">
                      {Number(toNum(m.balance_after)).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">{m.source_doc_no ?? "—"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            ✓ Setiap mutasi membuat jurnal otomatis · saldo = stok fisik saat ini
          </div>
          {meta && meta.total > LIMIT && (
            <div className="flex items-center gap-1.5">
              <PageBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</PageBtn>
              {Array.from({ length: Math.ceil(meta.total / LIMIT) }).slice(0, 5).map((_, i) => (
                <PageBtn key={i} active={page === i + 1} onClick={() => setPage(i + 1)}>{i + 1}</PageBtn>
              ))}
              <PageBtn disabled={page >= Math.ceil(meta.total / LIMIT)} onClick={() => setPage(page + 1)}>›</PageBtn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
