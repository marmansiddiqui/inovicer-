import { Customer, Invoice, Payment, InvoiceTemplate, SystemSettings, ActivityLog } from './types';

// Baseline settings
const DEFAULT_SETTINGS: SystemSettings = {
  business_details: {
    name: "Inovicer Solutions",
    address: "Plot 104, Blue Area, Islamabad, Pakistan",
    phone: "+92 51 1234567",
    email: "billing@inovicer.co",
    logo_url: "",
    tax_number: "NTN-8472910-4",
    registration_number: "SEC-91820",
    logo_position: "left",
    logo_size: 64,
    logo_type: "emoji",
    logo_emoji: "🚀"
  },
  theme: "light",
  currency: "PKR",
  tax_percentage: 16,
  utility_settings: {
    electricity_unit_cost: 32,
    water_unit_cost: 15,
    gas_unit_cost: 25,
    electricity_meter_charge: 150,
    water_meter_charge: 50,
    gas_meter_charge: 100,
    default_service_charge: 250
  }
};

// Seed Customers
const SEED_CUSTOMERS: Customer[] = [];

// Seed Invoices
const SEED_INVOICES: Invoice[] = [];

// Seed Payments
const SEED_PAYMENTS: Payment[] = [];

// Default Template presets (Module 4)
const DEFAULT_TEMPLATES: InvoiceTemplate[] = [
  {
    id: "tmpl_classic",
    template_name: "Shop Invoice Template",
    layout_json: {
      logoPosition: "left",
      headerPosition: "right",
      customerSection: "left",
      signatureSection: "right",
      headerColor: "#1e293b", // slate-800
      textColor: "#334155", // slate-700
      tableColor: "#f1f5f9", // slate-100
      accentColor: "#3b82f6", // blue-500
      fontFamily: "Inter",
      fontSize: "md",
      fontWeight: "medium",
      showTaxSection: true,
      showDiscountSection: true,
      showNotesSection: true,
      showSignatureSection: true
    }
  },
  {
    id: "tmpl_utility",
    template_name: "Utility Bill Template",
    layout_json: {
      logoPosition: "center",
      headerPosition: "left",
      customerSection: "left",
      signatureSection: "right",
      headerColor: "#14532d", // dark green
      textColor: "#1f2937",
      tableColor: "#f0fdf4", // emerald-50
      accentColor: "#16a34a", // green-600
      fontFamily: "Space Grotesk",
      fontSize: "md",
      fontWeight: "bold",
      showTaxSection: true,
      showDiscountSection: false,
      showNotesSection: true,
      showSignatureSection: true
    }
  },
  {
    id: "tmpl_minimal",
    template_name: "Modern Service Template",
    layout_json: {
      logoPosition: "left",
      headerPosition: "left",
      customerSection: "right",
      signatureSection: "right",
      headerColor: "#4f46e5", // indigo-600
      textColor: "#4b5563", // gray-600
      tableColor: "#f3f4f6", // gray-100
      accentColor: "#6366f1", // indigo-500
      fontFamily: "JetBrains Mono",
      fontSize: "sm",
      fontWeight: "normal",
      showTaxSection: true,
      showDiscountSection: true,
      showNotesSection: true,
      showSignatureSection: false
    }
  }
];

// Seed Activity
const SEED_ACTIVITIES: ActivityLog[] = [];

// Storage Keys
const KEYS = {
  SETTINGS: "inovicer_settings",
  CUSTOMERS: "inovicer_customers",
  INVOICES: "inovicer_invoices",
  PAYMENTS: "inovicer_payments",
  TEMPLATES: "inovicer_templates",
  ACTIVITIES: "inovicer_activities"
};

// Initial state setups
export const initializeDb = () => {
  const existingCustomers = localStorage.getItem(KEYS.CUSTOMERS);
  let containsOldSeed = false;
  if (existingCustomers) {
    try {
      const parsed = JSON.parse(existingCustomers);
      if (Array.isArray(parsed)) {
        containsOldSeed = parsed.some((c: any) => c && (c.id === 'cust_1' || c.id === 'cust_2' || c.id === 'cust_3' || c.id === 'cust_4'));
      }
    } catch (e) {
      // invalid JSON
    }
  }

  if (containsOldSeed || !existingCustomers) {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(SEED_CUSTOMERS));
    localStorage.setItem(KEYS.INVOICES, JSON.stringify(SEED_INVOICES));
    localStorage.setItem(KEYS.PAYMENTS, JSON.stringify(SEED_PAYMENTS));
    localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(SEED_ACTIVITIES));
  }

  if (!localStorage.getItem(KEYS.SETTINGS)) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem(KEYS.TEMPLATES)) {
    localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(DEFAULT_TEMPLATES));
  }
};

