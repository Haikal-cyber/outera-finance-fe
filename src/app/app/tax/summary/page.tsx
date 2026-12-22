"use client";

import { useState } from "react";
import Link from "next/link";
import { DatePicker, Empty, Skeleton } from "antd";
import { Download, Printer } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useTaxConfig, useTaxSummary } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { rpAmt } from "../../reports/_components/shared";

function SumRow({ label, value, strong, dark }: { label: string; value: string | number; strong?: boolean; dark?: boolean }) {
  if (dark)
    return (
      <div className="flex items-center justify-between rounded-lg bg-bo-ink px-3 py-2.5">
        <span className="text-[13px] font-bold text-white">{label}</span>
        <span className="text-[13px] font-bold text-white">{rpAmt(value)}</span>
      </div>
    );
  return (
    <div className={`flex items-center justify-between py-1.5 ${strong ? "border-t border-bo-border font-medium" : ""}`}>
      <span className={`text-[13px] ${strong ? "text-bo-ink" : "pl-3 text-bo-muted"}`}>{label}</span>
      <span className="text-[13px] text-bo-ink">{rpAmt(value)}</span>
    </div>
  );
}

export default function TaxSummaryPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [month, setMonth] = useState<dayjs.Dayjs | null>(dayjs());
  const ts = useTaxSummary(month?.year(), month ? month.month() + 1 : undefined);
  const cfg = useTaxConfig();

  const ppnRows = (ts.data?.data ?? []).filter((r) => r.type === "PPN_OUT" || r.type === "PPN_IN");
  const pphRows = (ts.data?.data ?? []).filter((r) => r.type !== "PPN_OUT" && r.type !== "PPN_IN");
  const ppn = ts.data?.ppn;
  const pphTotal = pphRows.reduce((a, r) => a + toNum(r.tax), 0);

  const exportCsv = () => {
    const lines = [["Seksi", "Kode", "Nama", "DPP", "Pajak"].join(",")];
    for (const r of ppnRows) lines.push(["PPN", r.code, r.name.replaceAll(",", " "), toNum(r.base), toNum(r.tax)].join(","));
    lines.push(["PPN", "", "Kurang/(Lebih) Bayar", "", toNum(ppn?.kurang_bayar)].join(","));
    for (const r of pphRows) lines.push(["PPh", r.code, r.name.replaceAll(",", " "), toNum(r.base), toNum(r.tax)].join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `ringkasan-pajak-${month?.format("YYYYMM") ?? "all"}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Reports <span className="mx-1 text-bo-receding">/</span> Pajak <span className="mx-1 text-bo-receding">/</span> Ringkasan
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Ringkasan Pajak</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Masa {month?.format("MMMM YYYY") ?? "semua"} · Status PKP: {cfg.data?.pkp_status ? "PKP" : "Non-PKP"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-[13px]" />} onClick={() => window.print()}>
            Cetak
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Periode:
          <DatePicker
            variant="borderless"
            size="small"
            className="w-24"
            picker="month"
            value={month}
            onChange={setMonth}
            format="MMM YYYY"
            allowClear
            placeholder="Semua"
          />
        </div>
        <div className="text-xs text-bo-muted">Bahan rekonsiliasi SPT Masa — bukan pengganti e-Faktur</div>
      </div>

      {ts.isLoading ? (
        <div className="mt-4">
          <Skeleton active paragraph={{ rows: 10 }} />
        </div>
      ) : ppnRows.length + pphRows.length === 0 ? (
        <div className="mt-4 rounded-xl border border-bo-border bg-bo-surface py-10">
          <Empty description="Belum ada transaksi pajak pada periode ini" />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 items-start gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface">
            <header className="border-b border-bo-border px-5 py-3.5">
              <h2 className="text-sm font-semibold text-bo-ink">PPN — SPT Masa PPN</h2>
            </header>
            <div className="px-5 py-4">
              {ppnRows.filter((r) => r.type === "PPN_OUT").map((r) => (
                <SumRow key={r.code} label={`${r.name} (PKP)`} value={r.tax} />
              ))}
              {ppnRows.filter((r) => r.type === "PPN_IN").map((r) => (
                <SumRow key={r.code} label={`${r.name} (Kredit)`} value={r.tax} />
              ))}
              {ppnRows.length === 0 && <div className="py-2 text-xs text-bo-muted">Tidak ada PPN periode ini</div>}
              <SumRow label="PPN Kurang/(Lebih) Bayar" value={ppn?.kurang_bayar ?? 0} strong />
              <div className="mt-3">
                <SumRow label="TOTAL SPT MASA PPN" value={ppn?.kurang_bayar ?? 0} dark />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface">
            <header className="border-b border-bo-border px-5 py-3.5">
              <h2 className="text-sm font-semibold text-bo-ink">PPh — Pemotongan &amp; Pemungutan</h2>
            </header>
            <div className="px-5 py-4">
              {pphRows.map((r) => (
                <div key={r.code} className="mb-2">
                  <div className="flex items-center justify-between py-1.5">
                    <span className="pl-3 text-[13px] text-bo-muted">
                      {r.name} <span className="text-bo-receding">({r.code})</span>
                    </span>
                    <span className="text-[13px] text-bo-ink">{rpAmt(r.tax)}</span>
                  </div>
                  <div className="flex items-center justify-between py-0.5 text-[11px] text-bo-receding">
                    <span className="pl-3">DPP {rpAmt(r.base)}</span>
                  </div>
                </div>
              ))}
              {pphRows.length === 0 && <div className="py-2 text-xs text-bo-muted">Tidak ada PPh periode ini</div>}
              <SumRow label="Total PPh Terpotong/Terutang" value={pphTotal} strong />
            </div>
          </section>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between rounded-xl border border-bo-border bg-bo-canvas px-4 py-3">
        <div className="text-xs text-bo-muted">
          ✓ Rekonsiliasi SPT — angka di atas dihitung dari transaksi pajak posted ·{" "}
          <Link href="/app/tax" className="text-bo-accent hover:underline">
            Lihat Transaksi Pajak →
          </Link>
        </div>
        <div className="text-xs text-bo-muted">PPN 11% · {cfg.data?.pkp_status ? "PKP" : "Non-PKP"}</div>
      </div>
    </div>
  );
}
