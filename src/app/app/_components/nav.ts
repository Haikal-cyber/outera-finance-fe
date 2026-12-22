import {
  ArrowLeftRight,
  Banknote,
  Book,
  Building2,
  Calendar,
  Clipboard,
  ClipboardCheck,
  Crown,
  Factory,
  FileText,
  Hash,
  History,
  Landmark,
  ListChecks,
  ListTree,
  Percent,
  Receipt,
  Repeat,
  RotateCcw,
  Scale,
  ScrollText,
  ShoppingBag,
  TrendingUp,
  Truck,
  UserCog,
  Users,
  Waves,
} from "lucide-react";
import type { ComponentType } from "react";
import {
  IconAccounting,
  IconCashBank,
  IconContacts,
  IconDashboard,
  IconExpenses,
  IconInventory,
  IconProducts,
  IconPurchases,
  IconReports,
  IconSales,
  IconSettings,
  type NavIconProps,
} from "./nav-icons";

export type NavIcon = ComponentType<NavIconProps>;

export interface NavItem {
  label: string;
  /** Route tujuan — kosong bila item belum punya halaman (rendered disabled). */
  href?: string;
  icon: NavIcon;
  disabled?: boolean;
}

export interface NavGroup {
  label: string;
  icon: NavIcon;
  items: NavItem[];
}

export type NavEntry = NavItem | NavGroup;

export const isGroup = (e: NavEntry): e is NavGroup => "items" in e;

/**
 * Struktur nav — mirror sidebar Wonder file "akuntansi" (Page 1, artboard
 * "Sales Invoice List" `sub.sap`): 10 entry top-level, Dashboard link,
 * sisanya grup dengan chevron. Submenu Sales/Purchases verbatim dari desain;
 * submenu grup lain diturunkan dari nama artboard modulnya. Item tanpa halaman
 * nyata ditandai `disabled` (route belum diimplementasi).
 */
export const NAV: NavEntry[] = [
  { label: "Dashboard", href: "/app", icon: IconDashboard },
  {
    label: "Sales",
    icon: IconSales,
    items: [
      { label: "Invoice", href: "/app/sales/invoices", icon: FileText },
      { label: "Pembayaran", href: "/app/sales/payments", icon: Banknote },
      { label: "Retur & Nota Kredit", href: "/app/sales/credit-notes", icon: RotateCcw },
      { label: "Penawaran", href: "/app/sales/quotes", icon: Clipboard },
      { label: "Sales Order", href: "/app/sales/orders", icon: ShoppingBag },
      { label: "Pengiriman", href: "/app/sales/deliveries", icon: Truck },
      { label: "Pelanggan", href: "/app/sales/customers", icon: Users },
    ],
  },
  {
    label: "Purchases",
    icon: IconPurchases,
    items: [
      { label: "Invoice Pembelian", href: "/app/purchases/bills", icon: FileText },
      { label: "Pembayaran", href: "/app/purchases/payments", icon: Banknote },
      { label: "Purchase Order", href: "/app/purchases/orders", icon: ShoppingBag },
      { label: "Penerimaan", href: "/app/purchases/receipts", icon: Truck },
      { label: "Retur & Nota Debit", href: "/app/purchases/debit-notes", icon: RotateCcw },
      { label: "Pemasok", href: "/app/purchases/suppliers", icon: Factory },
    ],
  },
  { label: "Expenses", href: "/app/expenses", icon: IconExpenses },
  { label: "Products", href: "/app/products", icon: IconProducts },
  {
    label: "Inventory",
    icon: IconInventory,
    items: [
      { label: "Stock Movements", href: "/app/inventory/movements", icon: ArrowLeftRight },
      { label: "Stock Opname", href: "/app/inventory/opname", icon: ClipboardCheck },
    ],
  },
  {
    label: "Cash & Bank",
    icon: IconCashBank,
    items: [
      { label: "Accounts", href: "/app/cash-bank/accounts", icon: Landmark },
      { label: "Transactions", href: "/app/cash-bank/transactions", icon: ArrowLeftRight },
      { label: "Transfer", href: "/app/cash-bank/transfers", icon: Repeat },
      { label: "Reconciliation", icon: ListChecks, disabled: true },
    ],
  },
  {
    label: "Accounting",
    icon: IconAccounting,
    items: [
      { label: "Journal Entries", href: "/app/accounting/journals", icon: FileText },
      { label: "Chart of Accounts", href: "/app/accounting/coa", icon: ListTree },
      { label: "General Ledger", href: "/app/accounting/ledger", icon: Book },
      { label: "Trial Balance", href: "/app/accounting/trial-balance", icon: Scale },
      { label: "Accounting Periods", href: "/app/accounting/periods", icon: Calendar },
    ],
  },
  {
    label: "Reports",
    icon: IconReports,
    items: [
      { label: "Neraca", href: "/app/reports/balance-sheet", icon: Scale },
      { label: "Laba Rugi", href: "/app/reports/income-statement", icon: TrendingUp },
      { label: "AR Aging", href: "/app/reports/ar-aging", icon: History },
      { label: "AP Aging", href: "/app/reports/ap-aging", icon: History },
      { label: "Cash Flow", href: "/app/reports/cash-flow", icon: Waves },
      { label: "Transaksi Pajak", href: "/app/tax", icon: Receipt },
      { label: "Ringkasan Pajak", href: "/app/tax/summary", icon: Receipt },
    ],
  },
  { label: "Contacts", href: "/app/contacts", icon: IconContacts },
  {
    label: "Settings",
    icon: IconSettings,
    items: [
      { label: "Company Settings", href: "/app/settings", icon: Building2 },
      { label: "Users & Roles", href: "/app/settings/users", icon: UserCog },
      { label: "Accounting Policy", href: "/app/settings/policy", icon: ScrollText },
      { label: "Tax Config", href: "/app/settings/tax", icon: Percent },
      { label: "Numbering", href: "/app/settings/numbering", icon: Hash },
      { label: "Subscription", href: "/app/settings/subscription", icon: Crown },
      { label: "Pajak", href: "/app/tax", icon: Receipt },
      { label: "Audit Trail", href: "/app/audit", icon: History },
    ],
  },
];

/** Semua href untuk validasi / search. */
export const ALL_ROUTES = NAV.flatMap((e) =>
  isGroup(e) ? e.items.flatMap((i) => (i.href ? [i.href] : [])) : e.href ? [e.href] : [],
);
