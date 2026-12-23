"use client";

import { Alert, App, Button, Checkbox, Form, Input } from "antd";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";

interface LoginForm {
  email: string;
  password: string;
  remember: boolean;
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
  const { message } = App.useApp();
  const [form] = Form.useForm<LoginForm>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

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

  async function onForgotPassword() {
    const email = form.getFieldValue("email");
    if (!email) {
      message.warning("Isi email Anda dulu untuk reset kata sandi.");
      return;
    }
    setForgotLoading(true);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      message.success("Jika email terdaftar, tautan reset kata sandi telah dikirim.");
    } finally {
      setForgotLoading(false);
    }
  }

  const inputCls = "h-11 rounded-[10px] border-bo-border-strong px-3.5 text-[13px]";

  return (
    <AuthShell
      headline={
        <>
          Akuntansi yang
          <br />
          tenang untuk bisnis
          <br />
          Anda.
        </>
      }
      subline="Invoice, jurnal, piutang, dan laporan keuangan dalam satu tempat — jelas, akurat, dan siap diaudit."
    >
      <h2 className="text-2xl leading-normal tracking-[-0.24px]">Masuk ke akun Anda</h2>
      <p className="mt-1.5 text-[13px] text-bo-muted">Lanjutkan ke workspace perusahaan Anda.</p>

      <Form<LoginForm>
        form={form}
        onFinish={onSubmit}
        requiredMark={false}
        initialValues={{ remember: true }}
      >
        <div className="mt-6 flex flex-col gap-3.5">
          {error && <Alert type="error" message={error} showIcon />}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium">
              Email
            </label>
            <Form.Item
              name="email"
              className="mb-0"
              rules={[
                { required: true, message: "Email wajib diisi" },
                { type: "email", message: "Format email tidak valid" },
              ]}
            >
              <Input
                id="email"
                placeholder="nama@perusahaan.co.id"
                autoComplete="email"
                prefix={<Mail size={15} className="text-bo-receding" />}
                className={inputCls}
              />
            </Form.Item>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-xs font-medium">
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={onForgotPassword}
                disabled={forgotLoading}
                className="text-[11px] text-bo-info"
              >
                Lupa kata sandi?
              </button>
            </div>
            <Form.Item
              name="password"
              className="mb-0"
              rules={[{ required: true, message: "Kata sandi wajib diisi" }]}
            >
              <Input.Password
                id="password"
                placeholder="••••••••••••"
                autoComplete="current-password"
                prefix={<Lock size={15} className="text-bo-receding" />}
                iconRender={(visible) =>
                  visible ? (
                    <EyeOff size={14} className="text-bo-receding" />
                  ) : (
                    <Eye size={14} className="text-bo-receding" />
                  )
                }
                className={inputCls}
              />
            </Form.Item>
          </div>
          <Form.Item name="remember" valuePropName="checked" className="mb-0">
            <Checkbox className="text-xs text-bo-muted">Ingat saya selama 30 hari</Checkbox>
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            className="mt-1.5 h-[46px] rounded-full text-sm font-medium"
          >
            Masuk
          </Button>
          <div className="text-center text-xs text-bo-muted">
            Belum punya akun?{" "}
            <Link href="/register" className="font-medium text-bo-info">
              Daftar perusahaan
            </Link>
          </div>
        </div>
      </Form>

      <div className="mt-5 border-t border-bo-border pt-4 text-[11px] text-bo-receding">
        Dengan masuk, Anda menyetujui Syarat Layanan dan Kebijakan Privasi. Data keuangan
        dienkripsi dan tersimpan terpisah per perusahaan.
      </div>
    </AuthShell>
  );
}
