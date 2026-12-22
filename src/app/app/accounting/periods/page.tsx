"use client";

import { useMemo, useState } from "react";
import { Empty, Modal, Popover, Select, Skeleton, message } from "antd";
import { Download, Funnel, Lock, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useAccountingPeriods, useClosePeriod, useCompanies, useReopenPeriod } from "@/lib/hooks";
import { dateFmt } from "@/lib/format";
import type { AccountingPeriod } from "@/lib/api";
import { Chip, PeriodStatusPill, PERIOD_MONTH, Th } from "../_components/shared";

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const SORT_OPTIONS = [
  { value: "desc", label: "Terbaru" },
  { value: "asc", label: "Terlama" },
];

const isClosed = (p: AccountingPeriod) => p.status !== "open";

export default function PeriodsPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const { data: periods, isLoading } = useAccountingPeriods();
  const close = useClosePeriod();
  const reopen = useReopenPeriod();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [filterOpen, setFilterOpen] = useState(false);
  const [closing, setClosing] = useState<AccountingPeriod | null>(null);
  const [reopening, setReopening] = useState<AccountingPeriod | null>(null);

  const current = useMemo(() => {
    const today = dayjs().format("YYYY-MM-DD");
    return (periods ?? []).find(
      (p) => p.status === "open" && p.start_date <= today && p.end_date >= today,
    ) ?? (periods ?? []).find((p) => p.status === "open");
  }, [periods]);

  const years = useMemo(
    () => [...new Set((periods ?? []).map((p) => dayjs(p.start_date).format("YYYY")))].sort().reverse(),
    [periods],
  );

  const rows = useMemo(() => {
    let list = periods ?? [];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          PERIOD_MONTH(p.start_date).toLowerCase().includes(q) ||
          PERIOD_MONTH(p.end_date).toLowerCase().includes(q),
      );
    }
    if (status === "open") list = list.filter((p) => p.status === "open");
    if (status === "closed") list = list.filter((p) => isClosed(p));
    if (year) list = list.filter((p) => dayjs(p.start_date).format("YYYY") === year);
    return [...list].sort((a, b) =>
      sort === "desc" ? b.start_date.localeCompare(a.start_date) : a.start_date.localeCompare(b.start_date),
    );
  }, [periods, search, status, year, sort]);

  const exportCsv = () => {
    const csv = [
      ["Periode", "Tanggal Mulai", "Tanggal Akhir", "Status", "Jurnal"].join(","),
      ...rows.map((p) =>
        [PERIOD_MONTH(p.start_date), dateFmt(p.start_date), dateFmt(p.end_date), isClosed(p) ? "Closed" : "Open", String(p.journal_count ?? 0)].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `periode-akuntansi-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doClose = async () => {
    if (!closing) return;
    try {
      await close.mutateAsync(closing.id);
      message.success(`Periode ${PERIOD_MONTH(closing.start_date)} ditutup`);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menutup periode");
    } finally {
      setClosing(null);
    }
  };

  const doReopen = async () => {
    if (!reopening) return;
    try {
      await reopen.mutateAsync(reopening.id);
      message.success(`Periode ${PERIOD_MONTH(reopening.start_date)} dibuka ulang`);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal membuka periode");
    } finally {
      setReopening(null);
    }
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Accounting <span className="mx-1 text-bo-receding">/</span> Periode
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Periode Akuntansi</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Mengelola periode open/closed
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Popover
            open={filterOpen}
            onOpenChange={setFilterOpen}
            trigger="click"
            placement="bottomRight"
            content={
              <div className="w-56 p-1">
                <div className="mb-1 text-[11px] text-bo-muted">Urutkan</div>
                <Select className="w-full" value={sort} onChange={setSort} options={SORT_OPTIONS} />
              </div>
            }
          >
            <PillButton icon={<Funnel className="size-[13px]" />}>Filter</PillButton>
          </Popover>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Lock className="size-[13px]" />}
            disabled={!current}
            onClick={() => current && setClosing(current)}
          >
            Tutup Periode
          </PillButton>
        </div>
      </div>

      {/* Banner periode berjalan */}
      {current && (
        <div className="mb-3 mt-4 flex items-center justify-between rounded-xl border border-bo-border bg-bo-surface px-4 py-3">
          <div>
            <div className="text-[13px] font-medium text-bo-ink">Periode berjalan</div>
            <div className="mt-0.5 text-[11px] text-bo-muted">
              {PERIOD_MONTH(current.start_date)} · {dateFmt(current.start_date)} – {dateFmt(current.end_date)} ·{" "}
              {current.journal_count ?? 0} jurnal
            </div>
          </div>
          <PeriodStatusPill status="open" />
        </div>
      )}

      {/* Filter chips */}
      <div className="mb-3 flex items-center gap-2">
        <div className="relative w-[260px]">
          <Search className="absolute left-3 top-1/2 size-[13px] -translate-y-1/2 text-bo-receding" />
          <input
            className="h-[34px] w-full rounded-lg border border-bo-border bg-bo-surface pl-9 pr-3 text-xs text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            placeholder="Cari periode…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Chip>
          <span className="text-xs text-bo-ink">Status:</span>
          <Select variant="borderless" className="min-w-[80px]" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
          {status && (
            <button onClick={() => setStatus("")} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
        <Chip>
          <span className="text-xs text-bo-ink">Tahun:</span>
          <Select
            variant="borderless"
            className="min-w-[80px]"
            value={year}
            onChange={setYear}
            options={[{ value: "", label: "Semua" }, ...years.map((y) => ({ value: y, label: y }))]}
          />
          {year && (
            <button onClick={() => setYear("")} className="text-bo-receding hover:text-bo-ink">
              <X className="size-3" />
            </button>
          )}
        </Chip>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border text-left">
              <Th className="w-[48px]">No</Th>
              <Th>Periode</Th>
              <Th className="w-[130px]">Tanggal Mulai</Th>
              <Th className="w-[130px]">Tanggal Akhir</Th>
              <Th className="w-[110px]">Status</Th>
              <Th className="w-[90px]">Jurnal</Th>
              <Th className="w-[120px]">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={7} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "60%" }} />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16">
                  <Empty description="Belum ada periode yang cocok" />
                </td>
              </tr>
            ) : (
              rows.map((p, i) => (
                <tr key={p.id} className="border-b border-bo-border last:border-0 hover:bg-bo-canvas/60">
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{i + 1}</td>
                  <td className="px-4 py-[11px] text-[13px] font-medium text-bo-body">
                    {PERIOD_MONTH(p.start_date)}
                  </td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(p.start_date)}</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(p.end_date)}</td>
                  <td className="px-4 py-[11px]">
                    <PeriodStatusPill status={p.status} />
                  </td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-body">{p.journal_count ?? 0}</td>
                  <td className="px-4 py-[11px]">
                    {isClosed(p) ? (
                      <button
                        onClick={() => setReopening(p)}
                        className="text-xs font-medium text-bo-accent hover:underline"
                      >
                        Buka Ulang
                      </button>
                    ) : (
                      <button
                        onClick={() => setClosing(p)}
                        className="text-xs font-medium text-bo-body hover:text-bo-danger hover:underline"
                      >
                        Tutup
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="border-t border-bo-border px-4 py-3 text-xs text-bo-muted">
          {current
            ? `✓ Periode berjalan: ${PERIOD_MONTH(current.start_date)} · Total ${rows.length} periode`
            : `Total ${rows.length} periode`}
        </div>
      </div>

      <Modal
        open={Boolean(closing)}
        onCancel={() => setClosing(null)}
        onOk={doClose}
        okText="Tutup Periode"
        okButtonProps={{ danger: true }}
        cancelText="Batal"
        confirmLoading={close.isPending}
        title="Tutup Periode"
        width={400}
      >
        <p className="pt-2 text-[13px] text-bo-body">
          Periode <b>{closing ? PERIOD_MONTH(closing.start_date) : ""}</b> akan ditutup — jurnal baru
          tidak bisa diposting ke tanggal dalam periode ini. Lanjutkan?
        </p>
      </Modal>

      <Modal
        open={Boolean(reopening)}
        onCancel={() => setReopening(null)}
        onOk={doReopen}
        okText="Buka Ulang"
        cancelText="Batal"
        confirmLoading={reopen.isPending}
        title="Buka Ulang Periode"
        width={400}
      >
        <p className="pt-2 text-[13px] text-bo-body">
          Periode <b>{reopening ? PERIOD_MONTH(reopening.start_date) : ""}</b> akan dibuka ulang untuk
          posting jurnal. Lanjutkan?
        </p>
      </Modal>
    </div>
  );
}

