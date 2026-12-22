"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { message, Select } from "antd";
import { ArrowLeft } from "lucide-react";
import { FieldLabel, inputCls, PillButton } from "@/components/app-ui";
import { useContact, useContactMutation } from "@/lib/hooks";
import type { ContactPayload } from "@/lib/api";

const TERM_OPTIONS = [
  { value: 0, label: "COD (Net 0)" },
  { value: 7, label: "Net 7" },
  { value: 14, label: "Net 14" },
  { value: 30, label: "Net 30" },
  { value: 45, label: "Net 45" },
  { value: 60, label: "Net 60" },
];

const METHOD_OPTIONS = [
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "giro", label: "Cek/Giro" },
  { value: "other", label: "QRIS" },
];

interface FormState {
  name: string;
  npwp: string;
  email: string;
  phone: string;
  pic_name: string;
  billing_address: string;
  payment_terms: number;
  credit_limit: string;
  preferred_method: string;
  notes: string;
}

const EMPTY: FormState = {
  name: "",
  npwp: "",
  email: "",
  phone: "",
  pic_name: "",
  billing_address: "",
  payment_terms: 30,
  credit_limit: "",
  preferred_method: "transfer",
  notes: "",
};

export function CustomerForm({ id }: { id?: string }) {
  const router = useRouter();
  const { data: existing } = useContact(id);
  const save = useContactMutation(id);
  const [f, setF] = useState<FormState>(EMPTY);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (existing) {
      setF({
        name: existing.name ?? "",
        npwp: existing.npwp ?? "",
        email: existing.email ?? "",
        phone: existing.phone ?? "",
        pic_name: existing.pic_name ?? "",
        billing_address: existing.billing_address ?? "",
        payment_terms: existing.payment_terms ?? 30,
        credit_limit:
          existing.credit_limit != null && Number(existing.credit_limit) > 0
            ? String(existing.credit_limit)
            : "",
        preferred_method: existing.preferred_method ?? "transfer",
        notes: existing.notes ?? "",
      });
    }
  }, [existing]);

  const set = (patch: Partial<FormState>) => setF((prev) => ({ ...prev, ...patch }));
  const nameInvalid = touched && !f.name.trim();

  const submit = () => {
    setTouched(true);
    if (!f.name.trim()) return;
    const body: ContactPayload = {
      name: f.name.trim(),
      is_customer: true,
      npwp: f.npwp || undefined,
      email: f.email || undefined,
      phone: f.phone || undefined,
      pic_name: f.pic_name || undefined,
      billing_address: f.billing_address || undefined,
      payment_terms: f.payment_terms,
      credit_limit: f.credit_limit ? Number(f.credit_limit.replace(/[^\d.]/g, "")) : undefined,
      preferred_method: f.preferred_method || undefined,
      notes: f.notes || undefined,
      is_active: true,
    };
    save.mutate(body, {
      onSuccess: (c) => {
        message.success(id ? "Pelanggan diperbarui" : "Pelanggan ditambahkan");
        router.push(`/app/sales/customers/${c.id}`);
      },
      onError: (e) => message.error(e instanceof Error ? e.message : "Gagal menyimpan"),
    });
  };

  const back = () => router.push(id ? `/app/sales/customers/${id}` : "/app/sales/customers");

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center gap-1.5 text-xs text-bo-muted">
        <button onClick={back} className="text-bo-muted hover:text-bo-ink" aria-label="Kembali">
          <ArrowLeft className="size-3.5" />
        </button>
        <button onClick={() => router.push("/app/sales/customers")} className="hover:text-bo-ink">
          Pelanggan
        </button>
        <span className="text-bo-receding">/</span>
        <span className="text-bo-ink">{id ? "Edit" : "Tambah Baru"}</span>
      </div>

      {/* Header card */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-bo-border bg-bo-surface px-5 py-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">
            {id ? "Edit Pelanggan" : "Tambah Pelanggan"}
          </h1>
          <p className="mt-1 text-xs text-bo-muted">
            Pelanggan baru tersimpan ke daftar kontak dengan tipe Pelanggan
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PillButton onClick={back}>Batal</PillButton>
          <PillButton variant="accent" onClick={submit} disabled={save.isPending}>
            {save.isPending ? "Menyimpan…" : "Simpan Pelanggan"}
          </PillButton>
        </div>
      </div>

      {/* Informasi Dasar */}
      <div className="mt-3 rounded-xl border border-bo-border bg-bo-surface px-5 py-4">
        <h2 className="mb-4 text-sm font-semibold text-bo-ink">Informasi Dasar</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
          <div>
            <FieldLabel required>Nama Pelanggan</FieldLabel>
            <input
              className={inputCls}
              placeholder="cth. CV Maju Jaya"
              value={f.name}
              onChange={(e) => set({ name: e.target.value })}
            />
            {nameInvalid && <p className="mt-1 text-[11px] text-bo-danger">Nama wajib diisi</p>}
          </div>
          <div>
            <FieldLabel>Tipe Kontak</FieldLabel>
            <Select className="w-full" value="customer" options={[{ value: "customer", label: "Pelanggan" }]} disabled />
          </div>
          <div>
            <FieldLabel>NPWP</FieldLabel>
            <input
              className={inputCls}
              placeholder="01.234.567.8-012.345"
              value={f.npwp}
              onChange={(e) => set({ npwp: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>Email</FieldLabel>
            <input
              className={inputCls}
              type="email"
              placeholder="nama@perusahaan.co.id"
              value={f.email}
              onChange={(e) => set({ email: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>Telepon</FieldLabel>
            <input
              className={inputCls}
              placeholder="+62 ..."
              value={f.phone}
              onChange={(e) => set({ phone: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>Nama Kontak (PIC)</FieldLabel>
            <input
              className={inputCls}
              placeholder="Nama penanggung jawab"
              value={f.pic_name}
              onChange={(e) => set({ pic_name: e.target.value })}
            />
          </div>
          <div className="col-span-2">
            <FieldLabel>Alamat</FieldLabel>
            <textarea
              className="w-full rounded-lg border border-bo-border bg-bo-surface px-3 py-2.5 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
              rows={3}
              placeholder="Alamat lengkap untuk penagihan dan pengiriman"
              value={f.billing_address}
              onChange={(e) => set({ billing_address: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Pengaturan Pembayaran */}
      <div className="mt-3 rounded-xl border border-bo-border bg-bo-surface px-5 py-4">
        <h2 className="mb-4 text-sm font-semibold text-bo-ink">Pengaturan Pembayaran</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
          <div>
            <FieldLabel>Syarat Pembayaran</FieldLabel>
            <Select
              className="w-full"
              value={f.payment_terms}
              onChange={(v) => set({ payment_terms: v })}
              options={TERM_OPTIONS}
            />
          </div>
          <div>
            <FieldLabel>Mata Uang</FieldLabel>
            <Select className="w-full" value="IDR" options={[{ value: "IDR", label: "IDR (Rupiah)" }]} disabled />
          </div>
          <div>
            <FieldLabel>Limit Kredit</FieldLabel>
            <input
              className={inputCls}
              placeholder="Rp 0 (tanpa limit)"
              inputMode="numeric"
              value={f.credit_limit}
              onChange={(e) => set({ credit_limit: e.target.value.replace(/[^\d]/g, "") })}
            />
          </div>
          <div>
            <FieldLabel>Metode Preferensi</FieldLabel>
            <Select
              className="w-full"
              value={f.preferred_method}
              onChange={(v) => set({ preferred_method: v })}
              options={METHOD_OPTIONS}
            />
          </div>
        </div>
      </div>

      {/* Catatan Internal */}
      <div className="mt-3 rounded-xl border border-bo-border bg-bo-surface px-5 py-4">
        <h2 className="mb-4 text-sm font-semibold text-bo-ink">Catatan Internal</h2>
        <textarea
          className="w-full rounded-lg border border-bo-border bg-bo-surface px-3 py-2.5 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
          rows={4}
          placeholder="Catatan internal (opsional) — hanya terlihat oleh tim"
          value={f.notes}
          onChange={(e) => set({ notes: e.target.value })}
        />
      </div>
    </div>
  );
}
