"use client";

import { Dropdown } from "antd";
import { Bell, ChevronDown, ChevronRight, LogOut, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { useCompanies, useMe, useSelectCompany } from "@/lib/hooks";
import { ALL_ROUTES, isGroup, NAV, type NavGroup, type NavItem } from "./nav";
/** Ikon aksi cepat — chip rounded-square biru + glyph putih, khas Outera (selaras LogoMark). */
function ActionIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width={15} height={15} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5.5" fill="#1D5AFF" />
      {children}
    </svg>
  );
}

const matchesHref = (pathname: string, href?: string) =>
  !!href &&
  (href === "/app"
    ? pathname === "/app"
    : pathname === href || pathname.startsWith(`${href}/`));

// Hanya satu item aktif: href dengan prefix-match terpanjang menang,
// agar "/app/settings" tidak ikut aktif di halaman "/app/settings/users".
const activeHref = (pathname: string) =>
  ALL_ROUTES.filter((h) => matchesHref(pathname, h)).sort((a, b) => b.length - a.length)[0];

const isActive = (pathname: string, href?: string) => !!href && href === activeHref(pathname);

const groupActive = (pathname: string, g: NavGroup) =>
  g.items.some((i) => isActive(pathname, i.href));

/** Logo mark Outera — SVG verbatim dari desain Wonder (artboard "Sales Invoice List", node `sub.keg`). */
function LogoMark() {
  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-bo-accent text-bo-accent-ink">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="93.32 64 351.3 353.2" width="100%" height="100%">
        <defs>
          <linearGradient id="outera-mark-g0" x1="32.51" x2="45.91" y1="26.39" y2="39.66" gradientTransform="scale(6.4)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff" offset="0" />
            <stop stopColor="#fff" offset=".5469" />
            <stop stopColor="#B8D0FD" offset="1" />
          </linearGradient>
          <linearGradient id="outera-mark-g1" x1="47.42" x2="38.63" y1="48.88" y2="38.44" gradientTransform="scale(6.4)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff" />
            <stop stopColor="#B8D0FD" offset="1" />
          </linearGradient>
        </defs>
        <path d="m369.4 184.3-39.87-30.98c-10.24-8-22.78-11.97-35.71-11.97h-47.36c-23.94 0-46.02 9.984-62.08 26.62l-9.152 9.408c-15.62 15.87-24.77 36.93-24.77 58.62v23.36c0 16 7.296 30.34 19.46 39.42l39.74 29.95c10.5 7.872 23.04 12.35 36.03 12.35h47.81c22.85 0 44.42-10.5 60.29-26.69l8.512-8.768c15.94-16.58 25.22-37.7 25.22-58.24v-26.5c0-15.04-7.104-28.03-18.11-36.61z" fill="#fff" />
        <path d="m326.9 155.6c-8.896-9.28-21.06-14.27-33.41-14.27h-47.04c-23.94 0-46.46 9.984-62.59 26.62l-8.576 9.408c-15.68 15.87-24.83 36.93-24.83 58.62v22.66c0 16.7 7.232 31.55 19.46 40.58l40.06 29.18c-6.848-12.54-9.984-28.22-9.984-46.98 0-16.26 2.176-30.66 5.056-42.18 6.912-29.7 29.76-50.62 53.57-50.62h79.42c0.128-13.76-3.392-24.64-11.14-33.02z" fill="url(#outera-mark-g0)" />
        <path d="m369.4 184.8-40.83-31.3c7.04 9.408 9.92 21.57 9.92 38.46 0 20.1-3.584 38.21-8.384 53.06-8.192 26.11-31.62 43.78-54.59 44.67l-75.07 4.096c0.896 13.95 5.888 28.22 13.82 36.03 8.448 6.912 20.29 11.07 31.42 11.07h47.81c22.85 0 44.42-10.56 60.29-26.75l8.064-8.32c16.45-17.02 25.41-38.14 25.41-58.24v-26.69c0.256-15.04-7.104-27.65-17.86-36.1z" fill="url(#outera-mark-g1)" />
        <path d="m258.6 188.6c-24.9 0-46.66 20.93-53.57 50.62-2.688 12.35-4.8 26.43-4.8 41.6 0 4.864 0 9.152 0.576 13.06l75.14-4.544c23.04-1.216 46.46-18.5 54.14-44.03 4.608-15.49 8.384-33.15 8.384-52.35 0-1.408 0-2.88-0.256-4.288l-79.62-0.064z" fill="#1D5AFF" />
      </svg>
    </div>
  );
}

