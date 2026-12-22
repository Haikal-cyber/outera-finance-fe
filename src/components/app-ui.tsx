import { cn } from "@/lib/cn";
import type { DocStatus } from "@/lib/api";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold text-bo-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-bo-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  actions,
  children,
  className,
  padded = true,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={cn("rounded-xl border border-bo-border bg-bo-surface", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between border-b border-bo-border px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-bo-ink">{title}</h2>
            {subtitle && <p className="text-xs text-bo-muted">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={padded ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

export function Metric({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: string;
  hint?: string;
  loading?: boolean;
}) {
  return (
    <div className="rounded-xl border border-bo-border bg-bo-surface p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-bo-muted">{label}</div>
      {loading ? (
        <div className="mt-2 h-7 w-32 animate-pulse rounded bg-bo-canvas" />
      ) : (
        <div className="mt-1.5 font-display text-2xl font-semibold text-bo-ink">{value}</div>
      )}
      {hint && !loading && <div className="mt-1 text-xs text-bo-receding">{hint}</div>}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-bo-sand text-bo-muted",
  posted: "bg-[#e6f4ea] text-[#2f9e44]",
  partial: "bg-[#fff4e5] text-bo-warning",
  partially_paid: "bg-[#fff4e5] text-bo-warning",
  paid: "bg-[#e6f4ea] text-[#2f9e44]",
  overdue: "bg-[#fdeaea] text-bo-danger",
  void: "bg-[#fdeaea] text-bo-danger",
  cancelled: "bg-[#fdeaea] text-bo-danger",
  sent: "bg-[#e3ebff] text-bo-accent",
  accepted: "bg-[#e6f4ea] text-[#2f9e44]",
  rejected: "bg-[#fdeaea] text-bo-danger",
  converted: "bg-[#e6f4ea] text-[#2f9e44]",
  expired: "bg-[#fdeaea] text-bo-danger",
  open: "bg-[#e3ebff] text-bo-accent",
  confirmed: "bg-[#fff4e5] text-bo-warning",
  fulfilled: "bg-[#e6f4ea] text-[#2f9e44]",
  shipped: "bg-[#e3ebff] text-bo-accent",
  delivered: "bg-[#e6f4ea] text-[#2f9e44]",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  posted: "Posted",
  partial: "Sebagian",
  partially_paid: "Sebagian",
  paid: "Lunas",
  overdue: "Jatuh Tempo",
  void: "Void",
  cancelled: "Dibatalkan",
  sent: "Terkirim",
  accepted: "Diterima",
  rejected: "Ditolak",
  converted: "Dikonversi",
  expired: "Kedaluwarsa",
  open: "Open",
  confirmed: "Dikonfirmasi",
  fulfilled: "Selesai",
  shipped: "Perjalanan",
  delivered: "Terkirim",
};

/** Derived display status: posted/partial invoices past due_date with outstanding show "overdue". */
export function displayStatus(
  status: string,
  dueDate?: string | null,
  outstanding?: string | number,
): string {
  if (
    (status === "posted" || status === "partial") &&
    dueDate &&
    Number(outstanding ?? 0) > 0 &&
    new Date(dueDate).getTime() < Date.now()
  ) {
    return "overdue";
  }
  return status;
}

export function StatusBadge({ status }: { status: DocStatus | string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        STATUS_STYLES[status] ?? "bg-bo-canvas text-bo-muted",
      )}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

/** Pill button ala Wonder: rounded-full h-9 px-3.5 text-[13px]. */
export function PillButton({
  variant = "outline",
  icon,
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "outline" | "accent" | "ghost";
  icon?: React.ReactNode;
}) {
  return (
    <button
      className={cn(
        "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "outline" && "border border-bo-border bg-bo-surface text-bo-ink hover:bg-bo-canvas",
        variant === "accent" && "bg-bo-accent text-white hover:opacity-90",
        variant === "ghost" && "text-bo-muted hover:bg-bo-canvas",
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

/** Input standar desain: h-[38px] rounded-lg border bo-border. */
export const inputCls =
  "h-[38px] w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent";

export function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="mb-1.5 block text-[11px] font-medium text-bo-muted">
      {children}
      {required && <span className="text-bo-danger"> *</span>}
    </label>
  );
}

/** Placeholder route — dipakai stub pages agar nav tidak mati sebelum modul diimplementasi. */
export function ModulePlaceholder({
  title,
  description,
  endpoints,
}: {
  title: string;
  description: string;
  endpoints?: string[];
}) {
  return (
    <div>
      <PageHeader title={title} subtitle={description} />
      <Panel className="max-w-2xl">
        <div className="text-sm text-bo-muted">
          <p>Halaman ini belum diimplementasi — struktur route sudah disiapkan.</p>
          {endpoints && endpoints.length > 0 && (
            <p className="mt-2">
              Endpoint backend tersedia:{" "}
              {endpoints.map((e) => (
                <code key={e} className="mr-1 rounded bg-bo-canvas px-1.5 py-0.5 text-xs text-bo-ink">
                  {e}
                </code>
              ))}
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
