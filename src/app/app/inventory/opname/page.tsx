"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { InputNumber, Skeleton, message } from "antd";
import { TriangleAlert } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useCreateStockOpname, useProducts } from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Th } from "../../accounting/_components/shared";

export default function StockOpnamePage() {
  const router = useRouter();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const { data: products, isLoading } = useProducts();
  const createOpname = useCreateStockOpname();

  const stockProducts = useMemo(
    () => (products ?? []).filter((p) => p.type === "stock" && p.is_active !== false),
    [products],
  );

  const [physical, setPhysical] = useState<Record<string, number>>({});
  const phys = (id: string, system: number) => physical[id] ?? system;

  const rows = stockProducts.map((p) => {
    const system = toNum(p.stock);
    const ph = phys(p.id, system);
    const diff = ph - system;
    return { p, system, ph, diff, value: diff * toNum(p.purchase_price) };
  });
  const totalDiff = rows.reduce((s, r) => s + r.diff, 0);
  const totalValue = rows.reduce((s, r) => s + r.value, 0);

  const save = async () => {
    if (rows.length === 0) {
      message.error("Belum ada produk tipe stok");
      return;
    }
    try {
      const res = await createOpname.mutateAsync({
        opname_date: dayjs().format("YYYY-MM-DD"),
        items: rows.map((r) => ({ product_id: r.p.id, physical_qty: r.ph })),
      });
      message.success(
        res.journal
          ? `Opname ${res.opname.doc_no} diposting → jurnal ${res.journal.doc_no}`
          : `Opname ${res.opname.doc_no} diposting (tanpa selisih)`,
      );
      router.push("/app/inventory/movements");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal memposting opname");
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-end justify-between">
        <div>
          <div className="mb-1 text-xs text-bo-muted">
            Inventory <span className="mx-1 text-bo-receding">/</span> Opname{" "}
            <span className="mx-1 text-bo-receding">/</span> Baru
          </div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Stok Opname</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · {dayjs().format("MMMM YYYY")} · Hitung fisik vs sistem
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-bo-sand px-2.5 py-[3px] text-[11px] text-bo-muted">Draft</span>
          <PillButton disabled title="Opname langsung diposting — tidak ada status draft">
            Simpan Draft
          </PillButton>
          <PillButton variant="accent" disabled={createOpname.isPending} onClick={save}>
            Posting Opname
          </PillButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_340px] items-start gap-5">
        {/* Tabel hitung fisik */}
        <section className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
          <h2 className="px-[18px] pt-[18px] text-sm font-semibold text-bo-ink">Hitung Fisik per Produk</h2>
          <table className="mt-3 w-full">
            <thead>
              <tr className="border-b border-bo-border text-left">
                <Th className="w-[48px]">No</Th>
                <Th>Produk</Th>
                <Th className="w-[90px]">Stok Sistem</Th>
                <Th className="w-[110px]">Stok Fisik</Th>
                <Th className="w-[90px]">Selisih</Th>
                <Th className="w-20">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-bo-border last:border-0">
                    <td colSpan={6} className="px-4 py-3">
                      <Skeleton active paragraph={false} title={{ width: "70%" }} />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-bo-muted">
                    Belum ada produk bertipe Stok — buat dulu di Inventory → Produk
                  </td>
                </tr>
              ) : (
                rows.map(({ p, system, ph, diff }, i) => (
                  <tr key={p.id} className="border-b border-bo-border text-[13px] last:border-0">
                    <td className="px-4 py-[11px] text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-[11px] text-bo-body">{p.name}</td>
                    <td className="px-4 py-[11px] text-left text-bo-body">
                      {Number(system).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px]">
                      <InputNumber
                        className="w-full" min={0} value={ph}
                        onChange={(v) => setPhysical((s) => ({ ...s, [p.id]: Number(v ?? 0) }))}
                      />
                    </td>
                    <td
                      className={cn(
                        "px-4 py-[11px] text-left",
                        diff < 0 ? "text-bo-danger" : diff > 0 ? "text-bo-success" : "text-bo-muted",
                      )}
                    >
                      {diff > 0 ? `+${diff.toLocaleString("id-ID")}` : diff.toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-[11px] text-left text-bo-receding">—</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Rail */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Ringkasan Selisih</h2>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-bo-muted">Total Selisih</span>
                <span className={cn("font-medium", totalDiff < 0 ? "text-bo-danger" : "text-bo-ink")}>
                  {totalDiff > 0 ? "+" : ""}{totalDiff.toLocaleString("id-ID")} unit
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-bo-muted">Perkiraan Nilai</span>
                <span className={cn("font-medium", totalValue < 0 ? "text-bo-danger" : "text-bo-ink")}>
                  {totalValue < 0 ? `Rp -${Math.abs(totalValue).toLocaleString("id-ID")}` : rp(totalValue)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-bo-muted">Status</span>
                <span className="rounded-full bg-bo-sand px-2.5 py-[3px] text-[11px] text-bo-muted">Draft</span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Dampak Akuntansi</h2>
            <p className="mt-2 text-xs leading-relaxed text-bo-muted">
              Setelah posting: Dr/Cr akun persediaan &amp; akun selisih opname — jurnal OPN akan dibuat
              otomatis untuk setiap selisih.
            </p>
          </section>

          <div className="flex items-start gap-1.5 rounded-lg border border-[#f5ddb0] bg-[#fdf6e7] px-3.5 py-2.5 text-xs text-bo-warning">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
            Posting opname membuat jurnal penyesuaian — tidak dapat di-undo, gunakan jurnal koreksi
          </div>
        </div>
      </div>
    </div>
  );
}
