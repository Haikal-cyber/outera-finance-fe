"use client";

import { Alert, Button, Checkbox, Form, Input } from "antd";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";

interface RegisterForm {
  full_name: string;
  email: string;
  password: string;
  password_confirm: string;
  agree: boolean;
}

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(values: RegisterForm) {
    setError(undefined);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
          full_name: values.full_name,
          tenant_name: values.full_name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message ?? "Pendaftaran gagal");
        return;
      }
      router.push("/onboarding");
    } finally {
      setLoading(false);
    }
  }

  const inputCls = "h-11 rounded-[10px] border-bo-border-strong px-3.5 text-[13px]";
  const eyeRender = (visible: boolean) =>
    visible ? (
      <EyeOff size={14} className="text-bo-receding" />
    ) : (
      <Eye size={14} className="text-bo-receding" />
    );

  return (
    <AuthShell
      headline={
        <>
          Mulai kelola keuangan
          <br />
          bisnis Anda.
        </>
      }
      subline="Buat akun gratis — 14 hari trial semua fitur Pro."
    >
      <h2 className="text-2xl leading-normal tracking-[-0.24px]">Buat akun gratis</h2>
      <p className="mt-1.5 text-[13px] text-bo-muted">
        Isi data di bawah untuk membuat workspace perusahaan Anda.
      </p>

      <Form<RegisterForm> onFinish={onSubmit} requiredMark={false}>
        <div className="mt-6 flex flex-col gap-3.5">
          {error && <Alert type="error" message={error} showIcon />}
          <div>
            <label htmlFor="full_name" className="mb-1.5 block text-xs font-medium">
              Nama Lengkap
            </label>
            <Form.Item
              name="full_name"
              className="mb-0"
              rules={[{ required: true, message: "Nama lengkap wajib diisi" }]}
            >
              <Input
                id="full_name"
                placeholder="Nama lengkap Anda"
                autoComplete="name"
                prefix={<User size={15} className="text-bo-receding" />}
                className={inputCls}
              />
            </Form.Item>
          </div>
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
                placeholder="nama@perusahaan.com"
                autoComplete="email"
                prefix={<Mail size={15} className="text-bo-receding" />}
                className={inputCls}
              />
            </Form.Item>
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium">
              Password
            </label>
            <Form.Item
              name="password"
              className="mb-0"
              rules={[
                { required: true, message: "Password wajib diisi" },
                { min: 8, message: "Minimal 8 karakter" },
              ]}
            >
              <Input.Password
                id="password"
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                prefix={<Lock size={15} className="text-bo-receding" />}
                iconRender={eyeRender}
                className={inputCls}
              />
            </Form.Item>
          </div>
          <div>
            <label htmlFor="password_confirm" className="mb-1.5 block text-xs font-medium">
              Konfirmasi Password
            </label>
            <Form.Item
              name="password_confirm"
              className="mb-0"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Ulangi password" },
                ({ getFieldValue }) => ({
                  validator: (_, value) =>
                    !value || getFieldValue("password") === value
                      ? Promise.resolve()
                      : Promise.reject(new Error("Password tidak sama")),
                }),
              ]}
            >
              <Input.Password
                id="password_confirm"
                placeholder="Ulangi password"
                autoComplete="new-password"
                prefix={<Lock size={15} className="text-bo-receding" />}
                iconRender={eyeRender}
                className={inputCls}
              />
            </Form.Item>
          </div>
          <Form.Item
            name="agree"
            valuePropName="checked"
            className="mb-0"
            rules={[
              {
                validator: (_, value) =>
                  value
                    ? Promise.resolve()
                    : Promise.reject(new Error("Wajib menyetujui Syarat & Ketentuan")),
              },
            ]}
          >
            <Checkbox className="text-xs text-bo-muted">
              Saya setuju dengan <span className="text-bo-info">Syarat &amp; Ketentuan</span>
            </Checkbox>
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            className="mt-1.5 h-[46px] rounded-full text-sm font-medium"
          >
            Daftar Gratis
          </Button>
          <div className="text-center text-xs text-bo-muted">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-medium text-bo-info">
              Masuk
            </Link>
          </div>
        </div>
      </Form>

      <div className="mt-5 border-t border-bo-border pt-4 text-[11px] text-bo-receding">
        Dengan mendaftar Anda menyetujui kebijakan privasi kami.
      </div>
    </AuthShell>
  );
}
