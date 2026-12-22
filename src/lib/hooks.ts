"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiUpload } from "./fetcher";
import type { ApiCompany, ApiMe, DashboardSummary } from "./api";

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: () => api<ApiMe>("auth/me") });
}

interface CompaniesResponse {
  data: ApiCompany[];
  current: string | null;
}

export function useCompanies() {
  return useQuery({
    queryKey: ["companies"],
    queryFn: async () => {
      const res = await fetch("/api/company");
      if (!res.ok) throw new Error("Gagal memuat perusahaan");
      return (await res.json()) as CompaniesResponse;
    },
  });
}

export function useSelectCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (company_id: string) => {
      const res = await fetch("/api/company", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ company_id }),
      });
      if (!res.ok) throw new Error("Gagal memilih perusahaan");
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: () => api<DashboardSummary>("dashboard/summary"),
  });
}

/** Invalidate semua query yang key-nya diawali prefix. */
export function useInvalidate() {
  const qc = useQueryClient();
  return (prefix: string[]) => qc.invalidateQueries({ queryKey: prefix });
}

// ── Sales ──────────────────────────────────────────────────

import type {
  BillDetail, BillListItem, CashBankAccount, Contact, ContactDetail, ContactPayload,
  AccountingPeriod, CoaAccount, CreateAccountBody, CreateJournalBody,
  CashBankSummary, CashTransaction,
  CreateCashTransactionBody, CreateExpenseBody, CreateTransferBody,
  CustomerStatement, ExpenseAccount, ExpenseListItem,
  ExpenseListResponse, GeneralLedgerResponse,
  JournalEntryDetail, JournalEntryListResponse, InvoiceDetail, InvoiceListItem, PageMeta, Paged, Product,
  OpenPayable, SupplierPaymentDetail, SupplierPaymentListResponse,
  SupplierPaymentPayload, TaxCode,
  CreateProductBody, CreateStockOpnameBody, StockMovement, StockOpnameResult,
  AccountingPolicy, AuditLogEntry, CompanyDetail, InviteUserBody, MembershipUser,
  NumberingRule, Role, SubscriptionInfo, TaxConfig, UpdateAccountingPolicyBody,
  UpdateCompanyBody, UpdateNumberingBody, UpdateTaxConfigBody,
  BalanceSheet, CashFlow, IncomeStatement, TaxSummary, TaxTransactionsResponse,
  TrialBalance,
} from "./api";

export interface InvoiceFilters {
  search?: string;
  status?: string;
  customer_id?: string;
  from?: string;
  to?: string;
  unpaid?: boolean;
  overdue?: boolean;
  page?: number;
  limit?: number;
}

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
};

export function useInvoices(f: InvoiceFilters) {
  return useQuery({
    queryKey: ["invoices", f],
    queryFn: () =>
      api<{ data: InvoiceListItem[]; meta: PageMeta }>(
        `sales-invoices${qs({ ...f })}`,
      ),
    placeholderData: (prev) => prev,
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: ["invoice", id],
    queryFn: () => api<InvoiceDetail>(`sales-invoices/${id}`),
    enabled: Boolean(id),
  });
}

export function useCustomers() {
  return useQuery({
    queryKey: ["contacts", "customer"],
    queryFn: () => api<Paged<Contact>>("contacts?type=customer&limit=100"),
    select: (d) => d.data,
    staleTime: 5 * 60_000,
  });
}

