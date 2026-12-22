"use client";

import { use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Select, Skeleton } from "antd";
import { ArrowLeft, Download, FileText, Pencil, Printer, Send } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useContact, useCustomerStatement } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts[0] && /^[A-Z]{1,3}\.?$/i.test(parts[0])) return parts[0].replace(".", "").toUpperCase().slice(0, 3);
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

/** Quarter options: current + previous year. Value "q:YYYY:Q". */
function quarterOptions() {
  const opts: { value: string; label: string }[] = [];
  const year = dayjs().year();
  for (const y of [year, year - 1]) {
    for (let q = 4; q >= 1; q--) {
      opts.push({ value: `q:${y}:${q}`, label: `Q${q} ${y}` });
    }
  }
  return [{ value: "", label: "Tahun berjalan" }, ...opts];
}

export default function CustomerStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [period, setPeriod] = useState("");

  const range = useMemo(() => {
    if (!period) {
      return { from: `${dayjs().year()}-01-01`, to: dayjs().format("YYYY-MM-DD") };
    }
    const [, y, q] = period.split(":");
    const startMonth = (Number(q) - 1) * 3;
    const start = dayjs(`${y}-01-01`).month(startMonth).startOf("month");
    return { from: start.format("YYYY-MM-DD"), to: start.add(2, "month").endOf("month").format("YYYY-MM-DD") };
  }, [period]);

  const { data: c } = useContact(id);
  const { data: s, isLoading } = useCustomerStatement(id, range.from, range.to);

  const rangeLabel = `${dayjs(range.from).format("D MMM")} – ${dayjs(range.to).format("D MMM YYYY")}`;
  const agingDate = dayjs().format("DD/MM/YYYY");

  const sendStatement = () => {
    if (!c?.email) return;
    const subject = encodeURIComponent(`Kartu Piutang ${c.name} — ${rangeLabel}`);
    const body = encodeURIComponent(
      `Yth. ${c.pic_name ?? c.name},\n\nBerikut kami lampirkan kartu piutang periode ${rangeLabel}.\nSaldo akhir: ${rp(s?.closing_balance ?? 0)}.\n\nTerima kasih.`,
    );
    window.location.href = `mailto:${c.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs text-bo-muted">
        <button
          onClick={() => router.push(`/app/sales/customers/${id}`)}
          className="text-bo-muted hover:text-bo-ink"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-3.5" />
        </button>
        <button onClick={() => router.push("/app/sales/customers")} className="hover:text-bo-ink">
          Pelanggan
        </button>
        <span className="text-bo-receding">/</span>
        <button onClick={() => router.push(`/app/sales/customers/${id}`)} className="hover:text-bo-ink">
          {c?.name ?? "…"}
        </button>
        <span className="text-bo-receding">/</span>
        <span className="text-bo-ink">Kartu Piutang</span>
      </div>

      {/* Header card */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-bo-border bg-bo-surface px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-bo-sand text-xs font-medium text-bo-muted">
            {initials(c?.name ?? "…")}
          </span>
          <h1 className="font-display text-xl font-semibold text-bo-ink">{c?.name ?? "…"}</h1>
          {c && (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                c.is_active === false ? "bg-bo-canvas text-bo-muted" : "bg-[#e6f4ea] text-[#2f9e44]",
              )}
            >
              {c.is_active === false ? "Nonaktif" : "Aktif"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Pencil className="size-[13px]" />} onClick={() => router.push(`/app/sales/customers/${id}/edit`)}>
            Edit
          </PillButton>
          <PillButton
            variant="accent"
            icon={<FileText className="size-[13px]" />}
            onClick={() => router.push(`/app/sales/invoices/new?customer_id=${id}`)}
          >
            Buat Invoice
          </PillButton>
        </div>
      </div>

      {/* Period + actions */}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
            <span>Periode:</span>
            <Select
              variant="borderless"
              className="min-w-[110px]"
              value={period}
              onChange={setPeriod}
              options={quarterOptions()}
            />
          </div>
          <span className="text-xs text-bo-muted">{rangeLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Printer className="size-[13px]" />} onClick={() => window.print()}>
            Cetak
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={() => window.print()}>
            PDF
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Send className="size-[13px]" />}
            onClick={sendStatement}
            disabled={!c?.email}
          >
            Kirim Statement
          </PillButton>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-3 grid grid-cols-4 gap-3">
        <BigStat label="Saldo Awal" value={rp(s?.opening_balance ?? 0)} />
        <BigStat label="Ditagihkan" value={rp(s?.billed ?? 0)} />
        <BigStat label="Diterima" value={rp(s?.received ?? 0)} />
        <BigStat label="Saldo Piutang" value={rp(s?.closing_balance ?? 0)} accent />
      </div>

      {/* Ledger table */}
      <div className="mt-3 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border text-left">
              <Th className="w-[40px]">No</Th>
              <Th className="w-[90px]">Tanggal</Th>
              <Th className="w-[140px]">Dokumen</Th>
              <Th>Keterangan</Th>
              <Th className="w-[120px] text-left">Debit</Th>
              <Th className="w-[120px] text-left">Kredit</Th>
              <Th className="w-[120px] text-left">Saldo</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-bo-border last:border-0">
                  <td colSpan={7} className="px-4 py-3">
                    <Skeleton active paragraph={false} title={{ width: "70%" }} />
                  </td>
                </tr>
              ))
            ) : !s ? (
              <tr>
                <td colSpan={7} className="py-16">
                  <Empty description="Tidak ada data" />
                </td>
              </tr>
            ) : (
              <>
                <tr className="border-b border-bo-border">
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">1</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(range.from)}</td>
                  <td className="px-4 py-[11px] text-[13px] font-medium text-bo-ink">SALDO</td>
                  <td className="px-4 py-[11px] text-[13px] text-bo-muted">Saldo awal periode</td>
                  <td className="px-4 py-[11px] text-left text-[13px] text-bo-receding">—</td>
                  <td className="px-4 py-[11px] text-left text-[13px] text-bo-receding">—</td>
                  <td className="px-4 py-[11px] text-left text-[13px] font-medium text-bo-ink">
                    {rp(s.opening_balance)}
                  </td>
                </tr>
                {s.transactions.map((t, i) => (
                  <tr key={`${t.doc}-${i}`} className="border-b border-bo-border last:border-0">
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{i + 2}</td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{dateFmt(t.date)}</td>
                    <td className="px-4 py-[11px] text-[13px]">
                      {t.doc_id ? (
                        <button
                          onClick={() =>
                            router.push(
                              t.kind === "invoice"
                                ? `/app/sales/invoices/${t.doc_id}`
                                : `/app/sales/payments/${t.doc_id}`,
                            )
                          }
                          className={cn(
                            "font-medium hover:underline",
                            t.kind === "invoice" ? "text-bo-accent" : "text-bo-success",
                          )}
                        >
                          {t.doc}
                        </button>
                      ) : (
                        <span className="font-medium text-bo-ink">{t.doc}</span>
                      )}
                    </td>
                    <td className="px-4 py-[11px] text-[13px] text-bo-muted">{t.note}</td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-ink">
                      {Number(t.debit) > 0 ? rp(t.debit) : <span className="text-bo-receding">—</span>}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] text-bo-ink">
                      {Number(t.credit) > 0 ? rp(t.credit) : <span className="text-bo-receding">—</span>}
                    </td>
                    <td className="px-4 py-[11px] text-left text-[13px] font-medium text-bo-ink">
                      {rp(t.balance)}
                    </td>
                  </tr>
                ))}
                <tr className="border-t border-bo-border bg-bo-canvas/40">
                  <td colSpan={6} className="px-4 py-[11px] text-left text-[13px] font-medium text-bo-ink">
                    Saldo akhir · {dayjs(range.to).format("DD/MM/YYYY")}
                  </td>
                  <td className="px-4 py-[11px] text-left text-[13px] font-semibold text-bo-accent">
                    {rp(s.closing_balance)}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Aging strip */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-bo-border bg-bo-surface px-4 py-3">
        <span className="text-xs font-medium text-bo-ink">Umur piutang per {agingDate}</span>
        <div className="flex items-center gap-6 text-xs">
          <span className="text-bo-muted">
            Belum jatuh tempo <span className="ml-1 font-medium text-bo-ink">{rp(s?.aging.current ?? 0)}</span>
          </span>
          <span className="text-bo-muted">
            1–30 hari <span className="ml-1 font-medium text-bo-warning">{rp(s?.aging.b1_30 ?? 0)}</span>
          </span>
          <span className="text-bo-muted">
            31–60 hari <span className="ml-1 font-medium text-bo-ink">{rp(s?.aging.b31_60 ?? 0)}</span>
          </span>
          <span className="text-bo-muted">
            &gt; 60 hari <span className="ml-1 font-medium text-bo-ink">{rp(s?.aging.over60 ?? 0)}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function BigStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-[10px] border border-bo-border bg-bo-surface px-4 py-3">
      <div className="text-[11px] text-bo-muted">{label}</div>
      <div className={cn("mt-1 text-base font-semibold", accent ? "text-bo-accent" : "text-bo-ink")}>{value}</div>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink",
        className,
      )}
    >
      {children}
    </th>
  );
}
