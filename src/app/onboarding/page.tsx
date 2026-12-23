"use client";

import { Alert, Button, ConfigProvider, Form, Input, Select, Upload } from "antd";
import { Building2, ChevronDown, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/cn";
import { AuthShell } from "@/components/auth-shell";

const STEP_META = [
  {
    headline: (
      <>
        Setup perusahaan
        <br />
        Anda.
      </>
    ),
    subline: "Tiga langkah singkat untuk menyiapkan workspace akuntansi perusahaan Anda.",
    card: "max-w-[540px]",
  },
  {
    headline: (
      <>
        Atur preferensi
        <br />
        akuntansi Anda.
      </>
    ),
    subline: "Basis akuntansi, mata uang, dan format tanggal — semua bisa diubah nanti di Settings.",
    card: "max-w-[540px]",
  },
  {
    headline: (
      <>
        Pilih template
        <br />
        Chart of Accounts.
      </>
    ),
    subline:
      "Mulai dari template akun standar untuk jenis usaha Anda — bisa diedit kapan saja.",
    card: "max-w-[640px]",
  },
];

const STEP_TITLES = ["Organisasi", "Preferensi", "Akun & COA"];

const COA_TEMPLATES = [
  { key: "jasa", label: "Jasa & Konsultan", sub: "98 akun · untuk firma jasa/konsultan" },
  { key: "dagang", label: "Perdagangan / Eceran", sub: "132 akun · untuk toko/distributor" },
  { key: "manufaktur", label: "Manufaktur Ringan", sub: "156 akun · untuk produsen kecil" },
  { key: "kustom", label: "Kustom (mulai kosong)", sub: "0 akun · buat sendiri" },
];

/** Jenis usaha (step 1) → preselect template COA (step 3). */
const JENIS_USAHA_OPTIONS = [
  { value: "jasa", label: "Jasa Profesional", template: "jasa" },
  { value: "dagang", label: "Perdagangan / Eceran", template: "dagang" },
  { value: "manufaktur", label: "Manufaktur", template: "manufaktur" },
  { value: "lainnya", label: "Lainnya", template: "kustom" },
];

function Stepper({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-2">
      {STEP_TITLES.map((title, i) => (
        <Fragment key={title}>
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "flex size-5 items-center justify-center rounded-full text-[10px] font-medium",
                i <= current
                  ? "bg-bo-accent text-bo-accent-ink"
                  : "border border-bo-border-strong text-bo-receding",
              )}
            >
              {i < current ? "✓" : i + 1}
            </span>
            <span className={cn("text-xs", i <= current ? "font-medium" : "text-bo-receding")}>
              {title}
            </span>
          </div>
          {i < STEP_TITLES.length - 1 && (
            <div className={cn("h-px flex-1", i < current ? "bg-bo-accent" : "bg-bo-border")} />
          )}
        </Fragment>
      ))}
    </div>
  );
}

interface OrgForm {
  name: string;
  jenis_usaha?: string;
  npwp?: string;
}

interface PrefsForm {
  basis: string;
  currency: string;
  date_format: string;
  language: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [companyId, setCompanyId] = useState<string>();
  const [companyName, setCompanyName] = useState<string>();
  const [logoName, setLogoName] = useState<string>();
  const [template, setTemplate] = useState("jasa");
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

