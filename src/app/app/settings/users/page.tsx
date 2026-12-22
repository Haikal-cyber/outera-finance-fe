"use client";

import { useMemo, useState } from "react";
import { Empty, Modal, Select, Skeleton, message } from "antd";
import { Download, Mail, MoreHorizontal, Search, UserPlus, X } from "lucide-react";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { useCompanies, useInviteUser, useRoles, useUpdateMembership, useUsers } from "@/lib/hooks";
import { dateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { MembershipUser } from "@/lib/api";
import { Breadcrumb, StatusDot } from "../_components/shared";

const LIMIT = 20;

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const AVATAR_COLORS = ["bg-[#e8f0fe] text-bo-info", "bg-[#e6f4ea] text-bo-success", "bg-[#fef3e2] text-bo-warning", "bg-[#fdecea] text-bo-danger"];

function statusMeta(s: string, disabled?: boolean) {
  if (disabled) return { label: "Nonaktif", tone: "danger" as const };
  return {
    active: { label: "Aktif", tone: "success" as const },
    invited: { label: "Diundang", tone: "warning" as const },
    disabled: { label: "Nonaktif", tone: "danger" as const },
  }[s] ?? { label: s, tone: "info" as const };
}

export default function UsersRolesPage() {
  const companies = useCompanies();
  const companyName = companies.data?.data.find((c) => c.id === companies.data.current)?.name;
  const users = useUsers();
  const roles = useRoles();
  const invite = useInviteUser();
  const updateMembership = useUpdateMembership();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: "", role_id: "" });
  const [editTarget, setEditTarget] = useState<MembershipUser | null>(null);
  const [editRole, setEditRole] = useState("");

  const rows = useMemo(() => {
    let list = users.data ?? [];
    if (roleFilter) list = list.filter((m) => m.role.id === roleFilter);
    if (statusFilter) list = list.filter((m) => m.user.status === statusFilter);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter((m) => m.user.full_name.toLowerCase().includes(s) || m.user.email.toLowerCase().includes(s));
    }
    return list;
  }, [users.data, roleFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(rows.length / LIMIT));
  const pageRows = rows.slice((page - 1) * LIMIT, page * LIMIT);

  const roleCounts = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const m of users.data ?? []) {
      const cur = map.get(m.role.id) ?? { name: m.role.name, count: 0 };
      cur.count += 1;
      map.set(m.role.id, cur);
    }
    return [...map.values()];
  }, [users.data]);

  const exportCsv = () => {
    const csv = [
      ["Nama", "Email", "Role", "Status", "Terakhir Aktif"].join(","),
      ...rows.map((m) =>
        [m.user.full_name, m.user.email, m.role.name, m.user.status, m.user.last_login_at ?? ""].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "users.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doInvite = async () => {
    if (!inviteForm.email.includes("@") || !inviteForm.role_id) {
      message.warning("Isi email dan role");
      return;
    }
    try {
      await invite.mutateAsync(inviteForm);
      message.success(`Undangan terkirim ke ${inviteForm.email}`);
      setInviteOpen(false);
      setInviteForm({ email: "", role_id: "" });
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal mengundang");
    }
  };

  const saveRole = async () => {
    if (!editTarget) return;
    try {
      await updateMembership.mutateAsync({ id: editTarget.id, role_id: editRole });
      message.success("Role diperbarui");
      setEditTarget(null);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal memperbarui role");
    }
  };

  const toggleDisable = async (m: MembershipUser) => {
    const disabled = m.user.status === "disabled";
    try {
      await updateMembership.mutateAsync({ id: m.id, status: disabled ? "active" : "disabled" });
      message.success(disabled ? "Pengguna diaktifkan" : "Pengguna dinonaktifkan");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Gagal mengubah status");
    }
  };

  return (
    <div>
      <Breadcrumb trail="Pengguna &amp; Role" />

      <div className="mt-1 flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-bo-ink">Pengguna &amp; Role</h1>
          <div className="mt-0.5 text-xs text-bo-muted">
            {companyName ?? ""} · Kelola akses tim
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PillButton icon={<Download className="size-[13px]" />} onClick={exportCsv}>
            Ekspor
          </PillButton>
          <PillButton variant="accent" icon={<UserPlus className="size-3.5" />} onClick={() => setInviteOpen(true)}>
            Undang Pengguna
          </PillButton>
        </div>
      </div>

      {/* role count chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex h-[34px] items-center gap-2 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-ink">
          <Search className="size-3.5 text-bo-receding" />
          <input
            className="w-40 bg-transparent text-xs outline-none placeholder:text-bo-receding"
            placeholder="Cari nama / email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X className="size-3 text-bo-muted" />
            </button>
          )}
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Role:
          <Select
            variant="borderless"
            size="small"
            className="min-w-24"
            value={roleFilter}
            onChange={(v) => {
              setRoleFilter(v);
              setPage(1);
            }}
            options={[{ value: "", label: "Semua" }, ...(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))]}
          />
        </div>
        <div className="flex h-[34px] items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3 text-xs text-bo-muted">
          Status:
          <Select
            variant="borderless"
            size="small"
            className="min-w-24"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { value: "", label: "Semua" },
              { value: "active", label: "Aktif" },
              { value: "invited", label: "Diundang" },
              { value: "disabled", label: "Nonaktif" },
            ]}
          />
        </div>
        <div className="mx-1 h-4 w-px bg-bo-border" />
        {roleCounts.map((r) => (
          <div key={r.name} className="flex h-[34px] items-center gap-1.5 rounded-full bg-bo-canvas px-3 text-xs text-bo-muted">
            <span className="font-medium text-bo-ink">{r.name}</span>· {r.count}
          </div>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-bo-border bg-bo-surface">
        <table className="w-full">
          <thead>
            <tr className="border-b border-bo-border bg-bo-canvas">
              <th className="w-[48px] px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">No</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Pengguna</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Email</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Role</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Status</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Terakhir Aktif</th>
              <th className="w-14 px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.64px] text-bo-ink">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8">
                  <Skeleton active paragraph={{ rows: 3 }} />
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10">
                  <Empty description="Belum ada pengguna" />
                </td>
              </tr>
            ) : (
              pageRows.map((m, i) => {
                const st = statusMeta(m.user.status);
                return (
                  <tr key={m.id} className="border-b border-bo-border last:border-0">
                    <td className="px-4 py-3 text-[13px] text-bo-muted">
                      {(page - 1) * LIMIT + i + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", AVATAR_COLORS[i % AVATAR_COLORS.length])}>
                          {initials(m.user.full_name)}
                        </div>
                        <span className="text-[13px] font-medium text-bo-ink">{m.user.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-bo-muted">{m.user.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-bo-canvas px-2.5 py-0.5 text-[11px] text-bo-ink">{m.role.name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot tone={st.tone}>{st.label}</StatusDot>
                    </td>
                    <td className="px-4 py-3 text-xs text-bo-muted">{m.user.last_login_at ? dateTime(m.user.last_login_at) : "—"}</td>
                    <td className="px-4 py-3">
                      <Select
                        variant="borderless"
                        size="small"
                        className="w-8"
                        labelRender={() => <MoreHorizontal className="size-4 text-bo-muted" />}
                        suffixIcon={null}
                        onChange={(v) => {
                          if (v === "role") {
                            setEditTarget(m);
                            setEditRole(m.role.id);
                          } else {
                            void toggleDisable(m);
                          }
                        }}
                        options={[
                          { value: "role", label: "Ubah Role" },
                          { value: "toggle", label: m.user.status === "disabled" ? "Aktifkan" : "Nonaktifkan" },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-bo-border px-4 py-3">
          <div className="text-xs text-bo-muted">
            ✓ Role menentukan izin akses tiap modul · Menampilkan {pageRows.length} dari {rows.length} pengguna
          </div>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={cn(
                  "flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs",
                  p === page ? "bg-bo-accent text-white" : "border border-bo-border bg-bo-surface text-bo-muted",
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Invite modal */}
      <Modal
        open={inviteOpen}
        onCancel={() => setInviteOpen(false)}
        onOk={doInvite}
        confirmLoading={invite.isPending}
        okText="Kirim Undangan"
        cancelText="Batal"
        title="Undang Pengguna"
        width={420}
      >
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <FieldLabel required>Email</FieldLabel>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-bo-receding" />
              <input
                className={cn(inputCls, "pl-9")}
                type="email"
                placeholder="nama@perusahaan.co.id"
                value={inviteForm.email}
                onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <FieldLabel required>Role</FieldLabel>
            <Select
              className="w-full"
              placeholder="Pilih role"
              value={inviteForm.role_id || undefined}
              onChange={(v) => setInviteForm((f) => ({ ...f, role_id: v }))}
              options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))}
            />
          </div>
          <p className="text-[11px] leading-relaxed text-bo-muted">
            Pengguna harus sudah terdaftar di OUTERA dengan email tersebut. Role menentukan modul yang dapat diakses.
          </p>
        </div>
      </Modal>

      {/* Edit role modal */}
      <Modal
        open={!!editTarget}
        onCancel={() => setEditTarget(null)}
        onOk={saveRole}
        confirmLoading={updateMembership.isPending}
        okText="Simpan"
        cancelText="Batal"
        title={`Ubah Role — ${editTarget?.user.full_name ?? ""}`}
        width={380}
      >
        <div className="mt-4">
          <FieldLabel>Role</FieldLabel>
          <Select
            className="w-full"
            value={editRole}
            onChange={setEditRole}
            options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))}
          />
        </div>
      </Modal>
    </div>
  );
}
