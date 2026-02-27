// Partner Types
export interface Partner {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  country?: string;
  tax_number?: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePartnerInput {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  country?: string;
  tax_number?: string;
}

export interface UpdatePartnerInput extends Partial<CreatePartnerInput> {}

// Bank Account Types
export interface BankAccount {
  id: number;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  partner_id?: number;
  created_at: string;
  updated_at: string;
}

export interface AddBankAccountInput {
  partner_id: number;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
}

// Invoice Item Types
export interface InvoiceItem {
  name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  unit?: string;
  tax_code?: string;
  discount?: number;
  discount_type?: 'percentage' | 'fixed';
}

// Sales Invoice Types
export interface SalesInvoice {
  id: number;
  invoice_number: string;
  partner_id: number;
  partner?: Partner;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issue_date: string;
  due_date: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total: number;
  currency: string;
  notes?: string;
  items: InvoiceItem[];
  payment_url?: string;
  pdf_url?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSalesInvoiceInput {
  partner_id: number;
  invoice_number?: string;
  issue_date?: string;
  due_date: string;
  currency?: string;
  notes?: string;
  items: InvoiceItem[];
}

export interface UpdateSalesInvoiceInput extends Partial<CreateSalesInvoiceInput> {}

// Purchase Invoice Types
export interface PurchaseInvoice {
  id: number;
  invoice_number: string;
  partner_id: number;
  partner?: Partner;
  status: 'draft' | 'received' | 'paid' | 'overdue' | 'cancelled';
  issue_date: string;
  due_date: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total: number;
  currency: string;
  notes?: string;
  items: InvoiceItem[];
  created_at: string;
  updated_at: string;
}

export interface CreatePurchaseInvoiceInput {
  partner_id: number;
  invoice_number?: string;
  issue_date?: string;
  due_date: string;
  currency?: string;
  notes?: string;
  items: InvoiceItem[];
}

export interface UpdatePurchaseInvoiceInput extends Partial<CreatePurchaseInvoiceInput> {}

// Payment Types
export type PaymentMethod =
  | 'bank_transfer'
  | 'virtual_account'
  | 'credit_card'
  | 'qris'
  | 'ewallet_ovo'
  | 'ewallet_dana'
  | 'ewallet_gopay'
  | 'ewallet_shopeepay';

export interface PaymentTransaction {
  id: number;
  invoice_id: number;
  amount: number;
  status: 'pending' | 'success' | 'failed' | 'expired' | 'cancelled';
  payment_method: PaymentMethod;
  payment_url?: string;
  va_number?: string;
  qr_code?: string;
  expired_at: string;
  paid_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentInput {
  invoice_id: number;
  payment_method: PaymentMethod;
  amount?: number;
}

export interface PaymentMethodInfo {
  code: PaymentMethod;
  name: string;
  category: string;
  is_active: boolean;
  min_amount?: number;
  max_amount?: number;
}

// Balance Types
export interface DigitalBalance {
  available_balance: number;
  pending_balance: number;
  currency: string;
}

export interface BalanceTransaction {
  id: number;
  type: 'credit' | 'debit';
  amount: number;
  balance_after: number;
  description: string;
  reference_id?: string;
  created_at: string;
}

// Withdrawal Types
export interface WithdrawalRequest {
  id: number;
  amount: number;
  status: 'pending' | 'processing' | 'success' | 'failed';
  bank_account_id: number;
  bank_account?: BankAccount;
  created_at: string;
  updated_at: string;
}

export interface CreateWithdrawalInput {
  amount: number;
  bank_account_id: number;
}

// Utility Types
export interface TaxCode {
  code: string;
  name: string;
  rate: number;
}

export interface UnitOfMeasurement {
  code: string;
  name: string;
}

export interface ServiceStatus {
  status: 'operational' | 'degraded' | 'maintenance';
  message?: string;
  timestamp: string;
}

// E-Stamp (Meterai) Types
export interface EStampBalance {
  available: number;
  used: number;
}

// API Response Types
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface PaginatedData<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

// List Query Params
export interface ListQueryParams {
  page?: number;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  [key: string]: unknown;
}

export interface InvoiceListParams extends ListQueryParams {
  status?: string;
  partner_id?: number;
  date_from?: string;
  date_to?: string;
}
