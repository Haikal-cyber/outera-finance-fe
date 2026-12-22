"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Empty, Skeleton } from "antd";
import { Download, Printer, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useBalanceSheet, useCompanies } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import { rpAmt } from "../_components/shared";

interface Group {
  title: string;
  rows: { code: string; name: string; balance: string | number }[];
  total: number;
}

function groupRows(rows: { code: string; name: string; balance: string | number }[], labels: [RegExp, string][]): Group[] {
  return labels
    .map(([re, title]) => ({
      title,
      rows: rows.filter((r) => re.test(r.code)),
      total: 0,
    }))
    .filter((g) => g.rows.length > 0)
    .map((g) => ({ ...g, total: g.rows.reduce((a, r) => a + Number(r.balance), 0) }));
}

const ASSET_GROUPS: [RegExp, string][] = [
  [/^1-1/, "Aset Lancar"],
  [/^1-2/, "Aset Tidak Lancar"],
];
const LIAB_GROUPS: [RegExp, string][] = [
  [/^2-1/, "Kewajiban Lancar"],
  [/^2-2/, "Kewajiban Jangka Panjang"],
];

function StatementCard({
  title,
  groups,
  grandLabel,
  grandTotal,
  emptyText,
  onRowClick,
}: {
  title: string;
  groups: Group[];
  grandLabel: string;
  grandTotal: number;
  emptyText: string;
  onRowClick?: (code: string) => void;
}) {
  return (
    <section className="rounded-xl border border-bo-border bg-bo-surface">
      <header className="border-b border-bo-border px-5 py-3.5">
        <h2 className="text-sm font-semibold text-bo-ink">{title}</h2>
      </header>
      <div className="px-5 py-4">
        {groups.length === 0 ? (
          <Empty description={emptyText} />
        ) : (
          groups.map((g) => (
            <div key={g.title} className="mb-4 last:mb-0">
              <div className="mb-1.5 text-[13px] font-medium text-bo-ink">{g.title}</div>
              {g.rows.map((r) => (
                <div
                  key={r.code}
                  className="flex cursor-pointer items-center justify-between py-1.5 hover:bg-bo-canvas"
                  onClick={() => onRowClick?.(r.code)}
                >
                  <span className="pl-3 text-[13px] text-bo-muted">
                    {r.code} {r.name}
                  </span>
                  <span className="text-[13px] text-bo-ink">{rpAmt(r.balance)}</span>
                </div>
              ))}
              <div className="mt-1 flex items-center justify-between border-t border-bo-border py-1.5 font-medium">
                <span className="pl-3 text-[13px] text-bo-ink">Total {g.title}</span>
                <span className="text-[13px] text-bo-ink">{rpAmt(g.total)}</span>
              </div>
            </div>
          ))
        )}
        <div className="mt-3 flex items-center justify-between rounded-lg bg-bo-canvas px-3 py-2.5">
          <span className="text-[13px] font-bold text-bo-ink">{grandLabel}</span>
          <span className="text-[13px] font-bold text-bo-ink">{rpAmt(grandTotal)}</span>
        </div>
      </div>
    </section>
  );
}

export default function BalanceSheetPage() {
  const router = useRouter();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [asOf, setAsOf] = useState<dayjs.Dayjs | null>(dayjs());
  const [search, setSearch] = useState("");

  const bs = useBalanceSheet(asOf?.format("YYYY-MM-DD"));

  const filterRows = useCallback(
    (rows: { code: string; name: string; balance: string | number }[] = []) =>
      search
        ? rows.filter((r) => `${r.code} ${r.name}`.toLowerCase().includes(search.toLowerCase()))
        : rows,
    [search],
  );

  const assetGroups = useMemo(() => groupRows(filterRows(bs.data?.assets.rows), ASSET_GROUPS), [bs.data, filterRows]);
  const liabGroups = useMemo(() => groupRows(filterRows(bs.data?.liabilities.rows), LIAB_GROUPS), [bs.data, filterRows]);
  const equityGroups = useMemo(
    () =>
      groupRows(filterRows(bs.data?.equity.rows), [[/./, "Ekuitas"]]),
    [bs.data, filterRows],
  );

  const totalAssets = assetGroups.reduce((a, g) => a + g.total, 0);
  const totalLiabEquity = liabGroups.reduce((a, g) => a + g.total, 0) + equityGroups.reduce((a, g) => a + g.total, 0);
  const balanced = Math.abs(totalAssets - totalLiabEquity) < 0.01;

  const exportCsv = () => {
    const lines: string[] = [["Seksi", "Kode", "Akun", "Saldo"].join(",")];
    for (const [sec, groups] of [
      ["Aset", assetGroups],
      ["Kewajiban", liabGroups],
      ["Ekuitas", equityGroups],
    ] as const) {
      for (const g of groups) {
        for (const r of g.rows) lines.push([`${sec} — ${g.title}`, r.code, r.name.replaceAll(",", " "), Number(r.balance)].join(","));
        lines.push([`${sec} — Total ${g.title}`, "", "", g.total].join(","));
      }
    }
    lines.push(["TOTAL ASET", "", "", totalAssets].join(","));
    lines.push(["TOTAL KEWAJIBAN & EKUITAS", "", "", totalLiabEquity].join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `neraca-${asOf?.format("YYYYMMDD") ?? "all"}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const drill = (code: string) => {
    router.push(`/app/accounting/ledger?code=${encodeURIComponent(code)}`);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Reports <span className="mx-1 text-bo-receding">/</span> Laporan Keuangan <span className="mx-1 text-bo-receding">/</span> Neraca
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Neraca</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Neraca per {asOf?.format("DD/MM/YYYY") ?? "—"}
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
          <DatePicker
            variant="borderless"
            size="small"
            className="w-28"
            value={asOf}
            onChange={setAsOf}
            format="DD/MM/YYYY"
            allowClear={false}
          />
        </div>
        <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
          <Search className="size-3.5 text-bo-receding" />
          <input
            className="w-36 bg-transparent text-xs outline-none placeholder:text-bo-receding"
            placeholder="Cari akun…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X className="size-3 text-bo-muted" />
            </button>
          )}
        </div>
        <div className="text-xs text-bo-muted">
          Neraca per {asOf?.format("DD/MM/YYYY") ?? "—"} · Aset = Kewajiban + Ekuitas {balanced ? "✓" : "✗"}
        </div>
      </div>

      {bs.isLoading ? (
        <div className="mt-4">
          <Skeleton active paragraph={{ rows: 12 }} />
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 items-start gap-4">
            <StatementCard
              title="Aset"
              groups={assetGroups}
              grandLabel="TOTAL ASET"
              grandTotal={totalAssets}
              emptyText="Belum ada aset tercatat"
              onRowClick={drill}
            />
            <div className="flex flex-col gap-4">
              <StatementCard
                title="Kewajiban &amp; Ekuitas"
                groups={[...liabGroups, ...equityGroups]}
                grandLabel="TOTAL KEWAJIBAN &amp; EKUITAS"
                grandTotal={totalLiabEquity}
                emptyText="Belum ada kewajiban/ekuitas tercatat"
                onRowClick={drill}
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-bo-border bg-bo-canvas px-4 py-3">
            <div className="text-xs text-bo-muted">Klik akun untuk drill-down ke General Ledger →</div>
            <div className={cn("text-xs", balanced ? "text-bo-success" : "text-bo-danger")}>
              {balanced ? "✓ Aset = Kewajiban + Ekuitas" : "✗ Neraca tidak seimbang — periksa jurnal"}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
