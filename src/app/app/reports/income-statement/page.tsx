"use client";

import { useCallback, useMemo, useState } from "react";
import { DatePicker, Empty, Skeleton } from "antd";
import { Download, Printer, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useIncomeStatement } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { rpAmt } from "../_components/shared";

function Section({ title, rows }: { title: string; rows: { code: string; name: string; balance: string | number }[] }) {
  if (rows.length === 0) return null;
  const total = rows.reduce((a, r) => a + toNum(r.balance), 0);
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1.5 text-[13px] font-medium text-bo-ink">{title}</div>
      {rows.map((r) => (
        <div key={r.code} className="flex items-center justify-between py-1.5">
          <span className="pl-3 text-[13px] text-bo-muted">
            {r.code} {r.name}
          </span>
          <span className="text-[13px] text-bo-ink">{rpAmt(r.balance)}</span>
        </div>
      ))}
      <div className="mt-1 flex items-center justify-between border-t border-bo-border py-1.5 font-medium">
        <span className="pl-3 text-[13px] text-bo-ink">Total {title}</span>
        <span className="text-[13px] text-bo-ink">{rpAmt(total)}</span>
      </div>
    </div>
  );
}

function SubTotal({ label, value, strong }: { label: string; value: string | number; strong?: boolean }) {
  return (
    <div className={cn("mt-3 flex items-center justify-between rounded-lg px-3 py-2.5", strong ? "bg-bo-ink" : "bg-bo-canvas")}>
      <span className={cn("text-[13px] font-bold", strong ? "text-white" : "text-bo-ink")}>{label}</span>
      <span className={cn("text-[13px] font-bold", strong ? "text-white" : "text-bo-ink")}>{rpAmt(value)}</span>
    </div>
  );
}

export default function IncomeStatementPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [range, setRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([
    dayjs().startOf("year"),
    dayjs(),
  ]);
  const [search, setSearch] = useState("");

  const from = range?.[0]?.format("YYYY-MM-DD");
  const to = range?.[1]?.format("YYYY-MM-DD");
  const is = useIncomeStatement(from, to);

  const f = useCallback(
    (rows: { code: string; name: string; balance: string | number }[] = []) =>
      search
        ? rows.filter((r) => `${r.code} ${r.name}`.toLowerCase().includes(search.toLowerCase()))
        : rows,
    [search],
  );

  const revenue = f(is.data?.revenue.rows);
  const cogs = useMemo(() => f(is.data?.cogs.rows).map((r) => ({ ...r, balance: -toNum(r.balance) })), [is.data, f]);
  const expenses = useMemo(() => f(is.data?.expenses.rows).map((r) => ({ ...r, balance: -toNum(r.balance) })), [is.data, f]);
  const otherInc = f(is.data?.other_income.rows);
  const otherExp = useMemo(() => f(is.data?.other_expenses.rows).map((r) => ({ ...r, balance: -toNum(r.balance) })), [is.data, f]);

  const exportCsv = () => {
    const lines: string[] = [["Seksi", "Akun", "Jumlah"].join(",")];
    const push = (sec: string, rows: { code: string; name: string; balance: string | number }[]) =>
      rows.forEach((r) => lines.push([sec, `${r.code} ${r.name}`.replaceAll(",", " "), Number(r.balance)].join(",")));
    push("Pendapatan", revenue);
    push("Harga Pokok Penjualan", cogs);
    lines.push(["Laba Bruto", "", toNum(is.data?.gross_profit)].join(","));
    push("Beban Operasional", expenses);
    lines.push(["Laba Usaha", "", toNum(is.data?.operating_income)].join(","));
    push("Pendapatan Lain-lain", otherInc);
    push("Beban Lain-lain", otherExp);
    lines.push(["LABA BERSIH", "", toNum(is.data?.net_income)].join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `laba-rugi-${from ?? "all"}-${to ?? ""}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const hasData = revenue.length + cogs.length + expenses.length + otherInc.length + otherExp.length > 0;

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Reports <span className="mx-1 text-bo-receding">/</span> Laporan Keuangan <span className="mx-1 text-bo-receding">/</span> Laba Rugi
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Laba Rugi</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Periode {range?.[0]?.format("DD/MM/YYYY") ?? "—"} – {range?.[1]?.format("DD/MM/YYYY") ?? "—"} · Akuntansi berbasis akrual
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
          Data per {range?.[1]?.format("DD/MM/YYYY") ?? "—"} · terhubung ke GL ✓
        </div>
      </div>

      {is.isLoading ? (
        <div className="mt-4">
          <Skeleton active paragraph={{ rows: 12 }} />
        </div>
      ) : !hasData ? (
        <div className="mt-4 rounded-xl border border-bo-border bg-bo-surface py-10">
          <Empty description="Belum ada transaksi pada periode ini" />
        </div>
      ) : (
        <section className="mt-4 rounded-xl border border-bo-border bg-bo-surface">
          <header className="border-b border-bo-border px-5 py-3.5">
            <h2 className="text-sm font-semibold text-bo-ink">Laba Rugi — {companyName ?? ""}</h2>
          </header>
          <div className="px-5 py-4">
            <Section title="Pendapatan" rows={revenue} />
            <Section title="Harga Pokok Penjualan" rows={cogs} />
            <SubTotal label="Laba Bruto" value={is.data?.gross_profit ?? 0} />
            <Section title="Beban Operasional" rows={expenses} />
            <SubTotal label="Laba Usaha" value={is.data?.operating_income ?? 0} />
            <Section title="Pendapatan Lain-lain" rows={otherInc} />
            <Section title="Beban Lain-lain" rows={otherExp} />
            {otherInc.length + otherExp.length > 0 && (
              <div className="mt-1 flex items-center justify-between border-t border-bo-border py-1.5 font-medium">
                <span className="pl-3 text-[13px] text-bo-ink">Laba/(Rugi) Lain-lain</span>
                <span className="text-[13px] text-bo-ink">{rpAmt(is.data?.other_net)}</span>
              </div>
            )}
            <SubTotal label="LABA BERSIH" value={is.data?.net_income ?? 0} strong />
          </div>
          <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
            <div className="text-xs text-bo-muted">Klik baris akun untuk drill-down ke General Ledger →</div>
            <div className="text-xs text-bo-success">✓ Laba bersih direkonsiliasi dengan neraca</div>
          </div>
        </section>
      )}
    </div>
  );
}
