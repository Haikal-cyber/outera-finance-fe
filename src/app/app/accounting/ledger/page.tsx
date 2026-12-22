"use client";

import { useEffect, useMemo, useState } from "react";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { Download, Printer } from "lucide-react";
import dayjs, { type Dayjs } from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useGeneralLedger, usePostingAccounts } from "@/lib/hooks";
import { rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { GeneralLedgerRow } from "@/lib/api";

const LIMIT = 50;

export default function GeneralLedgerPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const { data: accounts } = usePostingAccounts();

  const [accountId, setAccountId] = useState<string>();
  const [from, setFrom] = useState<Dayjs | null>(dayjs().startOf("month"));
  const [to, setTo] = useState<Dayjs | null>(dayjs().endOf("month"));
  const [cursor, setCursor] = useState<string>();
  const [accRows, setAccRows] = useState<GeneralLedgerRow[]>([]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get("account_id");
    if (id) setAccountId(id);
    const code = q.get("code");
    if (code && accounts) {
      const hit = accounts.find((a) => a.code === code);
      if (hit) setAccountId(hit.id);
    }
  }, [accounts]);

  const selected = accounts?.find((a) => a.id === accountId);
  const effectiveAccountId = accountId ?? accounts?.[0]?.id;

  const params = useMemo(
    () => ({
      account_id: effectiveAccountId,
      from: from?.format("YYYY-MM-DD"),
      to: to?.format("YYYY-MM-DD"),
      cursor,
      limit: LIMIT,
    }),
    [effectiveAccountId, from, to, cursor],
  );

  const { data, isLoading, isFetching } = useGeneralLedger(params);

  // akumulasi baris saat "Muat lebih"; reset saat filter berubah
  useEffect(() => {
    if (!data) return;
    setAccRows((prev) => (cursor ? [...prev, ...data.data] : data.data));
  }, [data, cursor]);

  useEffect(() => {
    setCursor(undefined);
    setAccRows([]);
  }, [effectiveAccountId, from, to]);

  const rows = accRows;
  const totalDebit = rows.reduce((s, r) => s + toNum(r.debit), 0);
  const totalCredit = rows.reduce((s, r) => s + toNum(r.credit), 0);

  const exportCsv = async () => {
    if (!effectiveAccountId) return;
    const params = new URLSearchParams({ account_id: effectiveAccountId, limit: "200" });
    if (from) params.set("from", from.format("YYYY-MM-DD"));
    if (to) params.set("to", to.format("YYYY-MM-DD"));
    const res = await fetch(`/api/backend/v1/reports/general-ledger?${params}`);
    const json = (await res.json()) as { opening_balance: number; data: GeneralLedgerRow[] };
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["Tanggal", "No. Referensi", "Keterangan", "Debit", "Kredit", "Saldo"].join(","),
      ["", "", "Saldo Awal", "", "", String(json.opening_balance)].join(","),
      ...json.data.map((r) =>
        [
          dayjs(r.date).format("DD/MM/YYYY"), esc(r.doc_no), esc(r.description ?? ""),
          String(r.debit), String(r.credit), String(r.balance),
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `buku-besar-${selected?.code ?? "akun"}-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Accounting <span className="mx-1 text-bo-receding">/</span> Buku Besar
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Buku Besar</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""}
            {selected && ` · Akun ${selected.code} ${selected.name}`}
            {from && ` · ${from.format("MMMM YYYY")}`}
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

      {/* Filter row */}
      <div className="mb-3.5 mt-4 flex items-center gap-2">
        <Select
          showSearch
          optionFilterProp="label"
          className="h-[34px] min-w-[260px]"
          placeholder="Pilih akun"
          value={effectiveAccountId}
          onChange={setAccountId}
          options={(accounts ?? []).map((a) => ({
            value: a.id,
            label: `${a.code} ${a.name}`,
          }))}
        />
        <DatePicker
          className="h-[34px] w-[130px]"
          value={from}
          onChange={setFrom}
          format="DD/MM/YYYY"
          allowClear={false}
        />
        <span className="text-xs text-bo-receding">–</span>
        <DatePicker
          className="h-[34px] w-[130px]"
          value={to}
          onChange={setTo}
          format="DD/MM/YYYY"
          allowClear={false}
        />
        <span className="ml-auto text-[11px] text-bo-receding">
          Saldo berjalan (running balance) dihitung kumulatif per baris jurnal
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border text-left">
              <Th className="w-[48px]">No</Th>
              <Th className="w-[90px]">Tanggal</Th>
              <Th className="w-[140px]">No. Referensi</Th>
              <Th>Keterangan</Th>
              <Th className="w-[130px]">Debit</Th>
              <Th className="w-[130px]">Kredit</Th>
              <Th className="w-[130px]">Saldo</Th>
            </tr>
          </thead>
          <tbody>
            {!effectiveAccountId || isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={7} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16">
                  <Empty description="Tidak ada mutasi pada rentang ini" />
                </td>
              </tr>
            ) : (
              <>
                <tr className="border-b border-bo-border">
                  <td />
                  <td className="px-4 py-[11px] text-xs text-bo-muted">
                    {from ? from.format("DD/MM") : "—"}
                  </td>
                  <td className="px-4 py-[11px] text-xs text-bo-receding">—</td>
                  <td className="px-4 py-[11px] text-xs text-bo-muted">Saldo Awal</td>
                  <td />
                  <td />
                  <td className="px-4 py-[11px] text-xs font-medium text-bo-body">
                    {rp(data?.opening_balance ?? 0)}
                  </td>
                </tr>
                {rows.map((r, i) => (
                  <tr key={r.journal_line_id} className="border-b border-bo-border last:border-0 hover:bg-bo-canvas/60">
                    <td className="px-4 py-[11px] text-xs text-bo-muted">{i + 1}</td>
                    <td className="px-4 py-[11px] text-xs text-bo-muted">{dayjs(r.date).format("DD/MM")}</td>
                    <td className="px-4 py-[11px] text-xs font-medium text-bo-body">{r.doc_no}</td>
                    <td className="px-4 py-[11px] text-xs text-bo-body">{r.description ?? "—"}</td>
                    <td className="px-4 py-[11px] text-xs text-bo-body">
                      {toNum(r.debit) > 0 ? rp(r.debit) : ""}
                    </td>
                    <td className="px-4 py-[11px] text-xs text-bo-body">
                      {toNum(r.credit) > 0 ? rp(r.credit) : ""}
                    </td>
                    <td className="px-4 py-[11px] text-xs font-medium text-bo-body">{rp(r.balance)}</td>
                  </tr>
                ))}
                <tr className="bg-bo-canvas/60">
                  <td />
                  <td className="px-4 py-[11px] text-xs font-semibold text-bo-ink">TOTAL</td>
                  <td />
                  <td />
                  <td className="px-4 py-[11px] text-xs font-semibold text-bo-ink">{rp(totalDebit)}</td>
                  <td className="px-4 py-[11px] text-xs font-semibold text-bo-ink">{rp(totalCredit)}</td>
                  <td />
                </tr>
              </>
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            {data && `✓ Saldo awal: ${rp(data.opening_balance)}`}
          </div>
          {data?.next_cursor && (
            <button
              onClick={() => setCursor(data.next_cursor ?? undefined)}
              disabled={isFetching}
              className={cn(
                "h-8 rounded-full border border-bo-border bg-bo-surface px-3.5 text-xs text-bo-body hover:bg-bo-canvas",
                isFetching && "opacity-50",
              )}
            >
              Muat lebih banyak
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink", className)}>
      {children}
    </th>
  );
}
