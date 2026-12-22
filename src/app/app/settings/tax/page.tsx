"use client";

import { useEffect, useState } from "react";
import { InputNumber, Select, Skeleton, message } from "antd";
import { CheckCircle2, Plug } from "lucide-react";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { useCompanies, useTaxConfig, useUpdateTaxConfig } from "@/lib/hooks";
import { toNum } from "@/lib/format";
import { Breadcrumb, Card, RailNote, ToggleRow } from "../_components/shared";

export default function TaxConfigPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const config = useTaxConfig();
  const update = useUpdateTaxConfig();

  const [form, setForm] = useState({
    pkp_status: true,
    ppn_rate: 11,
    ppn_lm_rate: 0,
    ppn_self_borne: false,
    pph23_rate: 2,
    pph42_rate: 0.5,
    pph21_threshold: 54000000,
    efaktur_npwp: "",
    faktur_series: "",
    spt_due_day: 15,
    efaktur_integration: "",
  });

  useEffect(() => {
    if (!config.data) return;
    const c = config.data;
    setForm({
      pkp_status: c.pkp_status ?? true,
      ppn_rate: toNum(c.ppn_rate),
      ppn_lm_rate: toNum(c.ppn_lm_rate),
      ppn_self_borne: c.ppn_self_borne ?? false,
      pph23_rate: toNum(c.pph23_rate),
      pph42_rate: toNum(c.pph42_rate),
      pph21_threshold: toNum(c.pph21_threshold),
      efaktur_npwp: c.efaktur_npwp ?? "",
      faktur_series: c.faktur_series ?? "",
      spt_due_day: c.spt_due_day ?? 15,
      efaktur_integration: c.efaktur_integration ?? "",
    });
  }, [config.data]);

  const set = (k: keyof typeof form) => (v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    try {
      await update.mutateAsync({
        ...form,
        ppn_rate: Number(form.ppn_rate),
        ppn_lm_rate: Number(form.ppn_lm_rate),
        pph23_rate: Number(form.pph23_rate),
        pph42_rate: Number(form.pph42_rate),
        pph21_threshold: Number(form.pph21_threshold),
        spt_due_day: Number(form.spt_due_day),
        efaktur_npwp: form.efaktur_npwp || undefined,
        faktur_series: form.faktur_series || undefined,
        efaktur_integration: form.efaktur_integration || undefined,
      });
      message.success("Konfigurasi pajak disimpan");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan konfigurasi");
    }
  };

  if (config.isLoading) {
    return <Skeleton active paragraph={{ rows: 10 }} />;
  }

  return (
    <div>
      <Breadcrumb trail="Konfigurasi Pajak" />

      <div className="mt-1 mb-5 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Konfigurasi Pajak</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Tarif &amp; pelaporan pajak Indonesia
          </div>
        </div>
        <PillButton variant="accent" onClick={save} disabled={update.isPending}>
          {update.isPending ? "Menyimpan…" : "Simpan Konfigurasi"}
        </PillButton>
      </div>

      <div className="grid grid-cols-[1fr_340px] items-start gap-4">
        <div className="flex flex-col gap-4">
          <Card title="PPN">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>Status PKP</FieldLabel>
                <Select
                  className="w-full"
                  value={form.pkp_status}
                  onChange={set("pkp_status")}
                  options={[
                    { value: true, label: "Ya — PKP" },
                    { value: false, label: "Non-PKP" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Tarif PPN (%)</FieldLabel>
                <InputNumber className="w-full" min={0} max={100} value={form.ppn_rate} onChange={(v) => set("ppn_rate")(v ?? 11)} />
              </div>
              <div>
                <FieldLabel>Tarif PPN LM (%)</FieldLabel>
                <InputNumber className="w-full" min={0} max={100} value={form.ppn_lm_rate} onChange={(v) => set("ppn_lm_rate")(v ?? 0)} />
              </div>
              <ToggleRow
                label="PPN ditanggung sendiri"
                note="Dipungut sendiri, tidak ditagih ke pembeli"
                checked={form.ppn_self_borne}
                onChange={set("ppn_self_borne")}
              />
            </div>
          </Card>

          <Card title="PPh">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>Tarif PPh 23 (%)</FieldLabel>
                <InputNumber className="w-full" min={0} max={100} value={form.pph23_rate} onChange={(v) => set("pph23_rate")(v ?? 2)} />
              </div>
              <div>
                <FieldLabel>Tarif PPh 4(2) Final (%)</FieldLabel>
                <InputNumber className="w-full" min={0} max={100} step={0.1} value={form.pph42_rate} onChange={(v) => set("pph42_rate")(v ?? 0.5)} />
              </div>
              <div className="col-span-2">
                <FieldLabel>Ambang Batas PPh 21 (PTKP tahunan)</FieldLabel>
                <InputNumber
                  className="w-full"
                  min={0}
                  formatter={(v) => `Rp ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                  parser={(v) => Number(v?.replace(/[^\d]/g, "") ?? 0)}
                  value={form.pph21_threshold}
                  onChange={(v) => set("pph21_threshold")(v ?? 54000000)}
                />
              </div>
            </div>
          </Card>

          <Card title="e-Faktur &amp; Pelaporan">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>NPWP Pemotong</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="01.234.567.8-901.000"
                  value={form.efaktur_npwp}
                  onChange={(e) => set("efaktur_npwp")(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Seri Faktur Pajak</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="010.000-25"
                  value={form.faktur_series}
                  onChange={(e) => set("faktur_series")(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Jatuh Tempo SPT</FieldLabel>
                <Select
                  className="w-full"
                  value={form.spt_due_day}
                  onChange={set("spt_due_day")}
                  options={[
                    { value: 15, label: "Tanggal 15" },
                    { value: 20, label: "Tanggal 20" },
                    { value: 31, label: "Akhir bulan" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Integrasi e-Faktur</FieldLabel>
                <div className="flex h-[38px] items-center justify-between rounded-lg border border-bo-border bg-bo-canvas px-3">
                  <span className="flex items-center gap-1.5 text-[13px] text-bo-ink">
                    <Plug className="size-3.5 text-bo-muted" />
                    {form.efaktur_integration ? "Coretax / DJP" : "Belum diatur"}
                  </span>
                  {form.efaktur_integration ? (
                    <span className="flex items-center gap-1 text-[11px] text-bo-success">
                      <CheckCircle2 className="size-3.5" /> Tersambung
                    </span>
                  ) : (
                    <button
                      className="text-[11px] font-medium text-bo-info"
                      onClick={() => set("efaktur_integration")("coretax")}
                    >
                      Hubungkan
                    </button>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-3">
          <RailNote title="Info">
            <ul className="list-inside list-disc space-y-1.5">
              <li>Tarif PPN standar Indonesia saat ini 11%.</li>
              <li>PPh 4(2) 0,5% berlaku untuk UMKM dengan omzet &lt; Rp 4,8 M/tahun.</li>
              <li>Seri faktur pajak didapat dari DJP melalui e-Nofa.</li>
              <li>SPT Masa PPN wajib dilaporkan paling lambat akhir bulan berikutnya.</li>
            </ul>
          </RailNote>
        </div>
      </div>
    </div>
  );
}
