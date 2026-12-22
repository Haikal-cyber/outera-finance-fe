"use client";

import { useEffect, useState } from "react";
import { Input, Select, Skeleton, message } from "antd";
import { Building2 } from "lucide-react";
import dayjs from "dayjs";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { useCompanies, useCompany, useMe, useUpdateCompany } from "@/lib/hooks";
import { dateTime } from "@/lib/format";
import { Breadcrumb, Card, RailNote } from "./_components/shared";

export default function CompanySettingsPage() {
  const companies = useCompanies();
  const me = useMe();
  const companyId = companies.data?.current ?? null;
  const company = useCompany(companyId);
  const update = useUpdateCompany(companyId);

  const [form, setForm] = useState({
    name: "",
    npwp: "",
    nib: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    logo_url: "",
    fiscal_year_start: 1,
    base_currency: "IDR",
    date_format: "DD/MM/YYYY",
    number_format: "id-ID",
  });

  useEffect(() => {
    if (!company.data) return;
    const c = company.data;
    setForm({
      name: c.name ?? "",
      npwp: c.npwp ?? "",
      nib: c.nib ?? "",
      address: c.address ?? "",
      phone: c.phone ?? "",
      email: c.email ?? "",
      website: c.website ?? "",
      logo_url: c.logo_url ?? "",
      fiscal_year_start: c.fiscal_year_start ?? 1,
      base_currency: c.base_currency ?? "IDR",
      date_format: c.date_format ?? "DD/MM/YYYY",
      number_format: c.number_format ?? "id-ID",
    });
  }, [company.data]);

  const set = (k: keyof typeof form) => (v: string | number) =>
    setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) {
      message.warning("Nama perusahaan wajib diisi");
      return;
    }
    try {
      await update.mutateAsync({
        name: form.name.trim(),
        npwp: form.npwp || undefined,
        nib: form.nib || undefined,
        address: form.address || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        website: form.website || undefined,
        logo_url: form.logo_url || undefined,
        fiscal_year_start: form.fiscal_year_start,
        base_currency: form.base_currency,
        date_format: form.date_format,
        number_format: form.number_format,
      });
      message.success("Pengaturan perusahaan disimpan");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  };

  if (company.isLoading) {
    return (
      <div>
        <Skeleton active paragraph={{ rows: 10 }} />
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb trail="Perusahaan" />

      <div className="mt-1 mb-5 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Pengaturan Perusahaan</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {company.data?.name} · Profil legal &amp; preferensi tampilan
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton onClick={() => company.refetch()}>Batal</PillButton>
          <PillButton variant="accent" onClick={save} disabled={update.isPending}>
            {update.isPending ? "Menyimpan…" : "Simpan Perubahan"}
          </PillButton>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_340px] items-start gap-4">
        <div className="flex flex-col gap-4">
          <Card title="Profil Perusahaan">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel required>Nama Perusahaan</FieldLabel>
                <input className={inputCls} value={form.name} onChange={(e) => set("name")(e.target.value)} />
              </div>
              <div>
                <FieldLabel>NPWP</FieldLabel>
                <input className={inputCls} placeholder="01.234.567.8-901.000" value={form.npwp} onChange={(e) => set("npwp")(e.target.value)} />
              </div>
              <div>
                <FieldLabel>NIB</FieldLabel>
                <input className={inputCls} placeholder="Nomor Induk Berusaha" value={form.nib} onChange={(e) => set("nib")(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Telepon</FieldLabel>
                <input className={inputCls} placeholder="021-xxxxxxx" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
              </div>
              <div className="col-span-2">
                <FieldLabel>Alamat</FieldLabel>
                <Input.TextArea
                  rows={2}
                  value={form.address}
                  onChange={(e) => set("address")(e.target.value)}
                  placeholder="Alamat lengkap perusahaan"
                />
              </div>
              <div>
                <FieldLabel>Email</FieldLabel>
                <input className={inputCls} type="email" placeholder="info@perusahaan.co.id" value={form.email} onChange={(e) => set("email")(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Website</FieldLabel>
                <input className={inputCls} placeholder="https://…" value={form.website} onChange={(e) => set("website")(e.target.value)} />
              </div>
              <div className="col-span-2">
                <FieldLabel>Logo URL</FieldLabel>
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-bo-border bg-bo-canvas">
                    {form.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.logo_url} alt="Logo" className="size-10 rounded-md object-contain" />
                    ) : (
                      <Building2 className="size-5 text-bo-receding" />
                    )}
                  </div>
                  <input className={inputCls} placeholder="https://…/logo.png" value={form.logo_url} onChange={(e) => set("logo_url")(e.target.value)} />
                </div>
              </div>
            </div>
          </Card>

          <Card title="Preferensi">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <FieldLabel>Tahun Buku Dimulai</FieldLabel>
                <Select
                  className="w-full"
                  value={form.fiscal_year_start}
                  onChange={(v) => set("fiscal_year_start")(v)}
                  options={Array.from({ length: 12 }, (_, i) => ({
                    value: i + 1,
                    label: dayjs().month(i).format("MMMM"),
                  }))}
                />
              </div>
              <div>
                <FieldLabel>Mata Uang Dasar</FieldLabel>
                <Select
                  className="w-full"
                  value={form.base_currency}
                  onChange={(v) => set("base_currency")(v)}
                  options={[
                    { value: "IDR", label: "IDR — Rupiah" },
                    { value: "USD", label: "USD — Dollar" },
                    { value: "SGD", label: "SGD — Dollar Singapura" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Format Tanggal</FieldLabel>
                <Select
                  className="w-full"
                  value={form.date_format}
                  onChange={(v) => set("date_format")(v)}
                  options={[
                    { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
                    { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
                    { value: "DD MMM YYYY", label: "DD MMM YYYY" },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>Format Angka</FieldLabel>
                <Select
                  className="w-full"
                  value={form.number_format}
                  onChange={(v) => set("number_format")(v)}
                  options={[
                    { value: "id-ID", label: "1.234.567,89 (Indonesia)" },
                    { value: "en-US", label: "1,234,567.89 (US)" },
                  ]}
                />
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-3">
          <RailNote title="Penting">
            <ul className="list-inside list-disc space-y-1.5">
              <li>Nama, NPWP, dan NIB tampil di kop invoice &amp; laporan pajak.</li>
              <li>Mata uang dasar tidak dapat diubah setelah transaksi pertama.</li>
              <li>Format tanggal &amp; angka berlaku untuk seluruh pengguna perusahaan.</li>
            </ul>
          </RailNote>
          <div className="rounded-xl border border-bo-border bg-bo-surface p-4">
            <div className="text-xs text-bo-muted">
              ✓ Terakhir diubah {dateTime(company.data?.updated_at)} oleh {me.data?.full_name ?? "—"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