function NavLink({
  pathname,
  item,
  collapsed,
  suppressActive,
}: {
  pathname: string;
  item: NavItem;
  collapsed?: boolean;
  /** Ada grup yang terbuka — highlight link langsung diredam agar hanya satu menu tampak aktif. */
  suppressActive?: boolean;
}) {
  const active = isActive(pathname, item.href) && !suppressActive;
  const Icon = item.icon;
  const cls = cn(
    "flex items-center gap-2.5 rounded-[10px] text-[15px] outline-none",
    collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2.5",
    active
      ? "bg-bo-cream font-medium text-bo-accent"
      : "text-[#4b5563] hover:bg-bo-canvas hover:text-bo-ink",
  );
  if (!item.href) {
    return (
      <span className={cn(cls, "cursor-not-allowed text-bo-muted opacity-50")} title={item.label}>
        <Icon size={22} strokeWidth={2} className="shrink-0" />
        {!collapsed && item.label}
      </span>
    );
  }
  return (
    <Link href={item.href} className={cls} title={collapsed ? item.label : undefined}>
      <Icon size={22} strokeWidth={2} className="shrink-0" />
      {!collapsed && item.label}
    </Link>
  );
}

function NavSubItem({ pathname, item }: { pathname: string; item: NavItem }) {
  if (!item.href || item.disabled) {
    return (
      <span className="block cursor-not-allowed rounded-[10px] px-3.5 py-2 text-sm text-bo-muted opacity-50 outline-none">
        {item.label}
      </span>
    );
  }
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      className={cn(
        "block rounded-[10px] px-3.5 py-2 text-sm outline-none",
        active
          ? "bg-bo-cream font-medium text-bo-accent"
          : "text-[#4b5563] hover:bg-bo-canvas hover:text-bo-ink",
      )}
    >
      {item.label}
    </Link>
  );
}

