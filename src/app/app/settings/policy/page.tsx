"use client";

import { useEffect, useState } from "react";
import { InputNumber, Select, Skeleton, message } from "antd";
import { AlertTriangle } from "lucide-react";
import { FieldLabel, PillButton } from "@/components/app-ui";
import { useAccountingPolicy, useCompanies, useUpdateAccountingPolicy } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { Breadcrumb, Card, RailNote, ToggleRow } from "../_components/shared";

export default function AccountingPolicyPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const policy = useAccountingPolicy();
  const update = useUpdateAccountingPolicy();

  const [form, setForm] = useState({
    basis: "accrual",
    fiscal_year_start: 1,
    week_start: "monday",
    auto_post_invoice: true,
    allow_negative_stock: false,
    partial_allocation: true,
    reversal_approval: false,
    inventory_method: "WAVG",
    cogs_at: "delivery",
    ppn_default: 11,
    ppn_self_borne: false,
  });

  useEffect(() => {
    if (!policy.data) return;
    const p = policy.data;
    setForm({
      basis: p.basis ?? "accrual",
      fiscal_year_start: p.fiscal_year_start ?? 1,
      week_start: p.week_start ?? "monday",
      auto_post_invoice: p.auto_post_invoice ?? true,
      allow_negative_stock: p.allow_negative_stock ?? false,
      partial_allocation: p.partial_allocation ?? true,
      reversal_approval: p.reversal_approval ?? false,
      inventory_method: p.inventory_method ?? "WAVG",
      cogs_at: p.cogs_at ?? "delivery",
      ppn_default: toNum(p.ppn_default) || 11,
      ppn_self_borne: p.ppn_self_borne ?? false,
    });
  }, [policy.data]);

  const set = (k: keyof typeof form) => (v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    try {
      await update.mutateAsync({ ...form, ppn_default: Number(form.ppn_default) });
      message.success("Kebijakan akuntansi disimpan");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan kebijakan");
    }
  };

  const locked = policy.data?.locked_after_tx ?? false;

  if (policy.isLoading) {
    return <Skeleton active paragraph={{ rows: 10 }} />;
  }

  return (
    <div>
      <Breadcrumb trail="Kebijakan Akuntansi" />

      <div className="mt-1 mb-5 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Kebijakan Akuntansi</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Aturan posting &amp; pengakuan
          </div>
        </div>
        <div className="flex items-center gap-2">
          {locked && <span className="text-xs text-bo-warning">Terkunci — sudah ada transaksi</span>}
          <PillButton variant="accent" onClick={save} disabled={update.isPending || locked}>
            {update.isPending ? "Menyimpan…" : "Simpan Kebijakan"}
          </PillButton>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_340px] items-start gap-4">
        <div className="flex flex-col gap-4">
          <Card title="Prinsip Dasar">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>Basis Akuntansi</FieldLabel>
                <Select
                  className="w-full"
                  value={form.basis}
                  onChange={set("basis")}
                  options={[
                    { value: "accrual", label: "Akrual" },
                    { value: "cash", label: "Kas" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Tahun Buku Dimulai</FieldLabel>
                <Select
                  className="w-full"
                  value={form.fiscal_year_start}
                  onChange={set("fiscal_year_start")}
                  options={[
                    { value: 1, label: "Januari" },
                    { value: 4, label: "April" },
                    { value: 7, label: "Juli" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Hari Mulai Minggu</FieldLabel>
                <Select
                  className="w-full"
                  value={form.week_start}
                  onChange={set("week_start")}
                  options={[
                    { value: "monday", label: "Senin" },
                    { value: "sunday", label: "Minggu" },
                  ]}
                />
              </div>
            </div>
          </Card>

          <Card title="Pengakuan &amp; Posting">
            <div className="divide-y divide-bo-border">
              <ToggleRow
                label="Auto-posting jurnal saat invoice diterbitkan"
                note="Journal entry dibuat otomatis — tidak perlu posting manual"
                checked={form.auto_post_invoice}
                onChange={set("auto_post_invoice")}
              />
              <ToggleRow
                label="Izinkan stok negatif"
                note="Disarankan OFF — stok negatif merusak perhitungan HPP"
                checked={form.allow_negative_stock}
                onChange={set("allow_negative_stock")}
              />
              <ToggleRow
                label="Izinkan alokasi pembayaran parsial"
                note="Pembayaran boleh lebih kecil dari total invoice"
                checked={form.partial_allocation}
                onChange={set("partial_allocation")}
              />
              <ToggleRow
                label="Reversal jurnal butuh approval"
                note="Jurnal pembalik masuk antrean persetujuan admin"
                checked={form.reversal_approval}
                onChange={set("reversal_approval")}
              />
            </div>
          </Card>

          <Card title="Persediaan">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>Metode Cost</FieldLabel>
                <Select
                  className="w-full"
                  value={form.inventory_method}
                  onChange={set("inventory_method")}
                  options={[
                    { value: "WAVG", label: "Moving Average (WAVG)" },
                    { value: "FIFO", label: "FIFO" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Hitung HPP saat</FieldLabel>
                <Select
                  className="w-full"
                  value={form.cogs_at}
                  onChange={set("cogs_at")}
                  options={[
                    { value: "delivery", label: "Pengiriman" },
                    { value: "invoice", label: "Invoice" },
                  ]}
                />
              </div>
            </div>
          </Card>

          <Card title="Pajak">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>PPN Default (%)</FieldLabel>
                <InputNumber
                  className="w-full"
                  min={0}
                  max={100}
                  value={form.ppn_default}
                  onChange={(v) => set("ppn_default")(v ?? 11)}
                />
              </div>
              <ToggleRow
                label="PPN ditanggung sendiri"
                note="Untuk penjualan ke instansi pemerintah"
                checked={form.ppn_self_borne}
                onChange={set("ppn_self_borne")}
              />
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-3">
          <RailNote title="Catatan">
            Kebijakan ini mengatur cara sistem membuat jurnal otomatis dari transaksi. Basis akrual mengakui
            pendapatan/beban saat terjadi; basis kas saat uang berpindah.
          </RailNote>
          <div className="rounded-xl border border-bo-warning/40 bg-[#fef9ec] p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-bo-warning" />
              <div className="text-xs leading-relaxed text-bo-muted">
                Perubahan kebijakan <span className="font-medium text-bo-ink">tidak berlaku surut</span> — jurnal
                yang sudah diposting tidak berubah. Sesuaikan periode sebelum menutup buku.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
