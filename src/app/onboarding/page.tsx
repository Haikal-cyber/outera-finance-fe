"use client";

import { Alert, Button, DatePicker, Form, Input, Result, Select, Steps, Switch } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import dayjs from "dayjs";
import { api } from "@/lib/fetcher";

interface CompanyForm {
  name: string;
  legal_name?: string;
  npwp?: string;
}

interface PrefsForm {
  basis: string;
  inventory_method: string;
  fiscal_year_start?: dayjs.Dayjs;
  pkp_status: boolean;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function run(fn: () => Promise<unknown>, next: number) {
    setError(undefined);
    setLoading(true);
    try {
      await fn();
      setStep(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  const createCompany = (v: CompanyForm) =>
    run(async () => {
      const company = await api<{ id: string }>("onboarding/company", {
        method: "POST",
        body: JSON.stringify(v),
      });
      const res = await fetch("/api/company", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ company_id: company.id }),
      });
      if (!res.ok) throw new Error("Gagal memilih perusahaan");
    }, 1);

  const savePrefs = (v: PrefsForm) =>
    run(
      () =>
        api("onboarding/preferences", {
          method: "PUT",
          body: JSON.stringify({
            basis: v.basis,
            inventory_method: v.inventory_method,
            fiscal_year_start: v.fiscal_year_start?.format("YYYY-MM-DD"),
            pkp_status: v.pkp_status,
          }),
        }),
      2,
    );

  const seedCoa = () =>
    run(() => api("onboarding/coa-template", { method: "POST", body: JSON.stringify({ template: "standard" }) }), 3);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bo-canvas p-6">
      <div className="w-full max-w-lg rounded-xl border border-bo-border bg-bo-surface p-8">
        <div className="mb-6">
          <div className="font-display text-lg font-semibold">Outera</div>
          <h1 className="mt-4 font-display text-xl font-semibold">Siapkan perusahaan Anda</h1>
          <p className="mt-1 text-sm text-bo-muted">Tiga langkah singkat untuk mulai mencatat.</p>
        </div>

        <Steps
          size="small"
          current={step}
          items={[{ title: "Perusahaan" }, { title: "Preferensi" }, { title: "Bagan Akun" }, { title: "Selesai" }]}
          className="mb-6"
        />

        {error && <Alert type="error" message={error} showIcon className="mb-4" />}

        {step === 0 && (
          <Form<CompanyForm> layout="vertical" onFinish={createCompany} requiredMark={false}>
            <Form.Item name="name" label="Nama Perusahaan" rules={[{ required: true, message: "Wajib diisi" }]}>
              <Input size="large" placeholder="PT Contoh Jaya" />
            </Form.Item>
            <Form.Item name="legal_name" label="Nama Legal (opsional)">
              <Input size="large" placeholder="PT Contoh Jaya Indonesia" />
            </Form.Item>
            <Form.Item name="npwp" label="NPWP (opsional)">
              <Input size="large" placeholder="01.234.567.8-999.000" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" loading={loading} block>
              Lanjut
            </Button>
          </Form>
        )}

        {step === 1 && (
          <Form<PrefsForm>
            layout="vertical"
            onFinish={savePrefs}
            requiredMark={false}
            initialValues={{ basis: "accrual", inventory_method: "average", pkp_status: false }}
          >
            <Form.Item name="basis" label="Basis Akuntansi" rules={[{ required: true }]}>
              <Select
                size="large"
                options={[
                  { value: "accrual", label: "Akrual" },
                  { value: "cash", label: "Kas" },
                ]}
              />
            </Form.Item>
            <Form.Item name="inventory_method" label="Metode Persediaan" rules={[{ required: true }]}>
              <Select
                size="large"
                options={[
                  { value: "average", label: "Rata-rata (Weighted Average)" },
                  { value: "fifo", label: "FIFO" },
                ]}
              />
            </Form.Item>
            <Form.Item name="fiscal_year_start" label="Awal Tahun Fiskal (opsional)">
              <DatePicker size="large" className="w-full" placeholder="Pilih tanggal" />
            </Form.Item>
            <Form.Item name="pkp_status" label="Terdaftar PKP" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" loading={loading} block>
              Lanjut
            </Button>
          </Form>
        )}

        {step === 2 && (
          <div>
            <p className="mb-6 text-sm text-bo-muted">
              Buat bagan akun (Chart of Accounts) dari template standar Indonesia — sekitar 40 akun meliputi kas,
              piutang, hutang, modal, pendapatan, dan beban.
            </p>
            <Button type="primary" size="large" loading={loading} onClick={seedCoa} block>
              Gunakan Template Standar
            </Button>
          </div>
        )}

        {step === 3 && (
          <Result
            status="success"
            title="Perusahaan siap digunakan"
            subTitle="Bagan akun sudah dibuat. Anda bisa mulai mencatat transaksi."
            extra={
              <Button type="primary" size="large" onClick={() => router.push("/app")}>
                Masuk ke Dashboard
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}
