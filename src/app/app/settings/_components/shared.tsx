"use client";

import { Switch } from "antd";
import { cn } from "@/lib/cn";

export function Breadcrumb({ trail }: { trail: string }) {
  return (
    <div className="text-xs text-bo-muted">
      Settings <span className="mx-1 text-bo-receding">/</span> {trail}
    </div>
  );
}

export function Card({
  title,
  children,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-bo-border bg-bo-surface p-[18px]", className)}>
      {title && <h2 className="mb-4 text-[13px] font-medium text-bo-ink">{title}</h2>}
      {children}
    </section>
  );
}

export function RailNote({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-bo-border bg-bo-canvas p-4">
      <div className="mb-2 text-xs font-medium text-bo-ink">{title}</div>
      <div className="text-xs leading-relaxed text-bo-muted">{children}</div>
    </div>
  );
}

export function ToggleRow({
  label,
  note,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  note?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div>
        <div className="text-[13px] text-bo-ink">{label}</div>
        {note && <div className="mt-0.5 text-[11px] text-bo-muted">{note}</div>}
      </div>
      <Switch size="small" checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

export function StatusDot({ tone = "success", children }: { tone?: "success" | "warning" | "info" | "danger"; children: React.ReactNode }) {
  const cls = {
    success: "bg-[#e6f4ea] text-bo-success",
    warning: "bg-[#fef3e2] text-bo-warning",
    info: "bg-[#e8f0fe] text-bo-info",
    danger: "bg-[#fdecea] text-bo-danger",
  }[tone];
  return <span className={cn("rounded-full px-2.5 py-0.5 text-[11px]", cls)}>{children}</span>;
}
