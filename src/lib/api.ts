/** Domain types + konstanta API — mirror response backend Outera (NestJS /v1). */

export const COOKIE_AT = "outera_at";
export const COOKIE_RT = "outera_rt";
export const COOKIE_CO = "outera_co";

export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000/api";

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
  trace_id?: string;
}

export interface ApiCompany {
  id: string;
  name: string;
  role?: string;
}

export interface ApiMe {
  id: string;
  email: string;
  full_name: string;
  companies: ApiCompany[];
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export type DocStatus = "draft" | "posted" | "partially_paid" | "paid" | "void" | "cancelled";

export interface DueSoonItem {
  doc_no: string;
  contact: string;
  due_date: string;
  outstanding: string | number;
}

export interface CashAccount {
  id: string;
  name: string;
  type: string;
  balance: string | number;
}

export interface RecentInvoice {
  id: string;
  doc_no: string;
  customer: string;
  total: string | number;
  status: DocStatus;
  invoice_date: string;
}

export interface DashboardSummary {
  ar_outstanding: string | number;
  ap_outstanding: string | number;
  cash_accounts: CashAccount[];
  ar_due_soon: DueSoonItem[];
  ap_due_soon: DueSoonItem[];
  recent_invoices: RecentInvoice[];
  drafts: { sales_invoices: number; purchase_invoices: number };
}

export interface Paged<T> {
  data: T[];
  meta?: { total: number; page: number; limit: number; total_pages: number };
  next_cursor?: string | null;
  total?: number;
}

// ── Sales domain ───────────────────────────────────────────

export type InvoiceStatus = "draft" | "posted" | "partial" | "paid" | "cancelled";

export interface Contact {
  id: string;
  code?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  npwp?: string | null;
  pkp_status?: boolean;
  billing_address?: string | null;
  shipping_address?: string | null;
  pic_name?: string | null;
  payment_terms?: number;
  credit_limit?: string | number | null;
  preferred_method?: string | null;
  notes?: string | null;
  is_active?: boolean;
  is_customer?: boolean;
  is_supplier?: boolean;
  total_transaksi?: string | number;
  ap_outstanding?: string | number;
  created_at?: string;
}

export interface ContactTransaction {
  kind: "invoice" | "payment" | "bill";
  id: string;
  doc_no: string;
  date: string;
  due_date?: string | null;
  amount: string | number;
  outstanding?: string | number | null;
  status: string;
}

export interface ContactDetail extends Contact {
  ar_outstanding: number;
  ap_outstanding: number;
  invoice_count: number;
  payment_count: number;
  bill_count: number;
  supplier_payment_count: number;
  created_at?: string;
  transactions: ContactTransaction[];
}

export interface ContactPayload {
  name: string;
  is_customer?: boolean;
  is_supplier?: boolean;
  email?: string;
  phone?: string;
  npwp?: string;
  billing_address?: string;
  pic_name?: string;
  payment_terms?: number;
  credit_limit?: number;
  preferred_method?: string;
  notes?: string;
  is_active?: boolean;
}

// ── Purchasing domain ───────────────────────────────────────

export type BillStatus = "draft" | "posted" | "partial" | "paid" | "cancelled";

export interface BillListItem {
  id: string;
  doc_no: string;
  supplier_invoice_no?: string | null;
  invoice_date: string;
  due_date: string;
  subtotal: string | number;
  tax_total: string | number;
  total: string | number;
  outstanding: string | number;
  status: BillStatus;
  supplier: { id: string; code?: string; name: string };
}

export interface BillItemRow {
  id?: string;
  description: string;
  qty: string | number;
  unit_price: string | number;
  discount?: string | number;
  tax_amount?: string | number;
  line_total?: string | number;
  tax_code_id?: string | null;
  product?: { code: string; name: string } | null;
  tax_code?: { code: string; name: string } | null;
  account?: { code: string; name: string } | null;
}

export interface BillPaymentAllocation {
  id: string;
  amount: string | number;
  payment: { id: string; doc_no: string; payment_date: string; method: string };
}

export interface BillDetail extends BillListItem {
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  items: BillItemRow[];
  allocations: BillPaymentAllocation[];
  journal_entry?: {
    id: string;
    doc_no: string;
    created_at: string;
    lines: {
      debit: string | number;
      credit: string | number;
      description?: string | null;
      account?: { code: string; name: string } | null;
    }[];
  } | null;
}

export interface SupplierPaymentListItem {
  id: string;
  doc_no: string;
  payment_date: string;
  amount: string | number;
  allocated_amount: string | number;
  unallocated: string | number;
  method: string;
  reference?: string | null;
  notes?: string | null;
  status: string;
  supplier: { id: string; code?: string; name: string };
  cash_account?: { bank_name?: string | null; account_no?: string | null } | null;
  allocations: { invoice: { doc_no: string } }[];
}

export interface SupplierPaymentListResponse {
  data: SupplierPaymentListItem[];
  meta: PageMeta;
  summary: {
    total_amount: string | number;
    total_unallocated: string | number;
    unallocated_count: number;
    oldest_payable_due: string | null;
  };
}

export interface SupplierPaymentDetail
  extends Omit<SupplierPaymentListItem, "supplier" | "cash_account" | "allocations"> {
  supplier: Contact;
  cash_account?: (CashBankAccount & { account: { code: string; name: string } }) | null;
  allocations: {
    id: string;
    amount: string | number;
    invoice: {
      id: string;
      doc_no: string;
      invoice_date: string;
      due_date: string;
      total: string | number;
      status: string;
    };
  }[];
  deductions?: PaymentDeduction[];
  journal_entry?: {
    id: string;
    doc_no: string;
    status: string;
    created_at?: string;
    lines: { debit: string | number; credit: string | number; account: { code: string; name: string } }[];
  } | null;
  created_by?: string | null;
  created_at?: string;
}

export interface OpenPayable {
  id: string;
  invoice_id: string;
  due_date: string;
  amount: string | number;
  outstanding: string | number;
  invoice: {
    doc_no: string;
    invoice_date: string;
    total: string | number;
    status: string;
  };
}

export interface SupplierPaymentPayload {
  supplier_id: string;
  payment_date: string;
  amount: number;
  method?: string;
  cash_account_id?: string;
  reference?: string;
  notes?: string;
  allocations?: { invoice_id: string; amount: number }[];
  deductions?: PaymentDeductionInput[];
}

export interface CustomerStatement {
  customer: { id: string; code?: string; name: string; npwp?: string | null };
  period: { from: string; to: string };
  opening_balance: string | number;
  billed: string | number;
  received: string | number;
  closing_balance: string | number;
  transactions: {
    no: number;
    date: string;
    kind: "invoice" | "payment" | "saldo";
    doc: string;
    doc_id: string | null;
    note: string;
    debit: string | number;
    credit: string | number;
    balance: string | number;
  }[];
  aging: {
    current: string | number;
    b1_30: string | number;
    b31_60: string | number;
    over60: string | number;
  };
}

export interface Product {
  id: string;
  code?: string;
  name: string;
  /** service | stock | non_stock | asset */
  type?: string;
  description?: string | null;
  unit?: string;
  unit_price?: string | number;
  purchase_price?: string | number;
  stock?: string | number;
  is_active?: boolean;
  uom?: string;
  default_tax_code_id?: string | null;
  income_account_id?: string | null;
  expense_account_id?: string | null;
  inventory_account_id?: string | null;
  income_account?: { code: string; name: string } | null;
  inventory_account?: { code: string; name: string } | null;
}

export interface CreateProductBody {
  name: string;
  code?: string;
  type?: string;
  description?: string;
  unit?: string;
  unit_price?: number;
  purchase_price?: number;
  income_account_id?: string;
  expense_account_id?: string;
  inventory_account_id?: string;
  is_active?: boolean;
}

export interface StockMovement {
  id: string;
  doc_no: string;
  txn_date: string;
  /** sale | purchase | opname */
  type: string;
  qty: string | number;
  balance_after: string | number;
  source_type?: string | null;
  source_id?: string | null;
  source_doc_no?: string | null;
  product: { id: string; code: string; name: string; unit: string };
}

export interface CreateStockOpnameBody {
  opname_date: string;
  notes?: string;
  items: { product_id: string; physical_qty: number }[];
}

export interface StockOpnameResult {
  opname: { id: string; doc_no: string };
  journal: { doc_no: string } | null;
}

export interface TaxCode {
  id: string;
  code: string;
  name: string;
  rates?: { rate: string | number; effective_from: string; effective_to?: string | null; inclusive?: boolean }[];
}

export interface InvoiceListItem {
  id: string;
  doc_no: string;
  invoice_date: string;
  due_date: string;
  total: string | number;
  outstanding: string | number;
  status: InvoiceStatus;
  sent_at?: string | null;
  customer: { id: string; code?: string; name: string };
}

export interface InvoiceItem {
  id?: string;
  product_id?: string | null;
  description: string;
  qty: string | number;
  uom: string;
  unit_price: string | number;
  discount: string | number;
  tax_code_id?: string | null;
  tax_amount?: string | number;
  line_total: string | number;
  product?: { code: string; name: string } | null;
  tax_code?: { code: string; name: string } | null;
}

export interface InvoiceDetail extends InvoiceListItem {
  subtotal: string | number;
  discount?: string | number;
  other_cost?: string | number;
  tax_total: string | number;
  notes?: string | null;
  posted_journal_id?: string | null;
  customer: Contact;
  items: InvoiceItem[];
  allocations: {
    id: string;
    amount: string | number;
    payment: { id: string; doc_no: string; payment_date: string; method?: string };
  }[];
  journal_entry?: {
    id: string;
    doc_no: string;
    status: string;
    lines: { debit: string | number; credit: string | number; account: { code: string; name: string } }[];
  } | null;
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface CashBankAccount {
  id: string;
  account_id: string;
  type: string;
  is_active?: boolean;
  bank_name?: string | null;
  account_no?: string | null;
  balance?: string | number;
  last_txn_date?: string | null;
  account: { code: string; name: string };
}

export type PaymentMethod = "transfer" | "cash" | "giro" | "other";

export interface PaymentDeductionInput {
  kind?: string;
  account_id: string;
  amount: number;
  description?: string;
}

export interface PaymentDeduction {
  id: string;
  kind: string;
  amount: string | number;
  description?: string | null;
  account?: { code: string; name: string } | null;
}

export interface CreatePaymentBody {
  customer_id: string;
  payment_date: string;
  amount: number;
  method: PaymentMethod;
  cash_account_id?: string;
  reference?: string;
  notes?: string;
  allocations: { invoice_id: string; amount: number }[];
  deductions?: PaymentDeductionInput[];
}

export type PaymentStatus = "confirmed" | "cancelled";

export interface PaymentListItem {
  id: string;
  doc_no: string;
  payment_date: string;
  amount: string | number;
  allocated_amount: string | number;
  unallocated: string | number;
  method: PaymentMethod | string;
  reference?: string | null;
  notes?: string | null;
  status: PaymentStatus | string;
  customer: { id: string; code?: string; name: string };
  cash_account?: { bank_name?: string | null; account_no?: string | null } | null;
  allocations: { invoice: { doc_no: string } }[];
}

export interface PaymentListResponse {
  data: PaymentListItem[];
  meta: PageMeta;
  summary: {
    total_amount: string | number;
    total_unallocated: string | number;
    unallocated_count: number;
    oldest_receivable_due: string | null;
  };
}

export interface PaymentDetail extends Omit<PaymentListItem, "customer" | "cash_account" | "allocations"> {
  customer: Contact;
  cash_account?: (CashBankAccount & { account: { code: string; name: string } }) | null;
  allocations: {
    id: string;
    amount: string | number;
    invoice: {
      id: string;
      doc_no: string;
      invoice_date: string;
      due_date: string;
      total: string | number;
      status: string;
    };
  }[];
  deductions?: PaymentDeduction[];
  journal_entry?: {
    id: string;
    doc_no: string;
    status: string;
    entry_date?: string;
    lines: { debit: string | number; credit: string | number; account: { code: string; name: string } }[];
  } | null;
  created_by?: string | null;
  created_at?: string;
}

export interface OpenReceivable {
  id: string;
  invoice_id: string;
  due_date: string;
  amount: string | number;
  outstanding: string | number;
  invoice: {
    doc_no: string;
    invoice_date: string;
    total: string | number;
    status: string;
  };
}

// ---- Expenses ----

export type ExpenseStatus = "draft" | "posted" | "cancelled";

export interface ExpenseListItem {
  id: string;
  doc_no: string;
  expense_date: string;
  subtotal: string | number;
  tax_total: string | number;
  total: string | number;
  status: ExpenseStatus | string;
  payment_method: string; // cash | credit
  category?: string | null;
  payee?: string | null;
  is_reimbursable: boolean;
  notes?: string | null;
  contact?: { id: string; name: string } | null;
  cash_account?: {
    bank_name?: string | null;
    account_no?: string | null;
    account: { code: string; name: string };
  } | null;
  items: { id: string; account_id: string; description: string; amount: string | number }[];
}

export interface ExpenseListResponse {
  data: ExpenseListItem[];
  meta: PageMeta;
  summary: {
    month_total: string | number;
    pending_count: number;
    reimbursable_total: string | number;
    daily_avg: string | number;
  };
}

export interface ExpenseAccount {
  id: string;
  code: string;
  name: string;
  category: { code: string; name: string };
}

export interface CreateExpenseBody {
  contact_id?: string;
  expense_date: string;
  payment_method?: string; // cash | credit
  cash_account_id?: string;
  category?: string;
  payee?: string;
  is_reimbursable?: boolean;
  tax_total?: number;
  notes?: string;
  items: { account_id: string; description: string; amount: number }[];
}

// ---- Cash & Bank ----

export interface CashBankSummary {
  total: string | number;
  bank_count: number;
  cash_count: number;
  unreconciled_total: string | number;
}

export interface CashTransaction {
  id: string;
  doc_no: string;
  txn_date: string;
  direction: "in" | "out" | string;
  amount: string | number;
  reference?: string | null;
  description?: string | null;
  category?: string | null;
  journal_id?: string | null;
  cash_account?: {
    id: string;
    bank_name?: string | null;
    account_no?: string | null;
    account: { code: string; name: string };
  } | null;
  contact?: { id: string; name: string } | null;
}

export interface CreateCashTransactionBody {
  cash_account_id: string;
  txn_date: string;
  direction: "in" | "out";
  amount: number;
  account_id?: string;
  contact_id?: string;
  reference?: string;
  description?: string;
}

export interface CreateTransferBody {
  from_account_id: string;
  to_account_id: string;
  amount: number;
  txn_date: string;
  reference?: string;
  description?: string;
}

// ---- Accounting ----

export interface AccountCategory {
  id: string;
  code: string;
  name: string;
  normal_balance: string;
  sort_order: number;
}

export interface CoaAccount {
  id: string;
  code: string;
  name: string;
  is_header: boolean;
  is_posting: boolean;
  is_system: boolean;
  is_active: boolean;
  normal_balance: "D" | "C";
  description?: string | null;
  balance?: number;
  category: AccountCategory;
  parent?: { code: string; name: string } | null;
}

export interface JournalLineItem {
  id: string;
  debit: string | number;
  credit: string | number;
  description?: string | null;
  account: { id?: string; code: string; name: string };
}

export interface JournalEntryListItem {
  id: string;
  doc_no: string;
  txn_date: string;
  posting_date: string;
  description?: string | null;
  reference?: string | null;
  source_type?: string | null;
  status: string;
  total_debit: string | number;
  total_credit: string | number;
  lines: JournalLineItem[];
}

export interface JournalEntryListResponse {
  data: JournalEntryListItem[];
  meta: PageMeta;
}

export interface JournalEntryDetail extends JournalEntryListItem {
  source_id?: string | null;
  created_by_name?: string | null;
  source_doc?: { doc_no: string; type: string } | null;
  reversals?: { id: string; doc_no: string; posting_date: string }[];
  reversal_of?: { id: string; doc_no: string } | null;
}

export interface CreateJournalBody {
  txn_date: string;
  description: string;
  reference?: string;
  lines: { account_id: string; debit?: number; credit?: number; description?: string }[];
}

export interface AccountingPeriod {
  id: string;
  start_date: string;
  end_date: string;
  status: string; // open | soft | hard
  journal_count?: number;
  closed_at?: string | null;
}

export interface GeneralLedgerRow {
  journal_line_id: string;
  date: string;
  doc_no: string;
  description?: string | null;
  source_type?: string | null;
  debit: string | number;
  credit: string | number;
  balance: string | number;
}

export interface GeneralLedgerResponse {
  account: { id: string; code: string; name: string; category: string };
  opening_balance: string | number;
  data: GeneralLedgerRow[];
  next_cursor?: string | null;
}

export interface CreateAccountBody {
  code: string;
  name: string;
  category_code: string;
  parent_code?: string;
  normal_balance?: "D" | "C";
  is_header?: boolean;
  description?: string;
}

// ─────────────────────────── Settings ───────────────────────────

export interface CompanyDetail {
  id: string;
  tenant_id: string;
  name: string;
  legal_name?: string | null;
  npwp?: string | null;
  nib?: string | null;
  pkp_status: boolean;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  logo_url?: string | null;
  base_currency: string;
  fiscal_year_start: number;
  date_format?: string | null;
  number_format?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateCompanyBody {
  name?: string;
  legal_name?: string;
  npwp?: string;
  nib?: string;
  pkp_status?: boolean;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo_url?: string;
  base_currency?: string;
  fiscal_year_start?: number;
  date_format?: string;
  number_format?: string;
}

export interface MembershipUser {
  id: string;
  role_id: string;
  created_at: string;
  user: {
    id: string;
    email: string;
    full_name: string;
    status: string;
    last_login_at?: string | null;
  };
  role: { id: string; name: string };
}

export interface Role {
  id: string;
  name: string;
  permissions?: { permission: { code: string } }[];
}

export interface InviteUserBody {
  email: string;
  role_id: string;
}

export interface AccountingPolicy {
  id: string;
  company_id: string;
  basis: string;
  inventory_method: string;
  depreciation_method?: string | null;
  revenue_policy?: string | null;
  rounding: string;
  week_start: string;
  auto_post_invoice: boolean;
  allow_negative_stock: boolean;
  partial_allocation: boolean;
  reversal_approval: boolean;
  cogs_at: string;
  ppn_default: string | number;
  ppn_self_borne: boolean;
  locked_after_tx: boolean;
  fiscal_year_start?: number;
}

export interface UpdateAccountingPolicyBody {
  basis?: string;
  inventory_method?: string;
  depreciation_method?: string;
  revenue_policy?: string;
  rounding?: string;
  week_start?: string;
  auto_post_invoice?: boolean;
  allow_negative_stock?: boolean;
  partial_allocation?: boolean;
  reversal_approval?: boolean;
  cogs_at?: string;
  ppn_default?: number;
  ppn_self_borne?: boolean;
  fiscal_year_start?: number;
}

export interface TaxConfig {
  id: string;
  company_id: string;
  pkp_status: boolean;
  ppn_rate: string | number;
  ppn_lm_rate: string | number;
  ppn_self_borne: boolean;
  pph23_rate: string | number;
  pph42_rate: string | number;
  pph21_threshold: string | number;
  efaktur_npwp?: string | null;
  faktur_series?: string | null;
  spt_due_day: number;
  efaktur_integration?: string | null;
}

export interface UpdateTaxConfigBody {
  pkp_status?: boolean;
  ppn_rate?: number;
  ppn_lm_rate?: number;
  ppn_self_borne?: boolean;
  pph23_rate?: number;
  pph42_rate?: number;
  pph21_threshold?: number;
  efaktur_npwp?: string;
  faktur_series?: string;
  spt_due_day?: number;
  efaktur_integration?: string;
}

export interface NumberingRule {
  id: string;
  company_id: string;
  doc_type: string;
  prefix: string;
  next_number: number;
  padding: number;
  reset_policy: string;
}

export interface UpdateNumberingBody {
  prefix?: string;
  next_number?: number;
  padding?: number;
  reset_policy?: string;
}

export interface SubscriptionInfo {
  plan: string;
  price_monthly: number | null;
  users: number;
  users_max: number | null;
  docs_this_month: number;
  docs_max: number | null;
  storage_gb: number | null;
  storage_max_gb: number;
  next_billing: string;
  invoices: { doc_no: string; date: string; total: number; status: string }[];
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entity: string;
  entity_id?: string | null;
  summary?: string | null;
  changes?: unknown;
  ip?: string | null;
  created_at: string;
  user?: { id: string; email: string; full_name: string } | null;
}

// ─────────────────────────── Reports ───────────────────────────

export interface TrialBalanceRow {
  account_id: string;
  code: string;
  name: string;
  category: string;
  normal_balance: string;
  debit: string | number;
  credit: string | number;
  balance: string | number;
}

export interface TrialBalance {
  period: { year: number; month: number | null };
  data: TrialBalanceRow[];
  totals: { debit: string | number; credit: string | number };
}

export interface ReportRow {
  code: string;
  name: string;
  balance: string | number;
}

export interface BalanceSheet {
  as_of: string;
  assets: { rows: ReportRow[]; total: string | number };
  liabilities: { rows: ReportRow[]; total: string | number };
  equity: { rows: ReportRow[]; total: string | number };
  balanced: boolean;
}

export interface IncomeStatement {
  period: { from: string; to: string };
  revenue: { rows: ReportRow[]; total: string | number };
  cogs: { rows: ReportRow[]; total: string | number };
  gross_profit: string | number;
  expenses: { rows: ReportRow[]; total: string | number };
  operating_income: string | number;
  other_income: { rows: ReportRow[]; total: string | number };
  other_expenses: { rows: ReportRow[]; total: string | number };
  other_net: string | number;
  net_income: string | number;
}

export interface CashFlowLine {
  label: string;
  amount: string | number;
}

export interface CashFlow {
  period: { from: string; to: string };
  operating: { rows: CashFlowLine[]; total: string | number };
  investing: { rows: CashFlowLine[]; total: string | number };
  financing: { rows: CashFlowLine[]; total: string | number };
  net_change: string | number;
  opening_cash: string | number;
  closing_cash: string | number;
}

export interface TaxTransaction {
  id: string;
  doc_type: string;
  doc_id: string;
  doc_no: string;
  contact?: string | null;
  doc_status?: string | null;
  taxable_base: string | number;
  rate_snapshot: string | number;
  tax_amount: string | number;
  direction: string;
  doc_date: string;
  tax_code: { code: string; name: string; type: string };
}

export interface TaxTransactionsResponse {
  data: TaxTransaction[];
  meta: PageMeta;
  summary: {
    ppn_keluaran: string | number;
    ppn_masukan: string | number;
    pph_terpotong: string | number;
  };
}

export interface TaxSummaryRow {
  code: string;
  name: string;
  type: string;
  direction: string;
  base: string | number;
  tax: string | number;
}

export interface TaxSummary {
  period: { year: number | null; month: number | null };
  data: TaxSummaryRow[];
  ppn: {
    keluaran: string | number;
    masukan: string | number;
    kurang_bayar: string | number;
  };
}

export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected" | "converted" | "expired";

export interface QuoteListItem {
  id: string;
  doc_no: string;
  quote_date: string;
  valid_until: string;
  reference?: string | null;
  revision: number;
  total: string | number;
  status: string;
  display_status: QuoteStatus;
  sent_at?: string | null;
  customer: { id: string; code?: string; name: string };
}

export interface QuoteItem {
  id?: string;
  product_id?: string | null;
  description: string;
  qty: string | number;
  unit_price: string | number;
  discount_pct?: string | number;
  discount: string | number;
  tax_code_id?: string | null;
  tax_amount?: string | number;
  line_total: string | number;
  product?: { id: string; code: string; name: string } | null;
  tax_code?: { id: string; code: string; name: string } | null;
}

export interface QuoteRevision {
  rev: number;
  date: string;
  note: string;
  by?: string | null;
}

export interface QuoteDetail extends QuoteListItem {
  subtotal: string | number;
  discount: string | number;
  tax_total: string | number;
  other_cost: string | number;
  payment_terms: number;
  currency: string;
  notes?: string | null;
  responded_at?: string | null;
  created_by_name?: string | null;
  revisions?: QuoteRevision[];
  customer: Contact;
  items: QuoteItem[];
  sales_orders: { id: string; doc_no: string; order_date: string; status: string }[];
}

export interface QuoteListResponse {
  data: QuoteListItem[];
  meta: PageMeta;
  pipeline_total: string | number;
}

export interface OrderProgress {
  total_qty: number;
  delivered_qty: number;
  pct: number;
}

export interface SalesOrderListItem {
  id: string;
  doc_no: string;
  order_date: string;
  est_delivery?: string | null;
  total: string | number;
  status: string;
  progress: OrderProgress;
  customer: { id: string; code?: string; name: string };
  quote?: { doc_no: string } | null;
}

export interface SalesOrderItem {
  id: string;
  product_id?: string | null;
  description: string;
  qty: string | number;
  unit_price: string | number;
  discount_pct?: string | number;
  discount: string | number;
  tax_code_id?: string | null;
  tax_amount?: string | number;
  line_total: string | number;
  qty_reserved: string | number;
  qty_delivered: string | number;
  product?: { id: string; name: string; code: string; type: string; stock: string | number } | null;
  tax_code?: { id: string; code: string; name: string } | null;
}

export interface DeliveryNoteItem {
  id: string;
  order_item_id: string;
  product_id?: string | null;
  description: string;
  qty: string | number;
}

export interface DeliveryNote {
  id: string;
  doc_no: string;
  delivery_date: string;
  status: string;
  notes?: string | null;
  items: DeliveryNoteItem[];
}

export interface SalesOrderDetail extends SalesOrderListItem {
  subtotal: string | number;
  discount: string | number;
  tax_total: string | number;
  other_cost: string | number;
  payment_terms: number;
  currency: string;
  notes?: string | null;
  sent_at?: string | null;
  confirmed_at?: string | null;
  created_by_name?: string | null;
  customer: Contact;
  quote?: { id: string; doc_no: string } | null;
  invoice?: { id: string; doc_no: string; status: string } | null;
  items: SalesOrderItem[];
  deliveries: DeliveryNote[];
}

export interface SalesOrderListResponse {
  data: SalesOrderListItem[];
  meta: PageMeta;
  awaiting_delivery: number;
}

export interface Attachment {
  id: string;
  entity_type: string;
  entity_id: string;
  file_name: string;
  mime_type?: string | null;
  size?: number | null;
  url: string;
  created_at: string;
}