export interface ContactListFilters {
  type?: "customer" | "supplier" | "other";
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export function useContacts(f: ContactListFilters) {
  return useQuery({
    queryKey: ["contacts", "list", f],
    queryFn: () => api<{ data: Contact[]; meta: PageMeta; type_counts: { customer: number; supplier: number; other: number } }>(`contacts${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

export function useContact(id?: string) {
  return useQuery({
    queryKey: ["contact", id],
    queryFn: () => api<ContactDetail>(`contacts/${id}`),
    enabled: Boolean(id),
  });
}

export function useCustomerStatement(id?: string, from?: string, to?: string) {
  return useQuery({
    queryKey: ["customer-statement", id, from, to],
    queryFn: () => api<CustomerStatement>(`customers/${id}/statement${qs({ from, to })}`),
    enabled: Boolean(id),
  });
}

export function useContactMutation(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ContactPayload) =>
      api<Contact>(id ? `contacts/${id}` : "contacts", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contacts"] });
      qc.invalidateQueries({ queryKey: ["contact"] });
      qc.invalidateQueries({ queryKey: ["customer-statement"] });
    },
  });
}

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: () => api<Paged<Product>>("products?limit=100"),
    select: (d) => d.data,
    staleTime: 5 * 60_000,
  });
}

export function useTaxCodes() {
  return useQuery({
    queryKey: ["tax-codes"],
    queryFn: () => api<TaxCode[]>("tax-codes"),
    staleTime: 5 * 60_000,
  });
}

export function useCashAccounts() {
  return useQuery({
    queryKey: ["cash-accounts"],
    queryFn: () => api<CashBankAccount[]>("cash-bank/accounts"),
    staleTime: 5 * 60_000,
  });
}

/** Buat akun kas/bank baru (dipakai modal "Akun Baru"). */
export function useCreateCashAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { account_id: string; type: string; bank_name?: string; account_no?: string }) =>
      api("cash-bank/accounts", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
      qc.invalidateQueries({ queryKey: ["cash-bank-summary"] });
    },
  });
}

export function useUpdateCashAccount(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { is_active?: boolean; bank_name?: string; account_no?: string }) =>
      api(`cash-bank/accounts/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
      qc.invalidateQueries({ queryKey: ["cash-bank-summary"] });
    },
  });
}

export function useDeleteCashAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`cash-bank/accounts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
      qc.invalidateQueries({ queryKey: ["cash-bank-summary"] });
    },
  });
}

/** Semua akun GL posting (untuk select "Akun Lawan"). */
export function usePostingAccounts() {
  return useQuery({
    queryKey: ["accounts", "posting"],
    queryFn: () => api<ExpenseAccount[]>("accounts?posting_only=true"),
    staleTime: 5 * 60_000,
  });
}

export function useInvoiceMutation(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) =>
      api(id ? `sales-invoices/${id}` : "sales-invoices", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["invoice"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useInvoiceAction(id: string, action: "post" | "void" | "send") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`sales-invoices/${id}/${action}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoice", id] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export interface QuoteFilters {
  status?: string;
  from?: string;
  to?: string;
  open?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export function useSalesQuotes(f: QuoteFilters) {
  return useQuery({
    queryKey: ["quotes", f],
    queryFn: () =>
      api<import("./api").QuoteListResponse>(`sales-quotes${qs({ ...f, open: f.open ? "true" : undefined })}`),
    placeholderData: (prev) => prev,
  });
}

export function useSalesQuote(id?: string) {
  return useQuery({
    queryKey: ["quote", id],
    queryFn: () => api<import("./api").QuoteDetail>(`sales-quotes/${id}`),
    enabled: Boolean(id),
  });
}

export function useQuoteMutation(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) =>
      api(id ? `sales-quotes/${id}` : "sales-quotes", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quote"] });
    },
  });
}

export function useQuoteAction(
  id: string,
  action: "send" | "accept" | "reject" | "duplicate" | "convert",
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`sales-quotes/${id}/${action}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quote", id] });
      qc.invalidateQueries({ queryKey: ["quotes"] });
    },
  });
}

export function useDeleteQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`sales-quotes/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["quotes"] }),
  });
}

export interface SalesOrderFilters {
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useSalesOrders(f: SalesOrderFilters) {
  return useQuery({
    queryKey: ["sales-orders", f],
    queryFn: () =>
      api<import("./api").SalesOrderListResponse>(`sales-orders${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

export function useSalesOrder(id?: string) {
  return useQuery({
    queryKey: ["sales-order", id],
    queryFn: () => api<import("./api").SalesOrderDetail>(`sales-orders/${id}`),
    enabled: Boolean(id),
  });
}

export function useOrderMutation(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) =>
      api(id ? `sales-orders/${id}` : "sales-orders", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-orders"] });
      qc.invalidateQueries({ queryKey: ["sales-order"] });
    },
  });
}

export function useOrderAction(
  id: string,
  action: "confirm" | "send" | "cancel" | "invoice",
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`sales-orders/${id}/${action}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-order", id] });
      qc.invalidateQueries({ queryKey: ["sales-orders"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
}

export function useDeliverOrder(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) =>
      api(`sales-orders/${id}/deliveries`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-order", id] });
      qc.invalidateQueries({ queryKey: ["sales-orders"] });
      qc.invalidateQueries({ queryKey: ["stock-movements"] });
    },
  });
}

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`sales-orders/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-orders"] }),
  });
}

export function useAttachments(entityType?: string, entityId?: string) {
  return useQuery({
    queryKey: ["attachments", entityType, entityId],
    queryFn: () =>
      api<import("./api").Attachment[]>(
        `attachments${qs({ entity_type: entityType, entity_id: entityId })}`,
      ),
    enabled: Boolean(entityType && entityId),
  });
}

export function useUploadAttachment(entityType: string, entityId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return apiUpload(
        `attachments${qs({ entity_type: entityType, entity_id: entityId })}`,
        form,
      );
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["attachments", entityType, entityId] }),
  });
}

export function useDeleteAttachment(entityType: string, entityId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`attachments/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["attachments", entityType, entityId] }),
  });
}

