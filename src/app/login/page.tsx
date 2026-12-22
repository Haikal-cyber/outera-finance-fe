"use client";

import { Alert, Button, Form, Input } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface LoginForm {
  email: string;
  password: string;
}

async function pickFirstCompany(): Promise<boolean> {
  const res = await fetch("/api/company");
  if (!res.ok) return false;
  const { data: companies } = (await res.json()) as { data: { id: string }[] };
  if (!companies.length) return false;
  await fetch("/api/company", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ company_id: companies[0].id }),
  });
  return true;
}

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(values: LoginForm) {
    setError(undefined);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message ?? "Login gagal");
        return;
      }
      const hasCompany = await pickFirstCompany();
      router.push(hasCompany ? "/app" : "/onboarding");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Panel editorial — pola artboard Login `jud` */}
      <div className="hidden w-[420px] flex-col justify-between bg-bo-ink p-10 text-white lg:flex">
        <div className="font-display text-xl font-semibold">Outera</div>
        <div>
          <h1 className="font-display text-3xl font-semibold leading-snug">
            Pembukuan rapi,
            <br />
            bisnis terkendali.
          </h1>
          <p className="mt-4 text-sm text-white/70">
            Kelola penjualan, pembelian, kas &amp; bank, hingga laporan keuangan dalam satu tempat.
          </p>
        </div>
        <div className="text-xs text-white/50">© {new Date().getFullYear()} Outera</div>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center bg-bo-canvas p-6">
        <div className="w-full max-w-sm rounded-xl border border-bo-border bg-bo-surface p-8">
          <div className="mb-6 lg:hidden">
            <div className="font-display text-lg font-semibold">Outera</div>
          </div>
          <h2 className="font-display text-xl font-semibold">Masuk</h2>
          <p className="mb-6 mt-1 text-sm text-bo-muted">Masuk ke akun Anda untuk melanjutkan.</p>

          {error && <Alert type="error" message={error} showIcon className="mb-4" />}

          <Form<LoginForm> layout="vertical" onFinish={onSubmit} requiredMark={false}>
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: "Email wajib diisi" },
                { type: "email", message: "Format email tidak valid" },
              ]}
            >
              <Input size="large" placeholder="nama@perusahaan.co.id" autoComplete="email" />
            </Form.Item>
            <Form.Item name="password" label="Password" rules={[{ required: true, message: "Password wajib diisi" }]}>
              <Input.Password size="large" placeholder="••••••••" autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" loading={loading} block>
              Masuk
            </Button>
          </Form>
        </div>
      </div>
    </div>
  );
}
