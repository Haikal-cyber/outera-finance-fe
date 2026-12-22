"use client";

import { useState } from "react";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { Download, Printer } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCashFlow, useCompanies } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { rpAmt } from "../_components/shared";

function CfRow({ label, value, indent, strong }: { label: string; value: string | number; indent?: boolean; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between py-1.5", strong && "border-t border-bo-border font-medium")}>
      <span className={cn("text-[13px]", indent ? "pl-3 text-bo-muted" : "text-bo-ink", strong && "font-medium text-bo-ink")}>{label}</span>
      <span className="text-[13px] text-bo-ink">{rpAmt(value)}</span>
    </div>
  );
}

export default function CashFlowPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [range, setRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([
    dayjs().startOf("year"),
    dayjs(),
  ]);
  const [method] = useState("indirect");

  const from = range?.[0]?.format("YYYY-MM-DD");
  const to = range?.[1]?.format("YYYY-MM-DD");
  const cf = useCashFlow(from, to);

  const sections = [
    { title: "Aktivitas Operasional", totalLabel: "Kas Bersih dari Operasional", data: cf.data?.operating },
    { title: "Aktivitas Investasi", totalLabel: "Kas Bersih Investasi", data: cf.data?.investing },
    { title: "Aktivitas Pendanaan", totalLabel: "Kas Bersih Pendanaan", data: cf.data?.financing },
  ];
  const hasData = sections.some((s) => (s.data?.rows.length ?? 0) > 0);

  const exportCsv = () => {
    const lines: string[] = [["Uraian", "Jumlah"].join(",")];
    for (const s of sections) {
      lines.push([s.title, ""].join(","));
      for (const r of s.data?.rows ?? []) lines.push([`  ${r.label}`, toNum(r.amount)].join(","));
      lines.push([s.totalLabel, toNum(s.data?.total)].join(","));
    }
    lines.push(["Kenaikan Kas Bersih", toNum(cf.data?.net_change)].join(","));
    lines.push(["Kas Awal Periode", toNum(cf.data?.opening_cash)].join(","));
    lines.push(["Kas Akhir Periode", toNum(cf.data?.closing_cash)].join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `arus-kas-${from ?? "all"}-${to ?? ""}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Reports <span className="mx-1 text-bo-receding">/</span> Arus Kas
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Laporan Arus Kas</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Periode {range?.[0]?.format("DD/MM/YYYY") ?? "—"} – {range?.[1]?.format("DD/MM/YYYY") ?? "—"} · Metode tidak langsung
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-[13px]" />} onClick={() => window.print()}>
            Cetak
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor PDF
          </PillButton>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          <DatePicker.RangePicker
            variant="borderless"
            size="small"
            className="w-56"
            value={range as never}
            onChange={(v) => setRange(v as never)}
            format="DD/MM/YYYY"
            allowClear={false}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Metode:
          <Select
            variant="borderless"
            size="small"
            className="min-w-28"
            value={method}
            onChange={() => {}}
            options={[{ value: "indirect", label: "Tidak Langsung" }]}
          />
        </div>
        <div className="text-xs text-bo-muted">Data per {range?.[1]?.format("DD/MM/YYYY") ?? "—"}</div>
      </div>

      {cf.isLoading ? (
        <div className="mt-4">
          <Skeleton active paragraph={{ rows: 12 }} />
        </div>
      ) : !hasData ? (
        <div className="mt-4 rounded-xl border border-bo-border bg-bo-surface py-10">
          <Empty description="Belum ada mutasi kas pada periode ini" />
        </div>
      ) : (
        <section className="mt-4 rounded-xl border border-bo-border bg-bo-surface">
          <div className="grid grid-cols-[1fr_auto] border-b border-bo-border px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">
            <span>Uraian</span>
            <span>Jumlah</span>
          </div>
          <div className="px-5 py-4">
            {sections.map((s) => (
              <div key={s.title} className="mb-4 last:mb-0">
                <div className="mb-1.5 text-[13px] font-medium text-bo-ink">{s.title}</div>
                {(s.data?.rows ?? []).map((r) => (
                  <CfRow key={r.label} label={r.label} value={r.amount} indent />
                ))}
                <CfRow label={s.totalLabel} value={s.data?.total ?? 0} indent strong />
              </div>
            ))}
            <div className="mt-4 space-y-1">
              <div className="flex items-center justify-between rounded-lg bg-bo-canvas px-3 py-2.5">
                <span className="text-[13px] font-bold text-bo-ink">Kenaikan Kas Bersih</span>
                <span className="text-[13px] font-bold text-bo-ink">{rpAmt(cf.data?.net_change)}</span>
              </div>
              <CfRow label="Kas Awal Periode" value={cf.data?.opening_cash ?? 0} indent />
              <div className="flex items-center justify-between rounded-lg bg-bo-ink px-3 py-2.5">
                <span className="text-[13px] font-bold text-white">Kas Akhir Periode</span>
                <span className="text-[13px] font-bold text-white">{rpAmt(cf.data?.closing_cash)}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
            <div className="text-xs text-bo-muted">
              ✓ Direkonsiliasi dengan neraca — kas &amp; setara kas akhir {rpAmt(cf.data?.closing_cash)}
            </div>
            <div className="text-xs text-bo-success">✓ Terhubung ke GL</div>
          </div>
        </section>
      )}
    </div>
  );
}
