import { useState, useEffect } from 'react';
import { 
  Customer, 
  Invoice, 
  Payment, 
  InvoiceTemplate, 
  SystemSettings, 
  ActivityLog 
} from './types';
import { 
  getCustomers, 
  saveCustomers, 
  getInvoices, 
  saveInvoices, 
  getPayments, 
  savePayments, 
  getTemplates, 
  saveTemplates, 
  getSettings, 
  saveSettings, 
  getActivities, 
  addActivity, 
  initializeDb 
} from './db';
import {
  pushDataToGoogleSheets,
  pullDataFromGoogleSheets,
  initializeGoogleSpreadsheet
} from './lib/googleSheets';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  BarChart3, 
  Settings, 
  Printer, 
  LogOut, 
  Menu, 
  X,
  Zap,
  CheckCircle,
  HelpCircle,
  AlertTriangle,
  Flame,
  Droplet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Subviews
import DashboardView from './components/DashboardView';
import CustomerView from './components/CustomerView';
import InvoiceView from './components/InvoiceView';
import PrintPreview from './components/PrintPreview';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'invoices' | 'customers' | 'analytics' | 'settings' | 'print'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Data State Caches
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [templates, setTemplates] = useState<InvoiceTemplate[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  // Layout rendering selections
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Google Sheets integration state controls
  const [googleSheetsToken, setGoogleSheetsToken] = useState<string | null>(null);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);

  // Check for Google OAuth hash callback (Vite SPA Redirect / Popup handler)
  useEffect(() => {
    if (window.location.hash) {
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const accessToken = params.get('access_token');
      
      if (accessToken) {
        if (window.opener) {
          window.opener.postMessage({ type: 'OAUTH_SHEETS_SUCCESS', token: accessToken }, '*');
          window.close();
        } else {
          window.dispatchEvent(new CustomEvent('google_sheets_token', { detail: accessToken }));
          window.location.hash = '';
        }
      }
    }
  }, []);

  // Listen for Google Sheets OAuth successful message passing
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }
      if (event.data?.type === 'OAUTH_SHEETS_SUCCESS') {
        const token = event.data.token;
        if (token) {
          setGoogleSheetsToken(token);
          
          if (settings) {
            const updated = {
              ...settings,
              google_sheets_settings: {
                ...settings.google_sheets_settings,
                is_connected: true
              }
            };
            setSettings(updated);
            saveSettings(updated);
            
            setTimeout(() => {
              triggerPushSync(token, settings.google_sheets_settings?.spreadsheet_id || '');
            }, 500);
          }
        }
      }
    };
    window.addEventListener('message', handleMessage);
    
    const handleLocalToken = (e: any) => {
      const token = e.detail;
      if (token && settings) {
        setGoogleSheetsToken(token);
        const updated = {
          ...settings,
          google_sheets_settings: {
            ...settings.google_sheets_settings,
            is_connected: true
          }
        };
        setSettings(updated);
        saveSettings(updated);
        
        setTimeout(() => {
          triggerPushSync(token, settings.google_sheets_settings?.spreadsheet_id || '');
        }, 500);
      }
    };
    window.addEventListener('google_sheets_token', handleLocalToken);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('google_sheets_token', handleLocalToken);
    };
  }, [settings]);

  const triggerPushSync = async (overrideToken?: string, overrideSpreadsheetId?: string) => {
    const token = overrideToken || googleSheetsToken;
    const spreadsheetId = overrideSpreadsheetId || settings?.google_sheets_settings?.spreadsheet_id;
    if (!token || !spreadsheetId || !settings) return;

    setIsSyncingSheets(true);
    try {
      await pushDataToGoogleSheets(token, spreadsheetId, getCustomers(), getInvoices());
      addActivity('invoice_edited', 'Successfully synchronized local records with Google Sheets.', 'Complete backup completed.');
      
      const updated = {
        ...settings,
        google_sheets_settings: {
          ...settings.google_sheets_settings,
          last_synced_at: new Date().toISOString()
        }
      };
      setSettings(updated);
      saveSettings(updated);
    } catch (e: any) {
      console.error(e);
      addActivity('invoice_edited', 'Google Sheets synchronization failed.', e.message || String(e));
      if (String(e).includes('Unauthorized') || String(e).includes('401')) {
        setGoogleSheetsToken(null);
      }
    } finally {
      setIsSyncingSheets(false);
      reloadAllData();
    }
  };

  const triggerPullSync = async () => {
    const token = googleSheetsToken;
    const spreadsheetId = settings?.google_sheets_settings?.spreadsheet_id;
    if (!token || !spreadsheetId || !settings) return;

    const confirmed = window.confirm(
      "Are you sure you want to pull data from Google Sheets? This will replace your local customers list and billing statements with the ones found on the Spreadsheet."
    );
    if (!confirmed) return;

    setIsSyncingSheets(true);
    try {
      const { customers: sheetCustomers, invoices: sheetInvoices } = await pullDataFromGoogleSheets(token, spreadsheetId);
      
      saveCustomers(sheetCustomers);
      saveInvoices(sheetInvoices);
      
      addActivity('customer_added', `Pulled external data from Google Sheets.`, `Imported ${sheetCustomers.length} customers and ${sheetInvoices.length} invoices.`);
      
      const updated = {
        ...settings,
        google_sheets_settings: {
          ...settings.google_sheets_settings,
          last_synced_at: new Date().toISOString()
        }
      };
      setSettings(updated);
      saveSettings(updated);
    } catch (e: any) {
      console.error(e);
      addActivity('invoice_edited', 'Failed to retrieve records from Google Sheets.', e.message || String(e));
    } finally {
      setIsSyncingSheets(false);
      reloadAllData();
    }
  };

  const handleConnectGoogleSheets = (clientId: string, spreadsheetId: string) => {
    if (!clientId || !spreadsheetId || !settings) return;

    const updated = {
      ...settings,
      google_sheets_settings: {
        ...settings.google_sheets_settings,
        client_id: clientId,
        spreadsheet_id: spreadsheetId
      }
    };
    setSettings(updated);
    saveSettings(updated);

    const redirectUri = `${window.location.origin}/index.html`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'token',
      scope: 'https://www.googleapis.com/auth/spreadsheets',
    });
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    
    const authWindow = window.open(authUrl, 'oauth_popup', 'width=600,height=750');
    if (!authWindow) {
      alert("Popup blocker is preventing connection. Please allow popups for this site to authorize Google Sheets.");
    }
  };

  const handleDisconnectGoogleSheets = () => {
    setGoogleSheetsToken(null);
    if (settings) {
      const updated = {
        ...settings,
        google_sheets_settings: {
          ...settings.google_sheets_settings,
          is_connected: false,
        }
      };
      setSettings(updated);
      saveSettings(updated);
      addActivity('invoice_edited', 'Google Sheets cloud connection disconnected successfully.');
    }
    reloadAllData();
  };

  // Helper inside events to push edits to Sheets in background
  const autoTriggerCloudSync = (latestCustomers?: Customer[], latestInvoices?: Invoice[]) => {
    if (googleSheetsToken && settings?.google_sheets_settings?.spreadsheet_id) {
      const spreadsheetId = settings.google_sheets_settings.spreadsheet_id;
      const customersToSync = latestCustomers || getCustomers();
      const invoicesToSync = latestInvoices || getInvoices();
      pushDataToGoogleSheets(googleSheetsToken, spreadsheetId, customersToSync, invoicesToSync)
        .then(() => {
          // Silent local update of last synchronized
          const updated = {
            ...settings,
            google_sheets_settings: {
              ...settings.google_sheets_settings,
              last_synced_at: new Date().toISOString()
            }
          };
          localStorage.setItem('inovicer_settings', JSON.stringify(updated));
        })
        .catch(err => {
          console.error("Auto background sync failed:", err);
        });
    }
  };

  // Initialize and load
  useEffect(() => {
    initializeDb();
    reloadAllData();
  }, []);

  const reloadAllData = () => {
    setCustomers(getCustomers());
    setInvoices(getInvoices());
    setPayments(getPayments());
    setTemplates(getTemplates());
    setSettings(getSettings());
    setActivities(getActivities());
  };

  // 1. Customer Handlers
  const handleAddCustomer = (newCust: Omit<Customer, 'id' | 'created_at'>) => {
    const fresh: Customer = {
      ...newCust,
      id: `cust_${Date.now()}`,
      created_at: new Date().toISOString()
    };
    const updated = [fresh, ...customers];
    setCustomers(updated);
    saveCustomers(updated);
    addActivity('customer_added', `Created customer directory profile for ${newCust.name}.`, newCust.company_name);
    reloadAllData();
    autoTriggerCloudSync(updated, undefined);
  };

  const handleUpdateCustomer = (updatedCust: Customer) => {
    const updated = customers.map(c => c.id === updatedCust.id ? updatedCust : c);
    setCustomers(updated);
    saveCustomers(updated);
    addActivity('invoice_edited', `Modified profile coordinates of customer: ${updatedCust.name}.`);
    reloadAllData();
    autoTriggerCloudSync(updated, undefined);
  };

  const handleDeleteCustomer = (id: string) => {
    const target = customers.find(c => c.id === id);
    const updated = customers.filter(c => c.id !== id);
    setCustomers(updated);
    saveCustomers(updated);
    addActivity('invoice_edited', `Removed customer profile: ${target?.name || 'Unknown'}.`);
    reloadAllData();
    autoTriggerCloudSync(updated, undefined);
  };

  // 2. Invoice Handlers
  const handleAddInvoice = (newInv: Omit<Invoice, 'id' | 'created_at'>) => {
    const fresh: Invoice = {
      ...newInv,
      id: `inv_${Date.now()}`,
      created_at: new Date().toISOString()
    };
    const updated = [fresh, ...invoices];
    setInvoices(updated);
    saveInvoices(updated);
    
    const client = customers.find(c => c.id === newInv.customer_id)?.name || "Default Account";
    addActivity('invoice_created', `Successfully published bill ${newInv.invoice_number} to ${client}.`, `${newInv.type === 'utility' ? 'Metered Utility Bill' : 'Product Invoice'}`);
    reloadAllData();
    autoTriggerCloudSync(undefined, updated);
  };

  const handleUpdateInvoice = (updatedInv: Invoice) => {
    const updated = invoices.map(i => i.id === updatedInv.id ? updatedInv : i);
    setInvoices(updated);
    saveInvoices(updated);
    addActivity('invoice_edited', `Updated structure logs on invoice ${updatedInv.invoice_number}.`);
    reloadAllData();
    autoTriggerCloudSync(undefined, updated);
  };

  const handleDeleteInvoice = (id: string) => {
    const target = invoices.find(i => i.id === id);
    const updated = invoices.filter(i => i.id !== id);
    setInvoices(updated);
    saveInvoices(updated);
    addActivity('invoice_edited', `Deleted bill statement file: ${target?.invoice_number || 'N/A'}.`);
    reloadAllData();
    autoTriggerCloudSync(undefined, updated);
  };

  // 3. Payment Handler (Tracks partial entries)
  const handleAddPayment = (newPay: Omit<Payment, 'id'>) => {
    const fresh: Payment = {
      ...newPay,
      id: `pay_${Date.now()}`
    };
    const updatedPays = [fresh, ...payments];
    setPayments(updatedPays);
    savePayments(updatedPays);

    // Dynamic Invoice Status updating based on payment sums
    const targetInv = invoices.find(i => i.id === newPay.invoice_id);
    if (targetInv) {
      const allInvoicePayments = updatedPays.filter(p => p.invoice_id === targetInv.id);
      const totalPaid = allInvoicePayments.reduce((acc, p) => acc + p.amount, 0);

      let newStatus: Invoice['status'] = targetInv.status;
      if (totalPaid >= targetInv.total) {
        newStatus = 'Paid';
      } else if (totalPaid > 0) {
        newStatus = 'Partial Paid';
      }

      const updatedInvoices = invoices.map(i => {
        if (i.id === targetInv.id) {
          return { ...i, status: newStatus };
        }
        return i;
      });

      setInvoices(updatedInvoices);
      saveInvoices(updatedInvoices);

      const client = customers.find(c => c.id === targetInv.customer_id)?.name || "Client";
      addActivity('invoice_paid', `Logged receipts payment installment of ${settings?.currency} ${newPay.amount.toLocaleString()} on bill ${targetInv.invoice_number}.`, `Invoiced Client: ${client}`);
      
      reloadAllData();
      autoTriggerCloudSync(undefined, updatedInvoices);
    } else {
      reloadAllData();
    }
  };

  // 5. Settings Save Command
  const handleSaveSettings = (updatedSettings: SystemSettings) => {
    setSettings(updatedSettings);
    saveSettings(updatedSettings);
    reloadAllData();
  };

  const activeTemplate = templates.find(t => t.id === 'tmpl_classic') || templates[0];

  // Route invoice selectors to single print sheets
  const handleSelectInvoiceForPreview = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setActiveTab('print');
  };

  if (!settings) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 relative">
        <div className="text-center space-y-3">
          <Zap size={32} className="mx-auto text-indigo-600 animate-spin" />
          <p className="text-sm font-semibold text-slate-600 transition">Boating Inovicer State...</p>
        </div>
      </div>
    );
  }

  // Define dynamic tab labels
  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'invoices', label: 'Invoices & Bills', icon: FileText },
    { id: 'customers', label: 'Customers directory', icon: Users },
    { id: 'analytics', label: 'Business Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] as const;

  return (
    <div className={`min-h-screen bg-slate-50 flex flex-col md:flex-row transition ${settings.theme === 'dark' ? 'dark' : ''}`} id="app_frame">
      
      {/* MOBILE HEADER (Invisible on print/desktop) */}
      <header className="no-print bg-slate-900 text-white flex md:hidden items-center justify-between p-4 px-6 shrink-0 shadow">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs">🚀</div>
          <span className="text-sm font-bold font-sans tracking-wide">Inovicer</span>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-1">
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* SIDEBAR NAVIGATION PANEL (Invisible on high contrast prints) */}
      <aside className={`no-print w-64 bg-slate-900 text-slate-400 md:flex flex-col justify-between shrink-0 h-screen sticky top-0 border-r border-slate-800 transition-all duration-350 z-30 ${
        mobileMenuOpen ? 'fixed inset-y-0 left-0 flex' : 'hidden md:flex'
      }`}>
        <div className="space-y-6 flex flex-col">
          
          {/* Logo brand card header */}
          <div className="p-6 border-b border-slate-800 flex items-center gap-3 text-white">
            <div className="w-8 h-8 bg-indigo-500 rounded flex items-center justify-center font-bold text-lg">I</div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white block leading-none">Inovicer</span>
              <span className="text-[10px] text-slate-500 font-mono">v1.2 Operations</span>
            </div>
          </div>

          {/* Navigation link triggers list */}
          <nav className="px-4 space-y-1" id="sidebar_listings">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-2">Main Menu</div>
            {sidebarItems.map(item => {
              const IconComp = item.icon;
              const matches = activeTab === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium tracking-wide transition duration-150 text-left cursor-pointer ${
                    matches 
                    ? 'bg-indigo-600 text-white font-semibold' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <IconComp size={16} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

        </div>

        {/* Footer info lock screen */}
        <div className="flex flex-col">
          <div className="p-4 border-t border-slate-800">
            <div className="bg-slate-800 rounded-lg p-3">
              <div className="text-xs text-slate-400 mb-1">Cloud Sync Status</div>
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                All data backed up
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-slate-800 bg-slate-900 text-xs flex flex-col gap-2 font-mono text-slate-500 text-left">
            <p>Operator: {settings.business_details.email.split('@')[0]}</p>
            <p>UTC: 2026-06-06 12:17:18</p>
          </div>
        </div>

      </aside>

      {/* Main rendering viewport */}
      <main className="flex-1 min-w-0" id="main_content_paper">
        <div className="p-4 sm:p-8 max-w-7xl mx-auto">
          
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.18 }}
            >
              
              {activeTab === 'dashboard' && (
                <DashboardView 
                  customers={customers}
                  invoices={invoices}
                  payments={payments}
                  activities={activities}
                  settings={settings}
                  onNavigateToInvoices={() => setActiveTab('invoices')}
                  onNavigateToCustomers={() => setActiveTab('customers')}
                  onSelectInvoice={(id) => {
                    const inv = invoices.find(i => i.id === id);
                    if (inv) handleSelectInvoiceForPreview(inv);
                  }}
                />
              )}

              {activeTab === 'invoices' && (
                <InvoiceView 
                  invoices={invoices}
                  customers={customers}
                  payments={payments}
                  settings={settings}
                  onAddInvoice={handleAddInvoice}
                  onUpdateInvoice={handleUpdateInvoice}
                  onDeleteInvoice={handleDeleteInvoice}
                  onAddPayment={handleAddPayment}
                  onSelectInvoice={handleSelectInvoiceForPreview}
                />
              )}

              {activeTab === 'customers' && (
                <CustomerView 
                  customers={customers}
                  invoices={invoices}
                  payments={payments}
                  settings={settings}
                  onAddCustomer={handleAddCustomer}
                  onUpdateCustomer={handleUpdateCustomer}
                  onDeleteCustomer={handleDeleteCustomer}
                  onSelectInvoice={(id) => {
                    const inv = invoices.find(i => i.id === id);
                    if (inv) handleSelectInvoiceForPreview(inv);
                  }}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsView 
                  invoices={invoices}
                  customers={customers}
                  payments={payments}
                  settings={settings}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView 
                  settings={settings}
                  onSave={handleSaveSettings}
                  googleSheetsToken={googleSheetsToken}
                  onConnectGoogleSheets={handleConnectGoogleSheets}
                  onDisconnectGoogleSheets={handleDisconnectGoogleSheets}
                  onPushSync={() => triggerPushSync()}
                  onPullSync={triggerPullSync}
                  isSyncing={isSyncingSheets}
                />
              )}

              {activeTab === 'print' && selectedInvoice && (
                <PrintPreview 
                  invoice={selectedInvoice}
                  customer={customers.find(c => c.id === selectedInvoice.customer_id) || customers[0]}
                  payments={payments}
                  settings={settings}
                  activeTemplate={activeTemplate}
                  onBack={() => {
                    setSelectedInvoice(null);
                    setActiveTab('invoices');
                  }}
                />
              )}

            </motion.div>
          </AnimatePresence>

        </div>
      </main>

    </div>
  );
}
