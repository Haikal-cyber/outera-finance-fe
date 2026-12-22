"use client";

import { useMemo, useState } from "react";
import { DatePicker, Empty, Select, Skeleton } from "antd";
import { Download, Funnel, Search, X } from "lucide-react";
import dayjs from "dayjs";
import { PillButton } from "@/components/app-ui";
import { useAuditLogs, useCompanies, useUsers } from "@/lib/hooks";
import { dateTime } from "@/lib/format";
import { PageBtn } from "../accounting/_components/shared";
import { StatusDot } from "../settings/_components/shared";

const LIMIT = 20;

const ACTION_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "create", label: "CREATE" },
  { value: "update", label: "UPDATE" },
  { value: "delete", label: "DELETE" },
  { value: "post", label: "POST" },
  { value: "close", label: "CLOSE" },
  { value: "login", label: "LOGIN" },
];

const ACTION_TONE: Record<string, "success" | "info" | "warning" | "danger"> = {
  create: "success",
  update: "info",
  post: "info",
  close: "warning",
  delete: "danger",
  void: "danger",
  login: "info",
};

export default function AuditTrailPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const users = useUsers();

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [userId, setUserId] = useState("");
  const [month, setMonth] = useState<dayjs.Dayjs | null>(dayjs());
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      search: search || undefined,
      action: action || undefined,
      user_id: userId || undefined,
      from: month?.startOf("month").format("YYYY-MM-DD"),
      to: month?.endOf("month").format("YYYY-MM-DD"),
      page,
      limit: LIMIT,
    }),
    [search, action, userId, month, page],
  );

  const logs = useAuditLogs(params);
  const data = logs.data?.data ?? [];
  const meta = logs.data?.meta;
  const totalPages = meta?.total_pages ?? 1;

  const resetPage = () => setPage(1);

  const exportCsv = () => {
    const csv = [
      ["Waktu", "Pengguna", "Aksi", "Entitas", "Detail", "IP"].join(","),
      ...data.map((l) =>
        [
          dateTime(l.created_at),
          l.user?.full_name ?? "system",
          l.action,
          l.entity,
          (l.summary ?? "").replaceAll(",", ";"),
          l.ip ?? "",
        ].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `audit-trail-${dayjs().format("YYYYMMDD")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="text-xs text-bo-muted">
        Settings <span className="mx-1 text-bo-receding">/</span> Audit Trail
      </div>

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Audit Trail</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Log aktivitas sistem — {month?.format("MMMM YYYY") ?? "Semua waktu"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Funnel className="size-[13px]" />}>
            Filter{month || action || userId ? " •" : ""}
          </PillButton>
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor Log
          </PillButton>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
          <Search className="size-3.5 text-bo-receding" />
          <input
            className="w-44 bg-transparent text-xs outline-none placeholder:text-bo-receding"
            placeholder="Cari pengguna / aksi…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X className="size-3 text-bo-muted" />
            </button>
          )}
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Tipe:
          <Select
            variant="borderless"
            size="small"
            className="min-w-24"
            value={action}
            onChange={(v) => {
              setAction(v);
              resetPage();
            }}
            options={ACTION_OPTIONS}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Periode:
          <DatePicker
            picker="month"
            variant="borderless"
            size="small"
            allowClear
            className="w-32"
            value={month}
            onChange={(v) => {
              setMonth(v);
              resetPage();
            }}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Pengguna:
          <Select
            variant="borderless"
            size="small"
            className="min-w-24"
            value={userId}
            onChange={(v) => {
              setUserId(v);
              resetPage();
            }}
            options={[
              { value: "", label: "Semua" },
              ...(users.data ?? []).map((m) => ({ value: m.user.id, label: m.user.full_name })),
            ]}
          />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border bg-bo-canvas">
              <th className="w-[48px] px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">No</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Waktu</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Pengguna</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Aksi</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Entitas</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Detail</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8">
                  <Skeleton active paragraph={{ rows: 4 }} />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10">
                  <Empty description="Belum ada aktivitas tercatat" />
                </td>
              </tr>
            ) : (
              data.map((l, i) => (
                <tr key={l.id} className="border-b border-bo-border last:border-0">
                  <td className="px-4 py-3 text-xs text-bo-muted">{(page - 1) * LIMIT + i + 1}</td>
                  <td className="px-4 py-3 font-mono text-xs text-bo-muted">{dateTime(l.created_at)}</td>
                  <td className="px-4 py-3 text-[13px] font-medium text-bo-ink">
                    {l.user?.full_name ?? "system"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusDot tone={ACTION_TONE[l.action] ?? "info"}>{l.action.toUpperCase()}</StatusDot>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-bo-ink">{l.entity}</td>
                  <td className="px-4 py-3 text-xs text-bo-muted">{l.summary ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-bo-muted">{l.ip ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            ✓ Log immutable — tidak dapat diubah atau dihapus · retensi 2 tahun · Menampilkan {data.length}
            {meta ? ` dari ${meta.total}` : ""} entri
          </div>
          <div className="flex items-center gap-1.5">
            <PageBtn disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ←
            </PageBtn>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
              <PageBtn key={p} active={p === page} onClick={() => setPage(p)}>
                {p}
              </PageBtn>
            ))}
            <PageBtn disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              →
            </PageBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
