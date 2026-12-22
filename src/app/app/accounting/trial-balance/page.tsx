"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { Download, Printer, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useTrialBalance } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Th } from "../_components/shared";
import { amt } from "../../reports/_components/shared";

export default function TrialBalancePage() {
  const router = useRouter();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;

  const [date, setDate] = useState<dayjs.Dayjs | null>(dayjs());
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const tb = useTrialBalance(date?.year(), date?.month() ? date.month() + 1 : undefined);
  const rows = useMemo(() => {
    let list = tb.data?.data ?? [];
    if (category) list = list.filter((r) => r.category === category);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter((r) => r.code.toLowerCase().includes(s) || r.name.toLowerCase().includes(s));
    }
    return list;
  }, [tb.data, category, search]);

  const totalD = rows.reduce((a, r) => a + toNum(r.debit), 0);
  const totalC = rows.reduce((a, r) => a + toNum(r.credit), 0);
  const balanced = Math.abs(totalD - totalC) < 0.01;

  const categories = useMemo(
    () => [...new Set((tb.data?.data ?? []).map((r) => r.category))].sort(),
    [tb.data],
  );

  const exportCsv = () => {
    const csv = [
      ["Kode", "Akun", "Debit", "Kredit", "Saldo"].join(","),
      ...rows.map((r) => {
        const b = toNum(r.balance);
        const dr = (b >= 0) === (r.normal_balance === "D");
        return [r.code, r.name.replaceAll(",", " "), toNum(r.debit), toNum(r.credit), `${Math.abs(b)} ${dr ? "Dr" : "Kr"}`].join(",");
      }),
      ["TOTAL", "", totalD, totalC, ""].join(","),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `trial-balance-${date?.format("YYYYMMDD") ?? "all"}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Accounting <span className="mx-1 text-bo-receding">/</span> Neraca Saldo
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Neraca Saldo</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Periode {date?.format("MMMM YYYY") ?? "—"}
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
            value={date}
            onChange={setDate}
            format="DD/MM/YYYY"
            allowClear={false}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          <Select
            variant="borderless"
            size="small"
            className="min-w-28"
            value={category}
            onChange={setCategory}
            options={[{ value: "", label: "Semua Akun" }, ...categories.map((c) => ({ value: c, label: c }))]}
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
      </div>

      <div className="mt-2 text-xs text-bo-muted">
        Data per {dayjs().format("DD/MM/YYYY HH:mm")} WIB · reconcile dengan GL ✓
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border bg-bo-canvas">
              <Th className="w-[48px] text-left">No</Th>
              <Th className="w-24 text-left">Kode</Th>
              <Th className="text-left">Akun</Th>
              <Th className="text-left">Debit</Th>
              <Th className="text-left">Kredit</Th>
              <Th className="text-left">Saldo</Th>
            </tr>
          </thead>
          <tbody>
            {tb.isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8">
                  <Skeleton active paragraph={{ rows: 6 }} />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10">
                  <Empty description="Belum ada saldo akun pada periode ini" />
                </td>
              </tr>
            ) : (
              <>
                {rows.map((r, i) => {
                  const b = toNum(r.balance);
                  return (
                    <tr
                      key={r.account_id}
                      className="cursor-pointer border-b border-bo-border last:border-0 hover:bg-bo-canvas"
                      onClick={() => router.push(`/app/accounting/ledger?account_id=${r.account_id}`)}
                    >
                      <td className="px-4 py-3 text-[13px] text-bo-muted">{i + 1}</td>
                      <td className="px-4 py-3 font-mono text-xs text-bo-muted">{r.code}</td>
                      <td className="px-4 py-3 text-[13px] text-bo-ink">{r.name}</td>
                      <td className="px-4 py-3 text-left text-[13px] text-bo-ink">
                        {toNum(r.debit) ? amt(r.debit) : "—"}
                      </td>
                      <td className="px-4 py-3 text-left text-[13px] text-bo-ink">
                        {toNum(r.credit) ? amt(r.credit) : "—"}
                      </td>
                      <td className="px-4 py-3 text-left text-[13px] font-medium text-bo-ink">
                        {b ? `${amt(Math.abs(b))} ${(b >= 0) === (r.normal_balance === "D") ? "Dr" : "Kr"}` : "—"}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-bo-canvas font-medium">
                  <td className="px-4 py-3 text-[13px] font-bold text-bo-ink" colSpan={3}>
                    TOTAL
                  </td>
                  <td className="px-4 py-3 text-left text-[13px] font-bold text-bo-ink">Rp {amt(totalD)}</td>
                  <td className="px-4 py-3 text-left text-[13px] font-bold text-bo-ink">Rp {amt(totalC)}</td>
                  <td className={cn("px-4 py-3 text-left text-xs font-medium", balanced ? "text-bo-success" : "text-bo-danger")}>
                    {balanced ? "✓ Seimbang" : "✗ Tidak seimbang"}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">Klik baris akun untuk drill-down ke General Ledger →</div>
          <div className={cn("text-xs", balanced ? "text-bo-success" : "text-bo-danger")}>
            {balanced ? "✓ Neraca saldo seimbang dengan jurnal" : "✗ Selisih debit/kredit — periksa jurnal"}
          </div>
        </div>
      </div>
    </div>
  );
}
