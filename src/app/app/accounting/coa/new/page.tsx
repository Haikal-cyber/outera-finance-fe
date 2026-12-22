"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Select, Switch, message } from "antd";
import { ArrowLeft, Save, Send, X } from "lucide-react";
import { PillButton } from "@/components/app-ui";
import { useCompanies, useCoaAccounts, useCreateCoaAccount } from "@/lib/hooks";
import { api } from "@/lib/fetcher";

export default function NewAccountPage() {
  const router = useRouter();
  const { data: accounts } = useCoaAccounts();
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const create = useCreateCoaAccount();

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [categoryCode, setCategoryCode] = useState<string>();
  const [normalBalance, setNormalBalance] = useState<"D" | "C">("D");
  const [parentCode, setParentCode] = useState<string>();
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, { code: string; name: string; normal_balance: string; sort_order: number }>();
    for (const a of accounts ?? []) map.set(a.category.code, a.category);
    return [...map.values()].sort((x, y) => x.sort_order - y.sort_order);
  }, [accounts]);

  const parentOptions = useMemo(
    () =>
      (accounts ?? []).filter(
        (a) =>
          (a.is_header || a.is_posting === false) &&
          (!categoryCode || a.category.code === categoryCode),
      ),
    [accounts, categoryCode],
  );

  const pickCategory = (v: string) => {
    setCategoryCode(v);
    const cat = categories.find((c) => c.code === v);
    if (cat) setNormalBalance(cat.normal_balance === "C" ? "C" : "D");
    const parent = (accounts ?? []).find((a) => a.code === parentCode);
    if (parent && parent.category.code !== v) setParentCode(undefined);
  };

  const valid = Boolean(code.trim() && name.trim() && categoryCode);

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const created = await create.mutateAsync({
        code: code.trim(),
        name: name.trim(),
        category_code: categoryCode!,
        parent_code: parentCode || undefined,
        normal_balance: normalBalance,
        description: description || undefined,
      });
      if (!active && created.id) {
        await api(`accounts/${created.id}`, { method: "PATCH", body: JSON.stringify({ is_active: false }) });
      }
      message.success("Akun dibuat");
      router.push("/app/accounting/coa");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal membuat akun");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-bo-muted">
          <button
            onClick={() => router.push("/app/accounting/coa")}
            className="text-bo-muted hover:text-bo-ink"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span>Accounting</span>
          <span className="text-bo-receding">/</span>
          <button onClick={() => router.push("/app/accounting/coa")} className="hover:text-bo-ink">
            Daftar Akun
          </button>
          <span className="text-bo-receding">/</span>
          <span className="text-bo-ink">Baru</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-bo-canvas px-2.5 py-[3px] text-[11px] text-bo-muted">Draft</span>
          <PillButton icon={<X className="size-[13px]" />} onClick={() => router.push("/app/accounting/coa")}>
            Batal
          </PillButton>
          <PillButton icon={<Save className="size-[13px]" />} disabled title="Akun tidak punya status draft">
            Simpan Draft
          </PillButton>
          <PillButton
            variant="accent"
            icon={<Send className="size-[13px]" />}
            disabled={!valid || busy}
            onClick={submit}
          >
            Simpan &amp; Aktifkan
          </PillButton>
        </div>
      </div>

      <div className="mt-3">
        <h1 className="font-display text-xl font-semibold text-bo-ink">Akun Baru</h1>
        <div className="mt-0.5 text-xs text-bo-muted">
          {companyName ?? ""} · Masukkan akun ke Chart of Accounts
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_340px] items-start gap-5">
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <h2 className="text-sm font-semibold text-bo-ink">Informasi Akun</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Field label="Kode Akun" required>
                <Input placeholder="cth. 1-1300" value={code} onChange={(e) => setCode(e.target.value)} />
              </Field>
              <Field label="Nama Akun" required>
                <Input placeholder="cth. Piutang Lain-lain" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Tipe Akun" required>
                <Select
                  className="w-full"
                  placeholder="Pilih tipe"
                  value={categoryCode}
                  onChange={pickCategory}
                  options={categories.map((c) => ({ value: c.code, label: c.name }))}
                />
              </Field>
              <Field label="Saldo Normal">
                <Select
                  className="w-full"
                  value={normalBalance}
                  onChange={setNormalBalance}
                  options={[
                    { value: "D", label: "Debit" },
                    { value: "C", label: "Kredit" },
                  ]}
                />
              </Field>
              <Field label="Akun Induk">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  placeholder="Tidak ada"
                  value={parentCode}
                  onChange={setParentCode}
                  options={parentOptions.map((a) => ({ value: a.code, label: `${a.code} ${a.name}` }))}
                />
              </Field>
              <Field label="Kurs / Mata Uang">
                <Select className="w-full" value="IDR" disabled options={[{ value: "IDR", label: "IDR — Rupiah" }]} />
              </Field>
              <Field label="Deskripsi / Catatan" className="col-span-2">
                <textarea
                  className="w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
                  rows={2}
                  placeholder="Opsional — misal: piutang dari pihak berelasi non-usaha"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-bo-ink">Status Awal</h2>
                <div className="mt-0.5 text-xs text-bo-muted">Akun langsung aktif setelah disimpan</div>
              </div>
              <Switch checked={active} onChange={setActive} />
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
          <h2 className="text-sm font-semibold text-bo-ink">Info</h2>
          <p className="mt-2 text-[11px] leading-[1.6] text-bo-muted">
            Akun baru langsung tersedia untuk transaksi. Akun yang sudah dipakai tidak bisa diubah
            tipenya — buat akun baru dan pindahkan saldo via jurnal.
          </p>
        </section>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1 text-[11px] text-bo-muted">
        {label}
        {required ? " *" : ""}
      </div>
      {children}
    </div>
  );
}
