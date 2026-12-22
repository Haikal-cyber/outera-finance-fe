"use client";

import { useMemo, useState } from "react";
import { Empty, InputNumber, Modal, Select, Skeleton, Switch, message } from "antd";
import { Plus, Search, X } from "lucide-react";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import {
  useCompanies, useCreateProduct, usePostingAccounts, useProductsPaged, useUpdateProduct,
} from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { ExpenseAccount, Product } from "@/lib/api";
import { Chip, PageBtn, Th } from "../accounting/_components/shared";

const TYPE_META: Record<string, { label: string; cls: string }> = {
  stock: { label: "Stok", cls: "bg-[#e3f0ff] text-bo-info" },
  service: { label: "Jasa", cls: "bg-[#e6f4ea] text-bo-success" },
  asset: { label: "Aset", cls: "bg-[#fdf6e7] text-bo-warning" },
  non_stock: { label: "Aset", cls: "bg-[#fdf6e7] text-bo-warning" },
};

const TYPE_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "stock", label: "Stok" },
  { value: "service", label: "Jasa" },
  { value: "asset", label: "Aset" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "true", label: "Aktif" },
  { value: "false", label: "Nonaktif" },
];

const LIMIT = 20;

export default function ProductsPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const params = useMemo(
    () => ({ page, limit: LIMIT, search: search || undefined, type: type || undefined, is_active: status || undefined }),
    [page, search, type, status],
  );
  const { data, isLoading, isFetching } = useProductsPaged(params);
  const [editing, setEditing] = useState<Product | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const meta = data?.meta;
  const rows = data?.data ?? [];
  const stockWithAccount = rows.filter((r) => r.type === "stock" && r.inventory_account).length;

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Produk
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Produk</h1>
          <div className="mt-0.5 text-xs text-bo-muted">{companyName ?? ""} · Katalog barang &amp; jasa</div>
        </div>
        <PillButton variant="accent" icon={<Plus className="size-[13px]" />} onClick={() => setCreateOpen(true)}>
          Produk Baru
        </PillButton>
      </div>

      {/* Filter chips */}
      <div className="mb-3.5 mt-4 flex items-center gap-2">
        <div className="relative w-[320px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari nama / SKU…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Tipe:</span>
          <Select
            variant="borderless" className="min-w-[90px]" value={type}
            onChange={(v) => { setType(v); setPage(1); }} options={TYPE_OPTIONS}
          />
          {type && (
            <button onClick={() => setType("")} className="text-bo-receding hover:text-bo-ink"><X className="size-3" /></button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Status:</span>
          <Select
            variant="borderless" className="min-w-[90px]" value={status}
            onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS_OPTIONS}
          />
          {status && (
            <button onClick={() => setStatus("")} className="text-bo-receding hover:text-bo-ink"><X className="size-3" /></button>
          )}
        </Chip>
      </div>

      {/* Table */}
      <div className={cn("overflow-hidden rounded-xl border border-bo-border bg-bo-surface", isFetching && "opacity-70")}>
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border text-left">
              <Th className="w-[48px]">No</Th>
              <Th>Produk</Th>
              <Th className="w-[110px]">SKU</Th>
              <Th className="w-[90px]">Tipe</Th>
              <Th className="w-[130px]">Harga Jual</Th>
              <Th className="w-[90px]">Stok</Th>
              <Th className="w-[160px]">Akun Persediaan</Th>
              <Th className="w-[160px]">Akun Pendapatan</Th>
              <Th className="w-[90px]">Status</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={9} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16">
                  <Empty description="Belum ada produk yang cocok" />
                </td>
              </tr>
            ) : (
              rows.map((p, i) => {
                const t = TYPE_META[p.type ?? "service"] ?? TYPE_META.service;
                const isStock = p.type === "stock";
                return (
                  <tr
                    key={p.id}
                    onClick={() => setEditing(p)}
                    className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas/60"
                  >
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">
                      {(page - 1) * LIMIT + i + 1}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">{p.name}</td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">{p.code ?? "—"}</td>
                    <td className="px-4 py-[11px]">
                      <span className={cn("rounded-full px-2.5 py-[3px] text-[11px]", t.cls)}>{t.label}</span>
                    </td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-body">
                      {rp(p.unit_price ?? 0)}
                      {p.type === "service" && p.unit && p.unit !== "pcs" ? `/${p.unit}` : ""}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-body">
                      {isStock ? Number(toNum(p.stock)).toLocaleString("id-ID") : "—"}
                    </td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">
                      {p.inventory_account ? `${p.inventory_account.code} ${p.inventory_account.name}` : "—"}
                    </td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">
                      {p.income_account ? `${p.income_account.code} ${p.income_account.name}` : "—"}
                    </td>
                    <td className="px-4 py-[11px]">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-[3px] text-[11px]",
                          p.is_active !== false ? "bg-[#e6f4ea] text-bo-success" : "bg-bo-sand text-bo-muted",
                        )}
                      >
                        {p.is_active !== false ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            ✓ {stockWithAccount} produk stok terhubung ke akun persediaan · stok real-time dari mutasi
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

      {(createOpen || editing) && (
        <ProductModal
          key={editing?.id ?? "new"}
          product={editing}
          onClose={() => { setCreateOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function ProductModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const { data: accounts } = usePostingAccounts();

  const [name, setName] = useState(product?.name ?? "");
  const [code, setCode] = useState(product?.code ?? "");
  const [type, setType] = useState(product?.type === "non_stock" ? "asset" : (product?.type ?? "stock"));
  const [unit, setUnit] = useState(product?.unit ?? "pcs");
  const [unitPrice, setUnitPrice] = useState<number>(Number(toNum(product?.unit_price)));
  const [purchasePrice, setPurchasePrice] = useState<number>(Number(toNum(product?.purchase_price)));
  const [inventoryAccountId, setInventoryAccountId] = useState<string | undefined>(
    product?.inventory_account_id ?? undefined,
  );
  const [incomeAccountId, setIncomeAccountId] = useState<string | undefined>(
    product?.income_account_id ?? undefined,
  );
  const [active, setActive] = useState(product?.is_active !== false);

  const pending = create.isPending || update.isPending;
  const toOptions = (list: ExpenseAccount[]) =>
    list.map((a) => ({ value: a.id, label: `${a.code} ${a.name}` }));
  const suggestedPrefix = type === "asset" ? "1-2" : "1-16";
  const assetPool = (accounts ?? []).filter(
    (a) => a.category?.code === "ASSET" || a.id === inventoryAccountId,
  );
  const suggestedPool = assetPool.filter((a) => a.code.startsWith(suggestedPrefix));
  const inventoryOptions = [
    ...(suggestedPool.length
      ? [{ label: "Disarankan", options: toOptions(suggestedPool) }]
      : []),
    {
      label: "Akun Aset Lainnya",
      options: toOptions(assetPool.filter((a) => !a.code.startsWith(suggestedPrefix))),
    },
  ];
  const incomeOptions = toOptions(
    (accounts ?? []).filter(
      (a) => a.id === incomeAccountId || a.category?.code === "REVENUE" || a.category?.code === "OTHER_INCOME",
    ),
  );

  const save = async () => {
    if (!name.trim()) {
      message.error("Nama produk wajib diisi");
      return;
    }
    if (type === "stock" && !inventoryAccountId) {
      message.error("Akun Persediaan wajib diisi untuk produk stok");
      return;
    }
    const body = {
      name: name.trim(),
      code: code.trim() || undefined,
      type,
      unit: unit.trim() || "pcs",
      unit_price: unitPrice,
      purchase_price: purchasePrice,
      inventory_account_id: type === "stock" || type === "asset" ? inventoryAccountId : undefined,
      income_account_id: incomeAccountId,
      is_active: active,
    };
    try {
      if (product) {
        await update.mutateAsync({ id: product.id, ...body });
        message.success("Produk diperbarui");
      } else {
        await create.mutateAsync(body);
        message.success("Produk dibuat");
      }
      onClose();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan produk");
    }
  };

  return (
    <Modal
      open
      onCancel={onClose}
      onOk={save}
      okText={product ? "Simpan" : "Buat Produk"}
      cancelText="Batal"
      confirmLoading={pending}
      title={product ? `Edit Produk — ${product.name}` : "Produk Baru"}
      width={520}
    >
      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="col-span-2">
          <FieldLabel required>Nama Produk</FieldLabel>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Kertas HVS A4" />
        </div>
        <div>
          <FieldLabel>SKU / Kode</FieldLabel>
          <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Otomatis" />
        </div>
        <div>
          <FieldLabel required>Tipe</FieldLabel>
          <Select
            className="w-full" value={type} onChange={setType}
            options={[
              { value: "stock", label: "Stok (persediaan)" },
              { value: "service", label: "Jasa" },
              { value: "asset", label: "Aset" },
            ]}
          />
        </div>
        <div>
          <FieldLabel>Satuan</FieldLabel>
          <input className={inputCls} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs" />
        </div>
        <div>
          <FieldLabel>Harga Jual</FieldLabel>
          <InputNumber
            className="w-full" prefix="Rp" min={0} value={unitPrice}
            onChange={(v) => setUnitPrice(Number(v ?? 0))}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
            parser={(v) => Number((v ?? "").replace(/[^0-9]/g, "")) as 0}
          />
        </div>
        <div>
          <FieldLabel>Harga Beli</FieldLabel>
          <InputNumber
            className="w-full" prefix="Rp" min={0} value={purchasePrice}
            onChange={(v) => setPurchasePrice(Number(v ?? 0))}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
            parser={(v) => Number((v ?? "").replace(/[^0-9]/g, "")) as 0}
          />
        </div>
        {(type === "stock" || type === "asset") && (
          <div>
            <FieldLabel>Akun Persediaan</FieldLabel>
            <Select
              className="w-full" showSearch optionFilterProp="label" allowClear
              placeholder="1-1600 Persediaan Barang"
              value={inventoryAccountId} onChange={setInventoryAccountId}
              options={inventoryOptions}
            />
          </div>
        )}
        <div>
          <FieldLabel>Akun Pendapatan</FieldLabel>
          <Select
            className="w-full" showSearch optionFilterProp="label" allowClear
            placeholder="Pilih akun"
            value={incomeAccountId} onChange={setIncomeAccountId}
            options={incomeOptions}
          />
        </div>
        {product && (
          <div className="col-span-2 flex items-center justify-between rounded-lg border border-bo-border px-3 py-2">
            <span className="text-xs text-bo-muted">Produk aktif</span>
            <Switch size="small" checked={active} onChange={setActive} />
          </div>
        )}
      </div>
    </Modal>
  );
}
