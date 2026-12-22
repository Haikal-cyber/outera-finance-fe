"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Empty, Input, Modal, Popover, Select, Skeleton, message } from "antd";
import { ArrowLeftRight, Download, Ellipsis, Funnel, Plus } from "lucide-react";
import { PillButton } from "@/components/app-ui";
import {
  useCashAccounts,
  useCashBankSummary,
  useCashTransactions,
  useCreateCashAccount,
  useCreateCoaAccount,
  useDeleteCashAccount,
  usePostingAccounts,
  useUpdateCashAccount,
} from "@/lib/hooks";
import { dateFmt, rp, toNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { CashBankAccount } from "@/lib/api";

const TYPE_LABEL: Record<string, string> = {
  bank: "Bank",
  cash: "Kas",
  giro: "Giro",
};

function accLabel(a: CashBankAccount): string {
  return a.bank_name ? `${a.bank_name} — ${a.account.name}` : a.account.name;
}

export default function CashBankAccountsPage() {
  const router = useRouter();
  const [typeFilter, setTypeFilter] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [newOpen, setNewOpen] = useState(false);

  const { data: accounts, isLoading } = useCashAccounts();
  const { data: summary } = useCashBankSummary();

  const filtered = useMemo(
    () => (accounts ?? []).filter((a) => !typeFilter || a.type === typeFilter),
    [accounts, typeFilter],
  );

  const total = toNum(summary?.total ?? 0);
  const selected = (accounts ?? []).find((a) => a.id === selectedId) ?? filtered[0];

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ["Nama Akun", "Kode GL", "Tipe", "No. Rekening", "Saldo"].join(","),
      ...filtered.map((a) =>
        [
          esc(accLabel(a)),
          esc(a.account.code),
          TYPE_LABEL[a.type] ?? a.type,
          esc(a.account_no ?? ""),
          String(a.balance ?? 0),
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "akun-kas-bank.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Cash &amp; Bank <span className="mx-1 text-bo-receding">/</span> Akun Kas &amp; Bank
      </div>

      <div className="mt-1 flex items-end justify-between">
        <h1 className="font-display text-xl font-semibold text-bo-ink">Kas &amp; Bank</h1>
        <div className="flex items-center gap-2">
          <PillButton icon={<ArrowLeftRight className="size-[13px]" />} onClick={() => router.push("/app/cash-bank/transfers")}>
            Transfer
          </PillButton>
          <Popover
            open={filterOpen}
            onOpenChange={setFilterOpen}
            trigger="click"
            placement="bottomRight"
            content={
              <div className="w-56 p-1">
                <div className="mb-1 text-[11px] text-bo-muted">Tipe akun</div>
                <Select
                  className="w-full"
                  value={typeFilter}
                  onChange={setTypeFilter}
                  options={[
                    { value: "", label: "Semua" },
                    { value: "bank", label: "Bank" },
                    { value: "cash", label: "Kas" },
                    { value: "giro", label: "Giro" },
                  ]}
                />
              </div>
            }
          >
            <PillButton icon={<Funnel className="size-[13px]" />}>
              Filter{typeFilter ? " •" : ""}
            </PillButton>
          </Popover>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton variant="accent" icon={<Plus className="size-3.5" />} onClick={() => setNewOpen(true)}>
            Akun Baru
          </PillButton>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mb-3 mt-4 grid grid-cols-4 gap-3">
        <StatCard label="Total Kas & Bank" value={rp(total)} color="text-bo-ink" />
        <StatCard label="Bank" value={`${summary?.bank_count ?? 0} akun`} color="text-bo-info" />
        <StatCard label="Kas" value={`${summary?.cash_count ?? 0} akun`} color="text-bo-body" />
        <StatCard label="Belum direkonsiliasi" value={rp(summary?.unreconciled_total ?? 0)} color="text-bo-warning" />
      </div>

      {/* Account cards */}
      {isLoading ? (
        <div className="mb-3 grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-bo-border bg-bo-surface p-4">
              <Skeleton active paragraph={{ rows: 3 }} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mb-3 rounded-xl border border-bo-border bg-bo-surface py-12">
          <Empty description="Belum ada akun kas & bank" />
        </div>
      ) : (
        <div className="mb-3 grid grid-cols-2 gap-3">
          {filtered.map((a) => (
            <AccountCard
              key={a.id}
              account={a}
              total={total}
              selected={selected?.id === a.id}
              onSelect={() => setSelectedId(a.id)}
            />
          ))}
        </div>
      )}

      {/* Mutasi terakhir */}
      {selected && <RecentMutations account={selected} />}

      <NewAccountModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}

function AccountCard({
  account: a,
  total,
  selected,
  onSelect,
}: {
  account: CashBankAccount;
  total: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const updateAcc = useUpdateCashAccount(a.id);
  const deleteAcc = useDeleteCashAccount();
  const bal = toNum(a.balance ?? 0);
  const share = total > 0 && bal > 0 ? Math.min(100, Math.round((bal / total) * 100)) : 0;

  const toggleActive = async () => {
    try {
      await updateAcc.mutateAsync({ is_active: a.is_active === false });
      message.success(a.is_active === false ? "Akun diaktifkan kembali" : "Akun dinonaktifkan — histori tetap utuh");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal mengubah status akun");
    }
  };

  const doDelete = () => {
    Modal.confirm({
      title: `Hapus ${accLabel(a)}?`,
      content: "Akun kas/bank dihapus dari daftar. Hanya bisa untuk akun tanpa riwayat transaksi.",
      okText: "Hapus",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      onOk: async () => {
        try {
          await deleteAcc.mutateAsync(a.id);
          message.success("Akun kas/bank dihapus");
        } catch (e) {
          Modal.confirm({
            title: "Tidak bisa dihapus",
            content: `${e instanceof Error ? e.message : "Akun memiliki riwayat"}. Nonaktifkan saja?`,
            okText: "Nonaktifkan",
            cancelText: "Batal",
            onOk: () => updateAcc.mutateAsync({ is_active: false }).then(() => message.success("Akun dinonaktifkan")),
          });
        }
      },
    });
  };

  return (
    <div
      onClick={onSelect}
      className={cn(
        "cursor-pointer rounded-xl border bg-bo-surface p-4 text-left transition-colors",
        selected ? "border-bo-accent" : "border-bo-border hover:border-bo-accent/50",
        a.is_active === false && "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-medium text-bo-ink">{accLabel(a)}</div>
          <div className="mt-0.5 text-[11px] text-bo-muted">
            {a.account.code} · {TYPE_LABEL[a.type] ?? a.type}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px]",
              a.is_active === false ? "bg-bo-canvas text-bo-muted" : "bg-[#e6f4ea] text-bo-success",
            )}
          >
            {a.is_active === false ? "Nonaktif" : "Aktif"}
          </span>
          <Popover
            trigger="click"
            placement="bottomRight"
            content={
              <div className="flex w-[170px] flex-col py-1">
                <button
                  className="rounded px-2 py-1.5 text-left text-xs text-bo-ink hover:bg-bo-canvas"
                  onClick={(e) => { e.stopPropagation(); toggleActive(); }}
                >
                  {a.is_active === false ? "Aktifkan kembali" : "Nonaktifkan"}
                </button>
                <button
                  className="rounded px-2 py-1.5 text-left text-xs text-bo-danger hover:bg-bo-canvas"
                  onClick={(e) => { e.stopPropagation(); doDelete(); }}
                >
                  Hapus akun
                </button>
              </div>
            }
          >
            <button
              className="rounded-md p-1 text-bo-muted hover:bg-bo-canvas hover:text-bo-ink"
              onClick={(e) => e.stopPropagation()}
            >
              <Ellipsis className="size-4" />
            </button>
          </Popover>
        </div>
      </div>
      <div
        className={cn(
          "mt-3.5 text-2xl tracking-[-0.24px]",
          bal < 0 ? "text-bo-danger" : "text-bo-ink",
        )}
      >
        {bal < 0 ? `- ${rp(Math.abs(bal))}` : rp(bal)}
      </div>
      <div className="mt-2.5 flex items-center gap-3.5 text-[11px]">
        <span className="text-bo-muted">
          Mutasi terakhir: {a.last_txn_date ? dateFmt(a.last_txn_date) : "—"}
        </span>
        <span className="ml-auto text-bo-info">Lihat mutasi →</span>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-bo-border">
        <div className="h-full rounded-full bg-bo-accent" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

function RecentMutations({ account }: { account: CashBankAccount }) {
  const { data, isLoading } = useCashTransactions({ cash_account_id: account.id, limit: 6 });
  const rows = data?.data ?? [];

  return (
    <div className="overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
      <div className="border-b border-bo-border px-[18px] py-3 text-sm font-semibold text-bo-ink">
        Mutasi Terakhir — {accLabel(account)}
      </div>
      <div className="px-[18px] py-1.5">
        {isLoading ? (
          <div className="py-3">
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          </div>
        ) : rows.length === 0 ? (
          <div className="py-6 text-center text-xs text-bo-muted">Belum ada mutasi pada akun ini</div>
        ) : (
          rows.map((r) => {
            const isIn = r.direction === "in";
            return (
              <div
                key={r.id}
                className="flex items-center gap-4 border-b border-bo-border py-2.5 text-xs last:border-0"
              >
                <span className="w-[100px] text-bo-muted">{dateFmt(r.txn_date)}</span>
                <span className="flex-1 text-bo-body">
                  {r.description ?? r.contact?.name ?? r.doc_no}
                </span>
                <span className={cn("font-medium", isIn ? "text-bo-success" : "text-bo-danger")}>
                  {isIn ? "+" : "-"} {rp(r.amount)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function NewAccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: glAccounts } = usePostingAccounts();
  const { data: cashAccounts } = useCashAccounts();
  const create = useCreateCashAccount();
  const createGl = useCreateCoaAccount();
  const [accountId, setAccountId] = useState<string>();
  const [type, setType] = useState("bank");
  const [bankName, setBankName] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [glForm, setGlForm] = useState(false);
  const [glCode, setGlCode] = useState("");
  const [glName, setGlName] = useState("");

  const glOptions = useMemo(() => {
    const used = new Set((cashAccounts ?? []).map((c) => c.account_id));
    return (glAccounts ?? [])
      .filter((a) => a.code.startsWith("1-11") && !used.has(a.id))
      .map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` }));
  }, [glAccounts, cashAccounts]);

  const nextGlCode = useMemo(() => {
    const nums = (glAccounts ?? [])
      .map((a) => a.code)
      .filter((c) => /^1-11\d{2}$/.test(c))
      .map((c) => parseInt(c.slice(4), 10));
    return `1-11${Math.max(...nums, 0) + 10}`;
  }, [glAccounts]);

  const submitGl = async () => {
    if (!/^\d-\d{4}$/.test(glCode)) {
      message.warning("Kode harus format x-xxxx (mis. 1-1150)");
      return;
    }
    if (!glCode.startsWith("1-11")) {
      message.warning("Akun kas/bank harus di range 1-11xx");
      return;
    }
    if (!glName.trim()) {
      message.warning("Nama akun wajib diisi");
      return;
    }
    try {
      const created = await createGl.mutateAsync({
        code: glCode, name: glName.trim(),
        category_code: "ASSET", parent_code: "1-1000", normal_balance: "D",
      });
      message.success(`Akun GL ${glCode} dibuat`);
      setAccountId(created.id);
      if (!bankName) setBankName(glName.trim().replace(/^Bank\s+/i, ""));
      setGlForm(false); setGlCode(""); setGlName("");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal membuat akun GL");
    }
  };

  const submit = async () => {
    if (!accountId) {
      message.warning("Pilih akun GL terlebih dahulu");
      return;
    }
    try {
      await create.mutateAsync({
        account_id: accountId,
        type,
        bank_name: bankName || undefined,
        account_no: accountNo || undefined,
      });
      message.success("Akun kas & bank dibuat");
      setAccountId(undefined);
      setBankName("");
      setAccountNo("");
      onClose();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal membuat akun");
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={submit}
      okText="Buat Akun"
      cancelText="Batal"
      confirmLoading={create.isPending}
      title="Akun Kas & Bank Baru"
      width={420}
    >
      <div className="flex flex-col gap-3 pt-2">
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Akun GL *</div>
          <Select
            showSearch
            optionFilterProp="label"
            className="w-full"
            placeholder="Pilih akun GL (aset kas/bank)"
            value={accountId}
            onChange={setAccountId}
            options={glOptions}
            notFoundContent={
              <div className="px-3 py-2 text-xs text-bo-muted">
                Semua akun kas/bank (1-11xx) sudah terdaftar.
                <br />
                Buat akun GL baru lewat tombol di bawah.
              </div>
            }
          />
          {!glForm ? (
            <button
              type="button"
              className="mt-1.5 self-start text-[12px] font-medium text-bo-accent hover:underline"
              onClick={() => { setGlForm(true); setGlCode(nextGlCode); }}
            >
              + Buat akun GL baru
            </button>
          ) : (
            <div className="mt-2 flex flex-col gap-2 rounded-lg border border-bo-border bg-bo-canvas p-3">
              <div className="text-[11px] font-medium text-bo-ink">Akun GL baru (kas/bank)</div>
              <div className="flex gap-2">
                <Input
                  className="w-[110px]"
                  value={glCode}
                  onChange={(e) => setGlCode(e.target.value)}
                  placeholder="1-1150"
                />
                <Input
                  className="flex-1"
                  value={glName}
                  onChange={(e) => setGlName(e.target.value)}
                  placeholder="cth. Bank CIMB Niaga"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-bo-receding">
                  Kategori Aset · parent 1-1000 · range 1-11xx
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    className="text-[12px] text-bo-muted hover:text-bo-ink"
                    onClick={() => setGlForm(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={createGl.isPending}
                    className="rounded-md bg-bo-accent px-2.5 py-1 text-[12px] font-medium text-white disabled:opacity-50"
                    onClick={submitGl}
                  >
                    Buat
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Tipe *</div>
          <Select
            className="w-full"
            value={type}
            onChange={setType}
            options={[
              { value: "bank", label: "Bank" },
              { value: "cash", label: "Kas" },
              { value: "giro", label: "Giro" },
            ]}
          />
        </div>
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">Nama bank</div>
          <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="cth. BCA" />
        </div>
        <div>
          <div className="mb-1 text-[11px] text-bo-muted">No. rekening</div>
          <Input value={accountNo} onChange={(e) => setAccountNo(e.target.value)} placeholder="cth. 8822110044" />
        </div>
      </div>
    </Modal>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-[10px] border border-bo-border bg-bo-surface px-4 py-3">
      <div className="text-[11px] text-bo-muted">{label}</div>
      <div className={cn("mt-1 text-[15px] font-medium", color)}>{value}</div>
    </div>
  );
}
