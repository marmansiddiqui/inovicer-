export interface Customer {
  id: string;
  name: string;
  company_name?: string;
  phone: string;
  whatsapp?: string;
  email: string;
  address: string;
  meter_number?: string;
  previous_reading?: number;
  current_reading?: number;
  notes?: string;
  created_at: string;
}

export interface InvoiceItem {
  id: string;
  item_name: string;
  quantity: number;
  price: number;
}

export interface UtilityInvoiceDetails {
  utility_type: 'Electricity' | 'Water' | 'Gas';
  previous_reading: number;
  current_reading: number;
  units_consumed: number;
  unit_rate: number;
  service_charges: number;
  meter_rent: number;
  late_fee: number;
}

export type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Partial Paid' | 'Due' | 'Overdue' | 'Cancelled';

export interface Invoice {
  id: string;
  invoice_number: string;
  customer_id: string;
  type: 'normal' | 'utility';
  status: InvoiceStatus;
  issue_date: string;
  due_date: string;
  subtotal: number;
  tax: number; // percentage
  discount: number; // actual amount discount
  total: number;
  created_at: string;
  notes?: string;
  items?: InvoiceItem[];
  utility_details?: UtilityInvoiceDetails;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: 'Cash' | 'Bank Transfer' | 'Easypaisa' | 'JazzCash' | 'Credit Card';
  payment_date: string;
}

export interface TemplateLayout {
  logoPosition: 'left' | 'center' | 'right';
  headerPosition: 'left' | 'right';
  customerSection: 'left' | 'right';
  signatureSection: 'left' | 'right';
  headerColor: string;
  textColor: string;
  tableColor: string;
  accentColor: string;
  fontFamily: 'Inter' | 'Space Grotesk' | 'Playfair Display' | 'JetBrains Mono';
  fontSize: 'sm' | 'md' | 'lg';
  fontWeight: 'normal' | 'medium' | 'bold';
  showTaxSection: boolean;
  showDiscountSection: boolean;
  showNotesSection: boolean;
  showSignatureSection: boolean;
}

export interface InvoiceTemplate {
  id: string;
  template_name: string;
  layout_json: TemplateLayout;
}

export interface BusinessDetails {
  name: string;
  address: string;
  phone: string;
  email: string;
  logo_url?: string;
  tax_number?: string;
  registration_number?: string;
  logo_position?: 'left' | 'center' | 'right';
  logo_size?: number;
  logo_type?: 'emoji' | 'image';
  logo_emoji?: string;
}

export interface UtilitySettings {
  electricity_unit_cost: number;
  water_unit_cost: number;
  gas_unit_cost: number;
  electricity_meter_charge: number;
  water_meter_charge: number;
  gas_meter_charge: number;
  default_service_charge: number;
}

export interface SystemSettings {
  business_details: BusinessDetails;
  theme: 'light' | 'dark' | 'system';
  currency: 'PKR' | 'USD' | 'EUR' | string;
  tax_percentage: number;
  utility_settings: UtilitySettings;
  google_sheets_settings?: {
    client_id?: string;
    spreadsheet_id?: string;
    is_connected?: boolean;
    last_synced_at?: string;
  };
}

export interface ActivityLog {
  id: string;
  type: 'invoice_created' | 'invoice_paid' | 'customer_added' | 'invoice_edited';
  description: string;
  timestamp: string;
  details?: string;
}