// Helper methods to Fetch & Update
export const getSettings = (): SystemSettings => {
  initializeDb();
  return JSON.parse(localStorage.getItem(KEYS.SETTINGS) || JSON.stringify(DEFAULT_SETTINGS));
};

export const saveSettings = (settings: SystemSettings) => {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  addActivity("invoice_edited", "Updated business settings & billing preferences.", settings.business_details.name);
};

export const getCustomers = (): Customer[] => {
  initializeDb();
  return JSON.parse(localStorage.getItem(KEYS.CUSTOMERS) || "[]");
};

export const saveCustomers = (customers: Customer[]) => {
  localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
};

export const getInvoices = (): Invoice[] => {
  initializeDb();
  return JSON.parse(localStorage.getItem(KEYS.INVOICES) || "[]");
};

export const saveInvoices = (invoices: Invoice[]) => {
  localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
};

export const getPayments = (): Payment[] => {
  initializeDb();
  return JSON.parse(localStorage.getItem(KEYS.PAYMENTS) || "[]");
};

export const savePayments = (payments: Payment[]) => {
  localStorage.setItem(KEYS.PAYMENTS, JSON.stringify(payments));
};

export const getTemplates = (): InvoiceTemplate[] => {
  initializeDb();
  return JSON.parse(localStorage.getItem(KEYS.TEMPLATES) || "[]");
};

export const saveTemplates = (templates: InvoiceTemplate[]) => {
  localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(templates));
};

export const getActivities = (): ActivityLog[] => {
  initializeDb();
  return JSON.parse(localStorage.getItem(KEYS.ACTIVITIES) || "[]");
};

export const addActivity = (type: ActivityLog['type'], description: string, details?: string) => {
  const activities = getActivities();
  const newActivity: ActivityLog = {
    id: `act_${Date.now()}`,
    type,
    description,
    timestamp: new Date().toISOString(),
    details
  };
  activities.unshift(newActivity);
  localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(activities.slice(0, 50))); // limit to 50 logs
};

// Advanced calculation helper for invoices
export const calculateInvoiceTotal = (invoice: Omit<Invoice, 'total' | 'subtotal'>, items?: { quantity: number; price: number }[], utilityDetails?: typeof invoice.utility_details) => {
  let subtotal = 0;
  if (invoice.type === 'normal' && items) {
    subtotal = items.reduce((acc, item) => acc + (item.quantity * item.price), 0);
  } else if (invoice.type === 'utility' && utilityDetails) {
    const consumed = Math.max(0, utilityDetails.current_reading - utilityDetails.previous_reading);
    subtotal = consumed * utilityDetails.unit_rate;
  }

  const discountAmount = invoice.discount || 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxableAmount * (invoice.tax || 0)) / 100;
  
  let finalTotal = taxableAmount + taxAmount;

  if (invoice.type === 'utility' && utilityDetails) {
    // Add meter rent & service charges
    finalTotal += (utilityDetails.meter_rent || 0) + (utilityDetails.service_charges || 0);
    // If overdue status manually designated or past due, we could append late fee
    if (invoice.status === 'Overdue') {
      finalTotal += (utilityDetails.late_fee || 0);
    }
  }

  return { subtotal, total: Number(finalTotal.toFixed(2)) };
};

// Module 8 (Data Backup & Restore) Core Functions
export interface BackupData {
  settings: SystemSettings;
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  templates: InvoiceTemplate[];
  activities: ActivityLog[];
  exported_at: string;
}

export const exportFullBackup = (): string => {
  const backup: BackupData = {
    settings: getSettings(),
    customers: getCustomers(),
    invoices: getInvoices(),
    payments: getPayments(),
    templates: getTemplates(),
    activities: getActivities(),
    exported_at: new Date().toISOString()
  };
  return JSON.stringify(backup, null, 2);
};

export const restoreFromBackup = (backupJson: string): boolean => {
  try {
    const backup: BackupData = JSON.parse(backupJson);
    if (!backup.settings || !backup.customers || !backup.invoices || !backup.payments) {
      return false;
    }
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(backup.settings));
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(backup.customers));
    localStorage.setItem(KEYS.INVOICES, JSON.stringify(backup.invoices));
    localStorage.setItem(KEYS.PAYMENTS, JSON.stringify(backup.payments));
    if (backup.templates) localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(backup.templates));
    if (backup.activities) localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(backup.activities));
    
    addActivity("customer_added", "Database restored successfully from local backup file.", `File Dated: ${backup.exported_at}`);
    return true;
  } catch (e) {
    console.error("Backup restoration failed:", e);
    return false;
  }
};
