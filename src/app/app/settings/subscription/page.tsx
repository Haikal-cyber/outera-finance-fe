"use client";

import { Empty, Skeleton, message } from "antd";
import { ArrowUpRight, Check } from "lucide-react";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useSubscription } from "@/lib/hooks";
import { dateFmt, rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Breadcrumb, Card, StatusDot } from "../_components/shared";

const PLANS = [
  {
    key: "starter",
    name: "Starter",
    price: 99000,
    features: ["1 user", "100 dokumen / bulan"],
  },
  {
    key: "pro",
    name: "Pro",
    price: 299000,
    features: ["10 users", "Dokumen tanpa batas"],
  },
  {
    key: "enterprise",
    name: "Enterprise",
    price: null as number | null,
    features: ["Users unlimited", "API access", "Dedicated support"],
  },
];

export default function SubscriptionPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const sub = useSubscription();

  const plan = sub.data?.plan ?? "trial";
  const planLabel = plan.charAt(0).toUpperCase() + plan.slice(1);

  return (
    <div>
      <Breadcrumb trail="Langganan" />

      <div className="mt-1 mb-5 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Langganan &amp; Billing</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Paket &amp; penggunaan
          </div>
        </div>
        <PillButton onClick={() => message.info("Hubungi sales@outera.id untuk mengelola langganan")}>
          Kelola Langganan
        </PillButton>
      </div>

      {sub.isLoading ? (
        <Skeleton active paragraph={{ rows: 10 }} />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Current plan banner */}
          <section className="rounded-xl border border-bo-border bg-bo-canvas p-[18px]">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm font-medium text-bo-ink">{planLabel} — Paket Aktif</div>
                <div className="mt-0.5 text-[11px] text-bo-muted">
                  {sub.data?.price_monthly ? `${rp(sub.data.price_monthly)} / bulan` : "Gratis"}
                </div>
              </div>
              <StatusDot tone="success">Aktif</StatusDot>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-3">
              <div>
                <div className="text-[11px] text-bo-muted">Users</div>
                <div className="mt-0.5 text-[15px] font-medium text-bo-ink">
                  {sub.data?.users ?? 0} / {sub.data?.users_max ?? "∞"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-bo-muted">Dokumen bulan ini</div>
                <div className="mt-0.5 text-[15px] font-medium text-bo-ink">
                  {sub.data?.docs_this_month ?? 0} / {sub.data?.docs_max ?? "∞"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-bo-muted">Storage</div>
                <div className="mt-0.5 text-[15px] font-medium text-bo-ink">
                  {sub.data?.storage_gb ?? "—"} / {sub.data?.storage_max_gb ?? 10} GB
                </div>
              </div>
              <div>
                <div className="text-[11px] text-bo-muted">Next billing</div>
                <div className="mt-0.5 text-[15px] font-medium text-bo-ink">{dateFmt(sub.data?.next_billing)}</div>
              </div>
            </div>
          </section>

          {/* Plan cards */}
          <Card title="Paket Saat Ini">
            <div className="grid grid-cols-3 gap-3">
              {PLANS.map((p) => {
                const active = p.key === plan;
                return (
                  <div
                    key={p.key}
                    className={cn(
                      "rounded-xl border p-4",
                      active ? "border-bo-accent bg-bo-surface" : "border-bo-border bg-bo-canvas",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium text-bo-ink">{p.name}</div>
                      {active && <StatusDot tone="success">Aktif</StatusDot>}
                    </div>
                    <div className="mt-1 text-[11px] text-bo-muted">
                      {p.price ? `${rp(p.price)} / bulan` : "Custom"}
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-center gap-1.5 text-xs text-bo-muted">
                          <Check className="size-3 text-bo-success" /> {f}
                        </li>
                      ))}
                    </ul>
                    <button
                      className={cn(
                        "mt-4 flex h-8 w-full items-center justify-center gap-1 rounded-full text-xs font-medium",
                        active
                          ? "cursor-default bg-bo-canvas text-bo-muted"
                          : "border border-bo-strong bg-bo-surface text-bo-ink hover:bg-bo-canvas",
                      )}
                      onClick={() =>
                        !active &&
                        message.info(
                          p.key === "enterprise"
                            ? "Hubungi sales@outera.id untuk paket Enterprise"
                            : `Upgrade ke ${p.name} — hubungi sales@outera.id`,
                        )
                      }
                    >
                      {active ? "Paket Aktif" : p.key === "enterprise" ? "Hubungi Sales" : "Pilih Paket"}
                      {!active && <ArrowUpRight className="size-3" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Invoice history */}
          <Card title="Riwayat Invoice Langganan">
            {sub.data?.invoices.length ? (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-bo-border">
                    <th className="w-[48px] pb-2.5 text-left text-[11px] font-normal text-bo-muted">No</th>
                    <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Invoice</th>
                    <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Tanggal</th>
                    <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Jumlah</th>
                    <th className="pb-2.5 text-left text-[11px] font-normal text-bo-muted">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sub.data.invoices.map((inv, i) => (
                    <tr key={inv.doc_no} className="border-b border-bo-border last:border-0">
                      <td className="py-3 text-[13px] text-bo-muted">{i + 1}</td>
                      <td className="py-3 text-[13px] font-medium text-bo-ink">{inv.doc_no}</td>
                      <td className="py-3 text-xs text-bo-muted">{dateFmt(inv.date)}</td>
                      <td className="py-3 text-left text-[13px] text-bo-ink">{rp(inv.total)}</td>
                      <td className="py-3">
                        <StatusDot tone={inv.status === "paid" ? "success" : "warning"}>
                          {inv.status === "paid" ? "Paid" : inv.status}
                        </StatusDot>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Empty description="Belum ada invoice langganan" />
            )}
          </Card>

          <div className="rounded-xl border border-bo-border bg-bo-canvas px-4 py-3 text-xs text-bo-muted">
            ✓ Pembayaran langganan via transfer bank / kartu kredit
          </div>
        </div>
      )}
    </div>
  );
}
