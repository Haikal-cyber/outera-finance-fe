"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input, InputNumber, Modal, Select, message } from "antd";
import { ArrowLeft, Building2, Check } from "lucide-react";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { useContactMutation } from "@/lib/hooks";
import { rp } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Contact } from "@/lib/api";

const TERMS = [
  { value: 0, label: "COD (Bayar di tempat)" },
  { value: 7, label: "Net 7" },
  { value: 14, label: "Net 14" },
  { value: 30, label: "Net 30" },
  { value: 45, label: "Net 45" },
  { value: 60, label: "Net 60" },
];

const METHODS = [
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "giro", label: "Giro / Cek" },
];

export default function NewSupplierPage() {
  const router = useRouter();
  const create = useContactMutation();

  const [form, setForm] = useState({
    name: "",
    npwp: "",
    email: "",
    phone: "",
    pic_name: "",
    billing_address: "",
    payment_terms: 30,
    credit_limit: 0,
    preferred_method: "transfer",
    notes: "",
  });
  const [saved, setSaved] = useState<Contact | null>(null);

  const set = (k: keyof typeof form) => (v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const reset = () => {
    setSaved(null);
    setForm({
      name: "",
      npwp: "",
      email: "",
      phone: "",
      pic_name: "",
      billing_address: "",
      payment_terms: 30,
      credit_limit: 0,
      preferred_method: "transfer",
      notes: "",
    });
  };

  const save = async () => {
    if (!form.name.trim()) {
      message.warning("Nama pemasok wajib diisi");
      return;
    }
    try {
      const created = await create.mutateAsync({
        name: form.name.trim(),
        is_supplier: true,
        npwp: form.npwp || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        pic_name: form.pic_name || undefined,
        billing_address: form.billing_address || undefined,
        payment_terms: form.payment_terms,
        credit_limit: form.credit_limit || undefined,
        preferred_method: form.preferred_method,
        notes: form.notes || undefined,
      });
      setSaved(created);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal menyimpan pemasok");
    }
  };

  const termLabel = TERMS.find((t) => t.value === form.payment_terms)?.label ?? `Net ${form.payment_terms}`;

  return (
    <div>
      <button
        className="flex items-center gap-2 text-xs text-bo-muted hover:text-bo-ink"
        onClick={() => router.push("/app/purchases/suppliers")}
      >
        <ArrowLeft className="size-3.5" /> Pemasok / Tambah Baru
      </button>

      {/* Page header card — sesuai desain */}
      <div className="mt-3 mb-4 flex items-center justify-between rounded-xl border border-bo-border bg-bo-canvas px-5 py-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Tambah Pemasok</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            Pemasok baru tersimpan ke daftar kontak dengan tipe Pemasok
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton onClick={() => router.push("/app/purchases/suppliers")}>Batal</PillButton>
          <PillButton variant="accent" onClick={save} disabled={create.isPending}>
            {create.isPending ? "Menyimpan…" : "Simpan Pemasok"}
          </PillButton>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <section className="rounded-xl border border-bo-border bg-bo-canvas p-[18px]">
          <h2 className="mb-4 text-[13px] font-medium text-bo-ink">Informasi Dasar</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel required>Nama Pemasok</FieldLabel>
              <input
                className={inputCls}
                placeholder="cth. PT Sumber Daya"
                value={form.name}
                onChange={(e) => set("name")(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Tipe Kontak</FieldLabel>
              <div className="flex h-[38px] items-center gap-2 rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-muted">
                <Building2 className="size-3.5" /> Pemasok
              </div>
            </div>
            <div>
              <FieldLabel>NPWP</FieldLabel>
              <input
                className={inputCls}
                placeholder="01.234.567.8-012.345"
                value={form.npwp}
                onChange={(e) => set("npwp")(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Email</FieldLabel>
              <input
                className={inputCls}
                type="email"
                placeholder="nama@perusahaan.co.id"
                value={form.email}
                onChange={(e) => set("email")(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Telepon</FieldLabel>
              <input
                className={inputCls}
                placeholder="+62 …"
                value={form.phone}
                onChange={(e) => set("phone")(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Nama Kontak (PIC)</FieldLabel>
              <input
                className={inputCls}
                placeholder="Nama penanggung jawab"
                value={form.pic_name}
                onChange={(e) => set("pic_name")(e.target.value)}
              />
            </div>
            <div className="col-span-2">
              <FieldLabel>Alamat</FieldLabel>
              <Input.TextArea
                rows={2}
                placeholder="Alamat lengkap untuk pemesanan dan pengiriman"
                value={form.billing_address}
                onChange={(e) => set("billing_address")(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-bo-border bg-bo-canvas p-[18px]">
          <h2 className="mb-4 text-[13px] font-medium text-bo-ink">Pengaturan Pembayaran</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Syarat Pembayaran</FieldLabel>
              <Select
                className="w-full"
                value={form.payment_terms}
                onChange={set("payment_terms")}
                options={TERMS}
              />
            </div>
            <div>
              <FieldLabel>Mata Uang</FieldLabel>
              <Select className="w-full" value="IDR" disabled options={[{ value: "IDR", label: "IDR (Rupiah)" }]} />
            </div>
            <div>
              <FieldLabel>Limit Kredit</FieldLabel>
              <InputNumber
                className="w-full"
                min={0}
                formatter={(v) => `Rp ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                parser={(v) => Number(v?.replace(/[^\d]/g, "") ?? 0)}
                value={form.credit_limit}
                onChange={(v) => set("credit_limit")(v ?? 0)}
              />
              <div className="mt-1 text-[11px] text-bo-muted">{form.credit_limit ? rp(form.credit_limit) : "Rp 0 (tanpa limit)"}</div>
            </div>
            <div>
              <FieldLabel>Metode Preferensi</FieldLabel>
              <Select
                className="w-full"
                value={form.preferred_method}
                onChange={set("preferred_method")}
                options={METHODS}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-bo-border bg-bo-canvas p-[18px]">
          <h2 className="mb-4 text-[13px] font-medium text-bo-ink">Catatan Internal</h2>
          <Input.TextArea
            rows={3}
            placeholder="Catatan internal (opsional) — hanya terlihat oleh tim"
            value={form.notes}
            onChange={(e) => set("notes")(e.target.value)}
          />
        </section>
      </div>

      {/* Success modal — desain jul */}
      <Modal
        open={!!saved}
        footer={null}
        closable={false}
        centered
        width={400}
      >
        <div className="flex flex-col items-center gap-3 px-6 pb-2 pt-7">
          <div className="flex size-14 items-center justify-center rounded-full bg-[#e6f4ea]">
            <Check className="size-7 text-bo-success" />
          </div>
          <div className="text-center">
            <div className="text-[15px] font-semibold text-bo-ink">Pemasok Berhasil Disimpan</div>
            <div className="mt-1 text-xs leading-relaxed text-bo-muted">
              {saved?.name} telah ditambahkan ke daftar pemasok
            </div>
          </div>
          <div className="mt-1 w-full rounded-xl border border-bo-border bg-bo-canvas p-4">
            <div className="flex justify-between py-1.5">
              <span className="text-xs text-bo-muted">Kode Pemasok</span>
              <span className="text-[13px] font-medium text-bo-ink">{saved?.code ?? "—"}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-xs text-bo-muted">Tipe · Syarat Bayar</span>
              <span className="text-[13px] font-medium text-bo-ink">Pemasok · {termLabel}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-bo-border px-6 py-4">
          <button
            className={cn(
              "h-9 flex-1 rounded-full border border-bo-strong bg-bo-surface text-[13px] text-bo-ink",
              "hover:bg-bo-canvas",
            )}
            onClick={reset}
          >
            Tambah Lagi
          </button>
          <button
            className="h-9 flex-1 rounded-full bg-bo-accent text-[13px] font-medium text-white hover:opacity-90"
            onClick={() => router.push("/app/purchases/suppliers")}
          >
            Lihat Pemasok
          </button>
        </div>
      </Modal>
    </div>
  );
}