export function usePayments(f: {
  search?: string;
  customer_id?: string;
  method?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["payments", f],
    queryFn: () =>
      api<import("./api").PaymentListResponse>(`customer-payments${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

export function usePayment(id: string) {
  return useQuery({
    queryKey: ["payments", "detail", id],
    queryFn: () => api<import("./api").PaymentDetail>(`customer-payments/${id}`),
    enabled: Boolean(id),
  });
}

/** Invoice terbuka pelanggan — untuk tabel alokasi di form pembayaran. */
export function useOpenReceivables(customerId?: string) {
  return useQuery({
    queryKey: ["receivables", "open", customerId],
    queryFn: () =>
      api<import("./api").OpenReceivable[]>(`receivables?customer_id=${customerId}`),
    enabled: Boolean(customerId),
  });
}

export function useVoidPayment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api(`customer-payments/${id}/void`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: import("./api").CreatePaymentBody) =>
      api("customer-payments", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoice"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ── Purchasing ───────────────────────────────────────────────

export interface BillFilters {
  search?: string;
  status?: string;
  supplier_id?: string;
  unpaid?: boolean;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface BillListSummary {
  total_outstanding: string | number;
  total_billed: string | number;
}

export function useBills(f: BillFilters) {
  return useQuery({
    queryKey: ["bills", f],
    queryFn: () =>
      api<{ data: BillListItem[]; meta: PageMeta; summary: BillListSummary }>(
        `purchase-invoices${qs({ ...f })}`,
      ),
    placeholderData: (prev) => prev,
  });
}

export function useBill(id: string) {
  return useQuery({
    queryKey: ["bill", id],
    queryFn: () => api<BillDetail>(`purchase-invoices/${id}`),
    enabled: Boolean(id),
  });
}

export function useSuppliers() {
  return useQuery({
    queryKey: ["contacts", "supplier"],
    queryFn: () => api<Paged<Contact>>("contacts?type=supplier&limit=100"),
    select: (d) => d.data,
    staleTime: 5 * 60_000,
  });
}

export function useCreateBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) =>
      api<BillListItem>("purchase-invoices", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bills"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useBillAction(id: string, action: "post" | "void") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`purchase-invoices/${id}/${action}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bill", id] });
      qc.invalidateQueries({ queryKey: ["bills"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export interface SupplierPaymentFilters {
  search?: string;
  supplier_id?: string;
  method?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function useSupplierPayments(f: SupplierPaymentFilters) {
  return useQuery({
    queryKey: ["supplier-payments", f],
    queryFn: () => api<SupplierPaymentListResponse>(`supplier-payments${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

export function useSupplierPayment(id: string) {
  return useQuery({
    queryKey: ["supplier-payment", id],
    queryFn: () => api<SupplierPaymentDetail>(`supplier-payments/${id}`),
    enabled: Boolean(id),
  });
}

export function useOpenPayables(supplierId?: string) {
  return useQuery({
    queryKey: ["open-payables", supplierId],
    queryFn: () => api<OpenPayable[]>(`payables?supplier_id=${supplierId}`),
    enabled: Boolean(supplierId),
  });
}

export function useVoidSupplierPayment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`supplier-payments/${id}/void`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["supplier-payments"] });
      qc.invalidateQueries({ queryKey: ["supplier-payment", id] });
      qc.invalidateQueries({ queryKey: ["bills"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCreateSupplierPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SupplierPaymentPayload) =>
      api("supplier-payments", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bill"] });
      qc.invalidateQueries({ queryKey: ["bills"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ---- Expenses ----

export interface ExpenseFilters {
  search?: string;
  status?: string;
  category?: string;
  cash_account_id?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function useExpenses(f: ExpenseFilters) {
  return useQuery({
    queryKey: ["expenses", f],
    queryFn: () => api<ExpenseListResponse>(`expenses${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

/** Akun GL kategori EXPENSE untuk select "Akun Beban". */
export function useExpenseAccounts() {
  return useQuery({
    queryKey: ["accounts", "expense"],
    queryFn: () => api<ExpenseAccount[]>("accounts?category=EXPENSE&posting_only=true"),
    staleTime: 5 * 60_000,
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateExpenseBody) =>
      api<ExpenseListItem>("expenses", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
    },
  });
}

export function useExpenseAction(id: string, action: "post" | "void") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`expenses/${id}/${action}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
    },
  });
}

// ---- Cash & Bank ----

export function useCashBankSummary() {
  return useQuery({
    queryKey: ["cash-bank-summary"],
    queryFn: () => api<CashBankSummary>("cash-bank/summary"),
    staleTime: 30_000,
  });
}

export interface CashTransactionFilters {
  search?: string;
  cash_account_id?: string;
  direction?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function useCashTransactions(f: CashTransactionFilters) {
  return useQuery({
    queryKey: ["cash-transactions", f],
    queryFn: () => api<{ data: CashTransaction[]; meta: PageMeta }>(`cash-bank/transactions${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

export function useCreateCashTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCashTransactionBody) =>
      api<CashTransaction>("cash-bank/transactions", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-transactions"] });
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
      qc.invalidateQueries({ queryKey: ["cash-bank-summary"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCreateTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTransferBody) =>
      api("cash-bank/transfers", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-transactions"] });
      qc.invalidateQueries({ queryKey: ["cash-accounts"] });
      qc.invalidateQueries({ queryKey: ["cash-bank-summary"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ---- Accounting ----

export function useCoaAccounts(search?: string) {
  return useQuery({
    queryKey: ["coa-accounts", search],
    queryFn: () => api<CoaAccount[]>(`accounts${qs({ search })}`),
    staleTime: 30_000,
  });
}

export function useCreateCoaAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAccountBody) =>
      api<CoaAccount>("accounts", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coa-accounts"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
}

export function useUpdateCoaAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; description?: string; is_active?: boolean }) =>
      api<CoaAccount>(`accounts/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coa-accounts"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
}

export interface JournalFilters {
  search?: string;
  status?: string;
  reference?: string;
  source_type?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function useJournalEntries(f: JournalFilters) {
  return useQuery({
    queryKey: ["journals", f],
    queryFn: () => api<JournalEntryListResponse>(`journal-entries${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });
}

export function useJournalEntry(id: string) {
  return useQuery({
    queryKey: ["journal", id],
    queryFn: () => api<JournalEntryDetail>(`journal-entries/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateJournal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateJournalBody) =>
      api<JournalEntryDetail>("journal-entries", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journals"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["coa-accounts"] });
    },
  });
}

export function useReverseJournal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<JournalEntryDetail>(`journal-entries/${id}/reverse`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journals"] });
      qc.invalidateQueries({ queryKey: ["journal"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["coa-accounts"] });
    },
  });
}

export function useAccountingPeriods() {
  return useQuery({
    queryKey: ["accounting-periods"],
    queryFn: () => api<AccountingPeriod[]>("accounting-periods"),
    staleTime: 30_000,
  });
}

export function useClosePeriod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`accounting-periods/${id}/close`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounting-periods"] }),
  });
}

export function useReopenPeriod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`accounting-periods/${id}/reopen`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounting-periods"] }),
  });
}

export interface LedgerParams {
  account_id?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

export function useGeneralLedger(p: LedgerParams) {
  return useQuery({
    queryKey: ["general-ledger", p],
    queryFn: () => api<GeneralLedgerResponse>(`reports/general-ledger${qs({ ...p })}`),
    enabled: Boolean(p.account_id),
    placeholderData: (prev) => prev,
  });
}

/** Produk dengan filter (dipakai halaman Inventory → Products). */
export function useProductsPaged(params: { page?: number; limit?: number; search?: string; type?: string; is_active?: string }) {
  return useQuery({
    queryKey: ["products-paged", params],
    queryFn: () => api<Paged<Product>>(`products${qs({ ...params })}`),
    placeholderData: (prev) => prev,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateProductBody) => api<Product>("products", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["products-paged"] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<CreateProductBody> & { id: string }) =>
      api<Product>(`products/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["products-paged"] });
    },
  });
}

export function useStockMovements(params: { page?: number; limit?: number; product_id?: string; type?: string; from?: string; to?: string; search?: string }) {
  return useQuery({
    queryKey: ["stock-movements", params],
    queryFn: () => api<Paged<StockMovement>>(`inventory/movements${qs({ ...params })}`),
    placeholderData: (prev) => prev,
  });
}

export function useCreateStockOpname() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateStockOpnameBody) =>
      api<StockOpnameResult>("inventory/stock-opname", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock-movements"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["products-paged"] });
      qc.invalidateQueries({ queryKey: ["journals"] });
    },
  });
}

// ─────────────────────────── Settings ───────────────────────────

export function useCompany(companyId: string | null | undefined) {
  return useQuery({
    queryKey: ["company", companyId],
    enabled: !!companyId,
    queryFn: () => api<CompanyDetail>(`companies/${companyId}`),
  });
}

export function useUpdateCompany(companyId: string | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateCompanyBody) =>
      api<CompanyDetail>(`companies/${companyId}`, { method: "PUT", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company"] });
      qc.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}

export function useUsers() {
  return useQuery({
    queryKey: ["settings", "users"],
    queryFn: () => api<MembershipUser[]>("users"),
  });
}

export function useRoles() {
  return useQuery({
    queryKey: ["settings", "roles"],
    queryFn: () => api<Role[]>("roles"),
  });
}

export function useInviteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: InviteUserBody) =>
      api<MembershipUser>("users/invite", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "users"] }),
  });
}

export function useUpdateMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; role_id?: string; status?: string }) =>
      api<MembershipUser>(`users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "users"] }),
  });
}

export function useAccountingPolicy() {
  return useQuery({
    queryKey: ["settings", "accounting-policy"],
    queryFn: () => api<AccountingPolicy>("settings/accounting-policy"),
  });
}

export function useUpdateAccountingPolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateAccountingPolicyBody) =>
      api<AccountingPolicy>("settings/accounting-policy", { method: "PUT", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "accounting-policy"] }),
  });
}

export function useTaxConfig() {
  return useQuery({
    queryKey: ["settings", "tax-config"],
    queryFn: () => api<TaxConfig>("tax/config"),
  });
}

export function useUpdateTaxConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateTaxConfigBody) =>
      api<TaxConfig>("tax/config", { method: "PUT", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "tax-config"] }),
  });
}

export function useNumbering() {
  return useQuery({
    queryKey: ["settings", "numbering"],
    queryFn: () => api<NumberingRule[]>("settings/numbering"),
  });
}

export function useUpdateNumbering() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, ...body }: UpdateNumberingBody & { docType: string }) =>
      api<NumberingRule>(`settings/numbering/${docType}`, { method: "PUT", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "numbering"] }),
  });
}

export function useSubscription() {
  return useQuery({
    queryKey: ["settings", "subscription"],
    queryFn: () => api<SubscriptionInfo>("settings/subscription"),
  });
}

export function useAuditLogs(params: {
  page?: number;
  limit?: number;
  entity?: string;
  action?: string;
  user_id?: string;
  from?: string;
  to?: string;
  search?: string;
}) {
  const qs = new URLSearchParams();
  qs.set("page", String(params.page ?? 1));
  qs.set("limit", String(params.limit ?? 20));
  if (params.entity) qs.set("entity", params.entity);
  if (params.action) qs.set("action", params.action);
  if (params.user_id) qs.set("user_id", params.user_id);
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.search) qs.set("search", params.search);
  return useQuery({
    queryKey: ["audit-logs", qs.toString()],
    queryFn: () => api<Paged<AuditLogEntry>>(`audit-logs?${qs}`),
  });
}

// ─────────────────────────── Reports ───────────────────────────

export function useTrialBalance(year?: number, month?: number) {
  return useQuery({
    queryKey: ["reports", "trial-balance", year, month],
    queryFn: () => api<TrialBalance>(`reports/trial-balance${qs({ year, month })}`),
  });
}

export function useBalanceSheet(asOf?: string) {
  return useQuery({
    queryKey: ["reports", "balance-sheet", asOf],
    queryFn: () => api<BalanceSheet>(`reports/balance-sheet${qs({ as_of: asOf })}`),
  });
}

export function useIncomeStatement(from?: string, to?: string) {
  return useQuery({
    queryKey: ["reports", "income-statement", from, to],
    queryFn: () => api<IncomeStatement>(`reports/income-statement${qs({ from, to })}`),
  });
}

export function useCashFlow(from?: string, to?: string) {
  return useQuery({
    queryKey: ["reports", "cash-flow", from, to],
    queryFn: () => api<CashFlow>(`reports/cash-flow${qs({ from, to })}`),
  });
}

export function useTaxTransactions(params: {
  direction?: string;
  type?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["tax-transactions", params],
    queryFn: () => api<TaxTransactionsResponse>(`tax-transactions${qs({ ...params })}`),
    placeholderData: (prev) => prev,
  });
}

export function useTaxSummary(year?: number, month?: number) {
  return useQuery({
    queryKey: ["reports", "tax-summary", year, month],
    queryFn: () => api<TaxSummary>(`reports/tax-summary${qs({ year, month })}`),
  });
}