function NavGroupBlock({
  pathname,
  group,
  open,
  collapsed,
  onToggle,
}: {
  pathname: string;
  group: NavGroup;
  /** Grup yang terbuka — state diangkat ke AppShell agar maksimal satu grup terbuka (accordion). */
  open: boolean;
  /** Sidebar rail ikon: grup tampil ikon saja, klik membuka sidebar + grup ini. */
  collapsed?: boolean;
  onToggle: () => void;
}) {
  const Icon = group.icon;
  const showItems = !collapsed && open;
  const Chevron = showItems ? ChevronDown : ChevronRight;
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        title={collapsed ? group.label : undefined}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-[10px] text-left text-[15px] outline-none",
          collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2.5",
          open
            ? "bg-bo-cream font-medium text-bo-accent"
            : "text-[#4b5563] hover:bg-bo-canvas hover:text-bo-ink",
        )}
      >
        <Icon size={22} strokeWidth={2} className="shrink-0" />
        {!collapsed && <span className="flex-1">{group.label}</span>}
        {!collapsed && <Chevron size={16} strokeWidth={2} className="ml-auto" />}
      </button>
      {showItems && (
        <div className="mb-0.5 ml-5 mt-1 flex flex-col gap-0.5 border-l border-bo-border pl-2">
          {group.items.map((item) => (
            <NavSubItem key={item.label} pathname={pathname} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Chip company + periode di atas nav — mirror desain (sub.cvs). */
function CompanyChip() {
  const companies = useCompanies();
  const select = useSelectCompany();
  const list = companies.data?.data ?? [];
  const current = companies.data?.current ?? null;
  const name = list.find((c) => c.id === current)?.name ?? list[0]?.name ?? "…";
  const now = new Date();
  const period = `Q${Math.ceil((now.getMonth() + 1) / 3)} ${now.getFullYear()}`;
  return (
    <Dropdown
      menu={{
        items: list.map((c) => ({ key: c.id, label: c.name })),
        selectedKeys: current ? [current] : [],
        onClick: ({ key }) => {
          if (key !== current) select.mutate(key);
        },
      }}
      trigger={["click"]}
    >
      <button
        type="button"
        className="mb-3 flex w-full items-center justify-between rounded-[10px] border border-bo-border bg-bo-sand px-3.5 py-2.5 outline-none"
      >
        <span className="truncate text-[13px] text-bo-muted">{name}</span>
        <span className="text-[11px] text-bo-receding">{period} ▾</span>
      </button>
    </Dropdown>
  );
}

/** Aksi cepat topbar — mirror desain Wonder (psi.box). */
const QUICK_ACTIONS: { label: string; href: string; icon: React.ReactNode }[] = [
  {
    label: "Jual",
    href: "/app/sales/invoices/new",
    icon: (
      <ActionIcon>
        <path d="M8.5 15.5 15.5 8.5M10 8.5h5.5V14" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </ActionIcon>
    ),
  },
  {
    label: "Beli",
    href: "/app/purchases/bills/new",
    icon: (
      <ActionIcon>
        <path d="M15.5 8.5l-7 7M14 15.5H8.5V10" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </ActionIcon>
    ),
  },
  {
    label: "Biaya",
    href: "/app/expenses",
    icon: (
      <ActionIcon>
        <path d="M15.5 8.5 8.5 15.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <circle cx="9" cy="9" r="1.5" fill="#fff" />
        <circle cx="15" cy="15" r="1.5" fill="#fff" />
      </ActionIcon>
    ),
  },
  {
    label: "Bayar",
    href: "/app/sales/payments/new",
    icon: (
      <ActionIcon>
        <rect x="7" y="9" width="10" height="7" rx="1.4" stroke="#fff" strokeWidth="1.8" fill="none" />
        <circle cx="12" cy="12.5" r="1.15" fill="#fff" />
      </ActionIcon>
    ),
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const companies = useCompanies();
  const select = useSelectCompany();

  const list = useMemo(() => companies.data?.data ?? [], [companies.data]);
  const current = companies.data?.current ?? null;

  // Auto-select company pertama bila cookie belum ada.
  useEffect(() => {
    if (!companies.data || current || !list.length || select.isPending) return;
    select.mutate(list[0].id);
  }, [companies.data, current, list, select]);

  const [collapsed, setCollapsed] = useState(false);

  // Accordion: hanya satu grup nav terbuka — grup yang berisi route aktif terbuka otomatis.
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  useEffect(() => {
    const g = NAV.find((e): e is NavGroup => isGroup(e) && groupActive(pathname, e));
    setOpenLabel(g?.label ?? null);
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const initials = (me.data?.full_name ?? me.data?.email ?? "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const role = list.find((c) => c.id === current)?.role ?? "Owner";

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 flex flex-col border-r border-bo-border bg-bo-surface transition-[width] duration-150 print:hidden",
          collapsed ? "w-[68px]" : "w-[264px]",
        )}
      >
        <div
          className={cn(
            "flex h-18 shrink-0 items-center gap-2.5",
            collapsed ? "justify-center px-0" : "px-5",
          )}
        >
          <LogoMark />
          {!collapsed && (
            <span className="min-w-0 truncate whitespace-nowrap font-display text-base font-semibold text-bo-ink">
              Finance
            </span>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Ciutkan sidebar"
              className="ml-auto grid size-7 shrink-0 place-items-center rounded-md text-bo-receding outline-none hover:bg-bo-canvas hover:text-bo-ink"
            >
              <PanelLeft size={15} strokeWidth={2} />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Luaskan sidebar"
            className="mx-auto mb-1 grid size-9 place-items-center rounded-[10px] text-bo-receding outline-none hover:bg-bo-canvas hover:text-bo-ink"
          >
            <PanelLeft size={16} strokeWidth={2} />
          </button>
        )}
        <nav className={cn("min-h-0 flex-1 overflow-y-auto pb-0 pt-2.5", collapsed ? "px-2" : "px-3.5")}>
          {!collapsed && <CompanyChip />}
          {NAV.map((entry) =>
            isGroup(entry) ? (
              <NavGroupBlock
                key={entry.label}
                pathname={pathname}
                group={entry}
                open={entry.label === openLabel}
                collapsed={collapsed}
                onToggle={() => {
                  if (collapsed) {
                    setCollapsed(false);
                    setOpenLabel(entry.label);
                    return;
                  }
                  if (entry.label === openLabel) {
                    setOpenLabel(null);
                    return;
                  }
                  setOpenLabel(entry.label);
                  const first = entry.items.find((i) => i.href && !i.disabled);
                  if (first?.href) router.push(first.href);
                }}
              />
            ) : (
              <NavLink
                key={entry.label}
                pathname={pathname}
                item={entry}
                collapsed={collapsed}
                suppressActive={openLabel !== null}
              />
            ),
          )}
        </nav>
        <div className={cn("mt-auto border-t border-bo-border", collapsed ? "p-2.5" : "p-4.5")}>
          <Dropdown
            menu={{
              items: [
                { key: "user", label: me.data?.email ?? "", disabled: true },
                { type: "divider" },
                { key: "logout", icon: <LogOut size={14} />, label: "Keluar", onClick: logout },
              ],
            }}
            trigger={["click"]}
          >
            <button
              type="button"
              className={cn(
                "flex w-full items-center gap-3 text-left outline-none",
                collapsed && "justify-center",
              )}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bo-sand text-sm font-medium text-bo-ink">
                {initials}
              </span>
              {!collapsed && (
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-bo-ink">
                    {me.data?.full_name ?? "…"}
                  </span>
                  <span className="block text-xs text-bo-muted">{role}</span>
                </span>
              )}
            </button>
          </Dropdown>
        </div>
      </aside>

      {/* Main */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[margin] duration-150",
          collapsed ? "ml-[68px]" : "ml-[264px]",
        )}
      >
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-bo-border bg-bo-surface px-5 print:hidden relative">
          <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 md:flex">
            {QUICK_ACTIONS.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-bo-border bg-bo-surface px-3.5 text-[13px] font-medium text-bo-ink outline-none hover:bg-bo-canvas"
              >
                {a.icon}
                {a.label}
              </Link>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Dropdown
              menu={{
                items: [
                  { key: "empty", label: "Tidak ada notifikasi baru", disabled: true },
                ],
              }}
              trigger={["click"]}
              placement="bottomRight"
            >
              <button
                type="button"
                aria-label="Notifikasi"
                className="grid size-9 place-items-center rounded-full border border-bo-border bg-bo-surface text-bo-ink outline-none hover:bg-bo-canvas"
              >
                <Bell size={16} />
              </button>
            </Dropdown>
            <Dropdown
              menu={{
                items: [
                  { key: "user", label: me.data?.email ?? "", disabled: true },
                  { type: "divider" },
                  { key: "logout", icon: <LogOut size={14} />, label: "Keluar", onClick: logout },
                ],
              }}
              trigger={["click"]}
              placement="bottomRight"
            >
              <button
                type="button"
                aria-label="Profil"
                className="grid size-9 place-items-center rounded-full bg-bo-sand text-sm font-medium text-bo-ink outline-none"
              >
                {initials}
              </button>
            </Dropdown>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