  const createCompany = (v: OrgForm) =>
    run(async () => {
      const company = await api<{ id: string }>("onboarding/company", {
        method: "POST",
        body: JSON.stringify({ name: v.name, npwp: v.npwp || undefined }),
      });
      const res = await fetch("/api/company", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ company_id: company.id }),
      });
      if (!res.ok) throw new Error("Gagal memilih perusahaan");
      setCompanyId(company.id);
      setCompanyName(v.name);
      const match = JENIS_USAHA_OPTIONS.find((o) => o.value === v.jenis_usaha);
      if (match) setTemplate(match.template);
    }, 1);

  const savePrefs = (v: PrefsForm) =>
    run(async () => {
      let cid = companyId;
      let cname = companyName;
      if (!cid || !cname) {
        const res = await fetch("/api/company");
        const d = (await res.json()) as {
          current: string | null;
          data: { id: string; name: string }[];
        };
        cid ??= d.current ?? d.data?.[0]?.id;
        cname ??= d.data?.find((c) => c.id === cid)?.name;
      }
      await api("onboarding/preferences", {
        method: "PUT",
        body: JSON.stringify({ basis: v.basis }),
      });
      // UpdateCompanyDto mewarisi `name` yang required — sertakan selalu.
      if (cid && cname) {
        await api(`companies/${cid}`, {
          method: "PUT",
          body: JSON.stringify({
            name: cname,
            base_currency: v.currency,
            date_format: v.date_format,
          }),
        });
      }
    }, 2);

  const finish = () =>
    run(async () => {
      // MVP: backend hanya punya template 'standard' — pilihan lain ikut template itu.
      if (template !== "kustom") {
        await api("onboarding/coa-template", {
          method: "POST",
          body: JSON.stringify({ template: "standard" }),
        });
      }
      router.push("/app");
    }, 2);

  const meta = STEP_META[step];
  const backBtn = (label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="text-sm font-medium text-bo-info">
      {label}
    </button>
  );

  return (
    <AuthShell headline={meta.headline} subline={meta.subline} cardClassName={meta.card}>
      <Stepper current={step} />
      <h2 className="mt-5 text-2xl leading-normal tracking-[-0.24px]">
        {step === 0 && "Selamat datang! Buat perusahaan Anda"}
        {step === 1 && "Preferensi akuntansi"}
        {step === 2 && "Pilih template Chart of Accounts"}
      </h2>
      <p className="mt-1.5 text-[13px] text-bo-muted">
        {step === 0 && "Langkah 1 dari 3 — data dapat diubah nanti di Settings."}
        {step === 1 && "Langkah 2 dari 3 — dapat diubah nanti di Settings."}
        {step === 2 && "Langkah 3 dari 3 — ≈120 akun standar, bisa diedit."}
      </p>

      <ConfigProvider
        theme={{ token: { colorBorder: "#595959", controlHeight: 44, borderRadius: 10 } }}
      >
        <div className="mt-6 flex flex-col gap-3.5">
          {error && <Alert type="error" message={error} showIcon />}

          {step === 0 && (
            <Form<OrgForm> onFinish={createCompany} requiredMark={false} className="contents">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-medium">
                  Nama Perusahaan
                </label>
                <Form.Item
                  name="name"
                  className="mb-0"
                  rules={[{ required: true, message: "Nama perusahaan wajib diisi" }]}
                >
                  <Input
                    id="name"
                    placeholder="PT Contoh Jaya"
                    prefix={<Building2 size={15} className="text-bo-receding" />}
                    className="px-3.5 text-[13px]"
                  />
                </Form.Item>
              </div>
              <div>
                <label htmlFor="jenis_usaha" className="mb-1.5 block text-xs font-medium">
                  Jenis Usaha
                </label>
                <Form.Item name="jenis_usaha" className="mb-0">
                  <Select
                    id="jenis_usaha"
                    placeholder="Pilih jenis usaha"
                    className="w-full text-[13px]"
                    suffix={<ChevronDown size={14} className="text-bo-receding" />}
                    options={JENIS_USAHA_OPTIONS.map(({ value, label }) => ({ value, label }))}
                  />
                </Form.Item>
              </div>
              <div>
                <label htmlFor="npwp" className="mb-1.5 block text-xs font-medium">
                  NPWP
                </label>
                <Form.Item name="npwp" className="mb-0">
                  <Input
                    id="npwp"
                    placeholder="01.234.567.8-901.000 (opsional)"
                    className="px-3.5 text-[13px]"
                  />
                </Form.Item>
              </div>
              <Upload
                className="block w-full [&_.ant-upload-select]:block [&_.ant-upload-select]:w-full"
                accept="image/*"
                maxCount={1}
                showUploadList={false}
                beforeUpload={(file) => {
                  setLogoName(file.name);
                  return false;
                }}
              >
                <div className="flex h-[72px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[10px] border border-dashed border-bo-border-strong">
                  <UploadCloud size={15} className="text-bo-receding" />
                  <span className="text-xs text-bo-muted">
                    {logoName ?? "Upload logo perusahaan "}
                    {!logoName && <span className="text-bo-receding">(opsional)</span>}
                  </span>
                </div>
              </Upload>
              <div className="mt-1.5 flex items-center justify-between">
                {backBtn("Lewati", () => router.push("/app"))}
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  className="h-[46px] rounded-full px-8 text-sm font-medium"
                >
                  Lanjut
                </Button>
              </div>
            </Form>
          )}

          {step === 1 && (
            <Form<PrefsForm>
              onFinish={savePrefs}
              requiredMark={false}
              className="contents"
              initialValues={{
                basis: "accrual",
                currency: "IDR",
                date_format: "DD/MM/YYYY",
                language: "id",
              }}
            >
              {(
                [
                  {
                    name: "basis",
                    label: "Basis Akuntansi",
                    options: [
                      { value: "accrual", label: "Akrual" },
                      { value: "cash", label: "Kas" },
                    ],
                  },
                  {
                    name: "currency",
                    label: "Mata Uang",
                    options: [
                      { value: "IDR", label: "IDR — Rupiah" },
                      { value: "USD", label: "USD — Dollar" },
                    ],
                  },
                  {
                    name: "date_format",
                    label: "Format Tanggal",
                    options: [
                      { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
                      { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
                    ],
                  },
                  {
                    name: "language",
                    label: "Bahasa",
                    options: [{ value: "id", label: "Bahasa Indonesia" }],
                  },
                ] as const
              ).map((f) => (
                <div key={f.name}>
                  <label htmlFor={f.name} className="mb-1.5 block text-xs font-medium">
                    {f.label}
                  </label>
                  <Form.Item name={f.name} className="mb-0" rules={[{ required: true }]}>
                    <Select
                      id={f.name}
                      className="w-full text-[13px]"
                      suffix={<ChevronDown size={14} className="text-bo-receding" />}
                      options={[...f.options]}
                    />
                  </Form.Item>
                </div>
              ))}
              <div className="mt-1.5 flex items-center justify-between">
                {backBtn("Kembali", () => setStep(0))}
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  className="h-[46px] rounded-full px-8 text-sm font-medium"
                >
                  Lanjut
                </Button>
              </div>
            </Form>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-2.5">
                {COA_TEMPLATES.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTemplate(t.key)}
                    className={cn(
                      "flex items-center gap-3 rounded-[10px] border bg-bo-surface px-4 py-3 text-left",
                      template === t.key ? "border-bo-accent" : "border-bo-border-strong",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border-2",
                        template === t.key ? "border-bo-accent" : "border-bo-border-strong",
                      )}
                    >
                      {template === t.key && <span className="size-1.5 rounded-full bg-bo-accent" />}
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-medium">{t.label}</span>
                      <span className="block text-xs text-bo-muted">{t.sub}</span>
                    </span>
                    {template === t.key && (
                      <span className="text-[10px] font-medium text-bo-accent">Dipilih</span>
                    )}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between">
                {backBtn("Kembali", () => setStep(1))}
                <Button
                  type="primary"
                  loading={loading}
                  onClick={finish}
                  className="h-[46px] rounded-full px-8 text-sm font-medium"
                >
                  Selesai &amp; Buka Dashboard
                </Button>
              </div>
            </>
          )}
        </div>
      </ConfigProvider>
    </AuthShell>
  );
}
