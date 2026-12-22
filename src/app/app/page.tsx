"use client";

import { Skeleton } from "antd";
import { ArrowRight, FileText, Plus } from "lucide-react";
import Link from "next/link";
import { Metric, Panel, StatusBadge } from "@/components/app-ui";
import { dateFmt, rp } from "@/lib/format";
import { useDashboardSummary } from "@/lib/hooks";

export default function DashboardPage() {
  const { data, isLoading } = useDashboardSummary();

  const cashTotal = (data?.cash_accounts ?? []).reduce((a, c) => a + Number(c.balance || 0), 0);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-bo-muted">Ringkasan posisi keuangan perusahaan.</p>
        </div>
        <Link
          href="/app/sales/invoices"
          className="inline-flex items-center gap-1.5 rounded-lg bg-bo-accent px-3.5 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus size={15} /> Buat Invoice
        </Link>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Metric label="Piutang Berjalan" value={rp(data?.ar_outstanding)} loading={isLoading} />
        <Metric label="Hutang Berjalan" value={rp(data?.ap_outstanding)} loading={isLoading} />
        <Metric
          label="Total Kas & Bank"
          value={rp(cashTotal)}
          hint={`${data?.cash_accounts.length ?? 0} akun aktif`}
          loading={isLoading}
        />
      </div>

      {/* Kas per akun */}
      {(isLoading || (data?.cash_accounts.length ?? 0) > 0) && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {isLoading
            ? [0, 1].map((i) => <Skeleton key={i} active paragraph={{ rows: 1 }} />)
            : data?.cash_accounts.map((c) => (
                <div key={c.id} className="rounded-xl border border-bo-border bg-bo-surface p-4">
                  <div className="text-xs text-bo-muted">{c.name}</div>
                  <div className="mt-1 text-base font-semibold text-bo-ink">{rp(c.balance)}</div>
                  <div className="mt-0.5 text-[11px] text-bo-receding">{c.type}</div>
                </div>
              ))}
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Piutang jatuh tempo */}
        <Panel title="Piutang Jatuh Tempo" subtitle="7 hari ke depan" actions={
          <Link href="/app/reports/ar-aging" className="inline-flex items-center gap-1 text-xs font-medium text-bo-accent">
            Umur Piutang <ArrowRight size={12} />
          </Link>
        }>
          {isLoading ? (
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          ) : data?.ar_due_soon.length ? (
            <ul className="divide-y divide-bo-border">
              {data.ar_due_soon.map((r) => (
                <li key={r.doc_no} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <div className="font-medium text-bo-ink">{r.doc_no}</div>
                    <div className="text-xs text-bo-muted">{r.contact}</div>
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-bo-ink">{rp(r.outstanding)}</div>
                    <div className="text-xs text-bo-receding">{dateFmt(r.due_date)}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-bo-muted">Tidak ada piutang jatuh tempo.</p>
          )}
        </Panel>

        {/* Hutang jatuh tempo */}
        <Panel title="Hutang Jatuh Tempo" subtitle="7 hari ke depan" actions={
          <Link href="/app/reports/ap-aging" className="inline-flex items-center gap-1 text-xs font-medium text-bo-accent">
            Umur Hutang <ArrowRight size={12} />
          </Link>
        }>
          {isLoading ? (
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          ) : data?.ap_due_soon.length ? (
            <ul className="divide-y divide-bo-border">
              {data.ap_due_soon.map((r) => (
                <li key={r.doc_no} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <div className="font-medium text-bo-ink">{r.doc_no}</div>
                    <div className="text-xs text-bo-muted">{r.contact}</div>
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-bo-ink">{rp(r.outstanding)}</div>
                    <div className="text-xs text-bo-receding">{dateFmt(r.due_date)}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-bo-muted">Tidak ada hutang jatuh tempo.</p>
          )}
        </Panel>
      </div>

      {/* Invoice terbaru */}
      <Panel
        className="mt-4"
        title="Invoice Terbaru"
        actions={
          <Link href="/app/sales/invoices" className="inline-flex items-center gap-1 text-xs font-medium text-bo-accent">
            Semua Invoice <ArrowRight size={12} />
          </Link>
        }
      >
        {isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} title={false} />
        ) : data?.recent_invoices.length ? (
          <ul className="divide-y divide-bo-border">
            {data.recent_invoices.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2.5 text-sm">
                <FileText size={16} className="text-bo-receding" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-bo-ink">{i.doc_no}</div>
                  <div className="text-xs text-bo-muted">
                    {i.customer} · {dateFmt(i.invoice_date)}
                  </div>
                </div>
                <div className="font-medium text-bo-ink">{rp(i.total)}</div>
                <StatusBadge status={i.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-bo-muted">Belum ada invoice.</p>
        )}
      </Panel>
    </div>
  );
}
