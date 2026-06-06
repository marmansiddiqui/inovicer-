import React, { useState, useMemo, useEffect } from 'react';
import { Customer, Invoice, Payment, SystemSettings, InvoiceItem } from '../types';
import { 
  FileText, 
  Plus, 
  Search, 
  TrendingUp, 
  Tag, 
  Calendar, 
  Clock, 
  DollarSign, 
  CheckCircle, 
  PlusCircle, 
  Trash2, 
  Eye, 
  CheckSquare, 
  Percent, 
  User, 
  Zap, 
  Droplet, 
  Flame, 
  Calculator, 
  CreditCard,
  X,
  ChevronRight,
  ClipboardList
} from 'lucide-react';
import { addActivity, calculateInvoiceTotal } from '../db';

interface InvoiceViewProps {
  invoices: Invoice[];
  customers: Customer[];
  payments: Payment[];
  settings: SystemSettings;
  onAddInvoice: (invoice: Omit<Invoice, 'id' | 'created_at'>) => void;
  onUpdateInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (id: string) => void;
  onAddPayment: (payment: Omit<Payment, 'id'>) => void;
  onSelectInvoice: (invoice: Invoice) => void;
}

export default function InvoiceView({
  invoices,
  customers,
  payments,
  settings,
  onAddInvoice,
  onUpdateInvoice,
  onDeleteInvoice,
  onAddPayment,
  onSelectInvoice
}: InvoiceViewProps) {
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterType, setFilterType] = useState<string>('All');
  const [search, setSearch] = useState('');
  
  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);

  // New Invoice Form State
  const [invType, setInvType] = useState<'normal' | 'utility'>('normal');
  const [invCustomer, setInvCustomer] = useState('');
  const [invIssueDate, setInvIssueDate] = useState('2026-06-06');
  const [invDueDate, setInvDueDate] = useState('2026-06-20');
  const [invTaxPercentage, setInvTaxPercentage] = useState(settings.tax_percentage);
  const [invDiscount, setInvDiscount] = useState(0);
  const [invNotes, setInvNotes] = useState('');

  // Normal items state
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: "new_1", item_name: "", quantity: 1, price: 0 }
  ]);

  // Utility readings state
  const [utilityType, setUtilityType] = useState<'Electricity' | 'Water' | 'Gas'>('Electricity');
  const [prevReading, setPrevReading] = useState(0);
  const [currReading, setCurrReading] = useState(0);
  const [unitRate, setUnitRate] = useState(settings.utility_settings.electricity_unit_cost);
  const [meterRent, setMeterRent] = useState(0);
  const [serviceCharges, setServiceCharges] = useState(0);
  const [lateFee, setLateFee] = useState(0);

  // Payment Form state
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank Transfer' | 'Easypaisa' | 'JazzCash' | 'Credit Card'>('Cash');
  const [paymentDate, setPaymentDate] = useState('2026-06-06');

  // Sync rates when utility type changes (Module 3 requirements)
  useEffect(() => {
    if (utilityType === 'Electricity') {
      setUnitRate(settings.utility_settings.electricity_unit_cost);
    } else if (utilityType === 'Water') {
      setUnitRate(settings.utility_settings.water_unit_cost);
    } else if (utilityType === 'Gas') {
      setUnitRate(settings.utility_settings.gas_unit_cost);
    }
    setMeterRent(0);
    setServiceCharges(0);
    setLateFee(0);
  }, [utilityType, settings]);

  // Autofill prev readings when custom is chosen
  useEffect(() => {
    if (invCustomer && invType === 'utility') {
      const cust = customers.find(c => c.id === invCustomer);
      if (cust) {
        setPrevReading(cust.current_reading || cust.previous_reading || 0);
        setCurrReading((cust.current_reading || cust.previous_reading || 0) + 50); // mock progressive initial
      }
    }
  }, [invCustomer, invType, customers]);

  // Calculate items sum
  const itemsSubtotal = useMemo(() => {
    return items.reduce((sum, it) => sum + (it.quantity * it.price), 0);
  }, [items]);

  // Calculate units consumed
  const computedUnitsConsumed = useMemo(() => {
    return Math.max(0, currReading - prevReading);
  }, [currReading, prevReading]);

  // Calculate overall mock invoice totals in modal builder
  const computedTotals = useMemo(() => {
    const mockInv = {
      type: invType,
      status: 'Due' as const,
      tax: invTaxPercentage,
      discount: invDiscount,
    };
    const mockDetailedInfo = invType === 'utility' ? {
      utility_type: utilityType,
      previous_reading: prevReading,
      current_reading: currReading,
      units_consumed: computedUnitsConsumed,
      unit_rate: unitRate,
      meter_rent: meterRent,
      service_charges: serviceCharges,
      late_fee: lateFee
    } : undefined;

    return calculateInvoiceTotal(mockInv as any, items, mockDetailedInfo);
  }, [invType, invTaxPercentage, invDiscount, items, utilityType, prevReading, currReading, computedUnitsConsumed, unitRate, meterRent, serviceCharges, lateFee]);

  // Filter criteria logic
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const matchStatus = filterStatus === 'All' || inv.status === filterStatus;
      const matchType = filterType === 'All' || inv.type === filterType;
      
      const customerName = customers.find(c => c.id === inv.customer_id)?.name || "";
      const matchSearch = inv.invoice_number.toLowerCase().includes(search.toLowerCase()) || 
                          customerName.toLowerCase().includes(search.toLowerCase());

      return matchStatus && matchType && matchSearch;
    });
  }, [invoices, filterStatus, filterType, search, customers]);

  // Add Item to normal dynamic item rows
  const handleAddItemRow = () => {
    setItems([...items, { id: `new_${Date.now()}`, item_name: "", quantity: 1, price: 0 }]);
  };

  const handleRemoveItemRow = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(it => it.id !== id));
    }
  };

  const handleItemFieldChange = (id: string, key: keyof InvoiceItem, value: any) => {
    setItems(items.map(it => {
      if (it.id === id) {
        return { ...it, [key]: value };
      }
      return it;
    }));
  };

  // Create Submit Action
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invCustomer) {
      alert("Please designate a customer file to assign invoice.");
      return;
    }

    // Verify Reading constraints for Utility bills
    if (invType === 'utility') {
      if (currReading < prevReading) {
        alert("CRITICAL WARNING: Current meter reading is LESS than the previous reading. Please verify correctness before saving.");
        return;
      }
    }

    // Prepare Invoice attributes
    const num = `INV-2026-${String(invoices.length + 1).padStart(3, '0')}`;
    const invoiceData: Omit<Invoice, 'id' | 'created_at'> = {
      invoice_number: num,
      customer_id: invCustomer,
      type: invType,
      status: 'Due',
      issue_date: invIssueDate,
      due_date: invDueDate,
      subtotal: computedTotals.subtotal,
      tax: invTaxPercentage,
      discount: invDiscount,
      total: computedTotals.total,
      notes: invNotes,
      items: invType === 'normal' ? items.filter(it => it.item_name !== "") : undefined,
      utility_details: invType === 'utility' ? {
        utility_type: utilityType,
        previous_reading: prevReading,
        current_reading: currReading,
        units_consumed: computedUnitsConsumed,
        unit_rate: unitRate,
        meter_rent: meterRent,
        service_charges: serviceCharges,
        late_fee: lateFee
      } : undefined
    };

    onAddInvoice(invoiceData);

    // Clear state
    setInvCustomer('');
    setInvDiscount(0);
    setInvNotes('');
    setItems([{ id: "new_1", item_name: "", quantity: 1, price: 0 }]);
    setIsCreateOpen(false);
  };

  // Open Log Payment dialog
  const openPaymentDialog = (invoice: Invoice) => {
    setSelectedInvoiceForPayment(invoice);
    
    // Auto fill remaining balance
    const invPayments = payments.filter(p => p.invoice_id === invoice.id);
    const paidSum = invPayments.reduce((acc, p) => acc + p.amount, 0);
    const remaining = Math.max(0, invoice.total - paidSum);

    setPaymentAmount(remaining);
    setIsPaymentOpen(true);
  };

  // Log payment submit callback
  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceForPayment) return;
    if (paymentAmount <= 0) {
      alert("Payment amount must be greater than 0.");
      return;
    }

    onAddPayment({
      invoice_id: selectedInvoiceForPayment.id,
      amount: paymentAmount,
      payment_method: paymentMethod,
      payment_date: paymentDate
    });

    setIsPaymentOpen(false);
    setSelectedInvoiceForPayment(null);
  };

  const getCustomerName = (id: string) => {
    return customers.find(c => c.id === id)?.name || "Inactive customer";
  };

  const getPaidPercentage = (inv: Invoice) => {
    const invPayments = payments.filter(p => p.invoice_id === inv.id);
    const paidSum = invPayments.reduce((acc, p) => acc + p.amount, 0);
    return Math.min(100, Math.floor((paidSum / inv.total) * 100));
  };

  return (
    <div className="space-y-6" id="invoices_root">
      
      {/* Upper header action blocks */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 border-b border-slate-100 gap-4" id="invoices_header">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800">Invoices & Bills</h1>
          <p className="text-sm text-slate-500 mt-1">Designate shop invoices, track utility current readings, calculate late fees, and monitor fractional partial payment limits.</p>
        </div>
        <button 
          onClick={() => setIsCreateOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm hover:shadow-md inline-flex items-center gap-2 self-start sm:self-auto"
          id="btn_create_invoice"
        >
          <Plus size={18} />
          <span>Issue New Statement</span>
        </button>
      </div>

      {/* Filter and search cockpit */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row items-center gap-4" id="invoices_cockpit">
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3 top-3.5 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search by invoice # number or customer..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-200/80 focus:border-indigo-500 focus:bg-white rounded-xl text-xs outline-none transition"
            id="invoice_search_input"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto text-xs font-medium">
          <span className="text-slate-500 text-[10px] uppercase font-bold tracking-widest hidden lg:inline">Status:</span>
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-slate-700 outline-none w-full md:w-auto focus:bg-white focus:border-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Paid">Paid</option>
            <option value="Partial Paid">Partial Paid</option>
            <option value="Due">Due</option>
            <option value="Overdue">Overdue</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto text-xs font-medium">
          <span className="text-slate-500 text-[10px] uppercase font-bold tracking-widest hidden lg:inline">Billing Variant:</span>
          <select 
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-slate-700 outline-none w-full md:w-auto focus:bg-white focus:border-indigo-500"
          >
            <option value="All">All Formats</option>
            <option value="normal">Products & Services</option>
            <option value="utility">Meters & Utility</option>
          </select>
        </div>
      </div>

      {/* Ledger Table panel */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="invoices_table_container">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                <th className="p-4">Invoice ID</th>
                <th className="p-4">Customer Name</th>
                <th className="p-4">Billing Layout</th>
                <th className="p-4">Issued On</th>
                <th className="p-4">Due On</th>
                <th className="p-4 text-right">Totals booked</th>
                <th className="p-4">Status & Cleared Ratio</th>
                <th className="p-4 text-center">Operational Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-slate-400">
                    <ClipboardList size={32} className="mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-medium">No statements matched your filters.</p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(inv => {
                  const paidRatio = getPaidPercentage(inv);
                  
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/50 transition">
                      
                      {/* Invoice ID/Number */}
                      <td className="p-4 font-mono font-bold text-slate-900 flex items-center gap-2">
                        <FileText size={14} className="text-slate-400" />
                        <span>{inv.invoice_number}</span>
                      </td>

                      {/* Customer Name */}
                      <td className="p-4">
                        <span className="font-semibold text-slate-800 block text-sm">{getCustomerName(inv.customer_id)}</span>
                        <span className="text-[10px] text-slate-400">ID: {inv.customer_id}</span>
                      </td>

                      {/* Billing Layout/Type Tag */}
                      <td className="p-4">
                        {inv.type === 'utility' ? (
                          <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold font-mono flex items-center gap-1 w-max">
                            {inv.utility_details?.utility_type === 'Electricity' && <Zap size={10} className="text-yellow-600 animate-pulse" />}
                            {inv.utility_details?.utility_type === 'Water' && <Droplet size={10} className="text-blue-500" />}
                            {inv.utility_details?.utility_type === 'Gas' && <Flame size={10} className="text-orange-500" />}
                            {inv.utility_details?.utility_type} Bill
                          </span>
                        ) : (
                          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold font-mono w-max block">Shop / Services</span>
                        )}
                      </td>

                      {/* Issued Date */}
                      <td className="p-4 text-slate-500 font-medium">{inv.issue_date}</td>

                      {/* Due Date */}
                      <td className="p-4">
                        <span className="text-slate-700 font-medium">{inv.due_date}</span>
                        {inv.status !== 'Paid' && inv.status !== 'Cancelled' && new Date(inv.due_date) < new Date("2026-06-06") && (
                          <span className="text-[9px] text-red-600 font-bold block">Overdue</span>
                        )}
                      </td>

                      {/* Totals booked */}
                      <td className="p-4 text-right">
                        <span className="font-bold text-slate-900 text-sm">
                          {settings.currency} {inv.total.toLocaleString(undefined, { minimumFractionDigits: 1 })}
                        </span>
                      </td>

                      {/* Status and cleared ratio indicator */}
                      <td className="p-4 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' :
                            inv.status === 'Due' ? 'bg-amber-100 text-amber-800' :
                            inv.status === 'Overdue' ? 'bg-rose-100 text-rose-800 animate-bounce' :
                            inv.status === 'Partial Paid' ? 'bg-indigo-100 text-indigo-800' :
                            inv.status === 'Draft' ? 'bg-slate-200 text-slate-700' :
                            'bg-red-100 text-red-700'
                          }`}>{inv.status}</span>
                          <span className="text-[10px] text-slate-400 font-mono font-semibold">{paidRatio}% Paid</span>
                        </div>
                        
                        <div className="w-24 bg-slate-100 h-1 rounded-full overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-full rounded-full transition-all"
                            style={{ width: `${paidRatio}%` }}
                          />
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button 
                            onClick={() => onSelectInvoice(inv)}
                            className="p-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-lg text-indigo-600 transition inline-flex items-center gap-1 font-semibold text-[10px]"
                            title="View stylized designer invoice"
                          >
                            <Eye size={12} />
                            <span>Preview</span>
                          </button>
                          
                          {inv.status !== 'Paid' && inv.status !== 'Cancelled' && (
                            <button 
                              onClick={() => openPaymentDialog(inv)}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 rounded-lg transition inline-flex items-center gap-1 font-semibold text-[10px]"
                              title="Record full or partial payments installment"
                            >
                              <CreditCard size={11} />
                              <span>Log Pay</span>
                            </button>
                          )}

                          <button 
                            onClick={() => {
                              if (window.confirm("Verify: Are you completely certain you want to omit this bill configuration?")) {
                                onDeleteInvoice(inv.id);
                              }
                            }}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-lg transition"
                            title="Remove statement"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>

                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL WIZARD: CREATE INVOICE */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between p-5 border-b border-Slate-100">
              <h2 className="text-xl font-bold text-slate-900">Issue New Statement File</h2>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-6 text-xs">
              
              {/* Type toggle: Shop/Service normal Invoice vs Utilities Meter system */}
              <div className="grid grid-cols-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200/50">
                <button 
                  type="button"
                  onClick={() => setInvType('normal')}
                  className={`py-2 text-center rounded-lg font-bold text-xs transition duration-150 ${
                    invType === 'normal' 
                    ? 'bg-white text-slate-800 shadow'
                    : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Products & General Services
                </button>
                <button 
                  type="button"
                  onClick={() => setInvType('utility')}
                  className={`py-2 text-center rounded-lg font-bold text-xs transition duration-150 ${
                    invType === 'utility' 
                    ? 'bg-white text-slate-800 shadow'
                    : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Metered Utilities Billing
                </button>
              </div>

              {/* Patient Core Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Customer Profile *</label>
                  <select 
                    required
                    value={invCustomer}
                    onChange={(e) => setInvCustomer(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  >
                    <option value="">-- Choose Account --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} {c.company_name ? `(${c.company_name})` : ''}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Posting Date</label>
                  <input 
                    type="date" 
                    required 
                    value={invIssueDate}
                    onChange={(e) => setInvIssueDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Due Date</label>
                  <input 
                    type="date" 
                    required 
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              {/* VARIANT SECTION: NORMAL ITEM LISTS */}
              {invType === 'normal' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700 block">Itemized Products & Charge List</span>
                    <button 
                      type="button" 
                      onClick={handleAddItemRow}
                      className="text-xs text-indigo-600 hover:text-indigo-850 font-bold flex items-center gap-1"
                    >
                      <PlusCircle size={14} />
                      <span>Add line</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {items.map((it, idx) => (
                      <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-6">
                          <input 
                            type="text" 
                            required 
                            placeholder="Item, description or license code name..."
                            value={it.item_name}
                            onChange={(e) => handleItemFieldChange(it.id, 'item_name', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500"
                          />
                        </div>
                        <div className="col-span-2">
                          <input 
                            type="number" 
                            required 
                            min="1"
                            value={it.quantity}
                            onChange={(e) => handleItemFieldChange(it.id, 'quantity', Number(e.target.value))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 outline-none focus:bg-white focus:border-indigo-500 text-center font-mono"
                          />
                        </div>
                        <div className="col-span-3">
                          <input 
                            type="number" 
                            required 
                            min="0"
                            placeholder="Price"
                            value={it.price}
                            onChange={(e) => handleItemFieldChange(it.id, 'price', Number(e.target.value))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 outline-none focus:bg-white focus:border-indigo-500 text-right font-mono"
                          />
                        </div>
                        <div className="col-span-1 text-center">
                          <button 
                            type="button" 
                            onClick={() => handleRemoveItemRow(it.id)}
                            className="text-slate-400 hover:text-red-500 p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* VARIANT SECTION: UTILITIES METER CALCULATIONS */}
              {invType === 'utility' && (
                <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 space-y-4">
                  
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
                      <Calculator size={14} className="text-emerald-600" />
                      Meter Reading Calculator
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1 font-mono">Previous Reading</label>
                      <input 
                        type="number" 
                        required 
                        min="0"
                        value={prevReading}
                        onChange={(e) => setPrevReading(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 outline-none font-mono focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1 font-mono">Current Reading</label>
                      <input 
                        type="number" 
                        required 
                        min="0"
                        value={currReading}
                        onChange={(e) => setCurrReading(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 outline-none font-mono focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Reading Difference</label>
                      <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2 py-2.5 outline-none font-mono font-bold text-center text-slate-700">
                        {computedUnitsConsumed} units
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Unit rate ({settings.currency})</label>
                      <input 
                        type="number" 
                        required 
                        min="0.1"
                        step="0.1"
                        value={unitRate}
                        onChange={(e) => setUnitRate(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 outline-none font-mono focus:border-indigo-500 text-right"
                      />
                    </div>

                  </div>

                  {/* Meter warnings and secondary details */}
                  {currReading < prevReading && (
                    <div className="p-3 bg-red-100/70 text-red-800 text-[11px] rounded-xl font-medium border border-red-200">
                      ⚠ WARNING: Current input reading is less than previous reading. Formula expects a positive consumer flow rate.
                    </div>
                  )}

                  {/* Inputs for rent, service, late fee and subtotal removed as requested */}

                </div>
              )}

              {/* Taxation & Global adjustments */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Taxation rate (%)</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      min="0"
                      max="100"
                      value={invTaxPercentage}
                      onChange={(e) => setInvTaxPercentage(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-8 py-2 outline-none font-mono text-right focus:bg-white focus:border-indigo-500"
                    />
                    <Percent size={14} className="absolute right-3 top-3 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Discount Deduction ({settings.currency})</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      min="0"
                      value={invDiscount}
                      onChange={(e) => setInvDiscount(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 outline-none font-mono text-right focus:bg-white focus:border-indigo-500"
                    />
                    <Tag size={14} className="absolute left-3 top-3.5 text-slate-400" />
                  </div>
                </div>

                {/* Final calculated output highlight card */}
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-white text-right flex flex-col justify-center">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Total Billed Amt</span>
                  <span className="text-xl font-bold font-mono text-emerald-300 mt-1">
                    {settings.currency} {computedTotals.total.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                  </span>
                </div>

              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Public Invoice Cover Note</label>
                <textarea 
                  rows={2}
                  placeholder="Appears on invoice visual layout. e.g. Due within 15 days of bill compiling date."
                  value={invNotes}
                  onChange={(e) => setInvNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={invType === 'utility' && currReading < prevReading}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-xs shadow-sm hover:shadow-md transition"
                >
                  Publish Bill Statements
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: LOG PAYMENT */}
      {isPaymentOpen && selectedInvoiceForPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full">
            
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">Add Payment installment</h2>
              <button onClick={() => setIsPaymentOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4 text-xs font-medium">
              
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed text-slate-700">
                <p>Registering payment against statement: <span className="font-mono text-slate-900 font-bold">{selectedInvoiceForPayment.invoice_number}</span></p>
                <p className="mt-1">Customer: <span className="font-bold text-slate-900">{getCustomerName(selectedInvoiceForPayment.customer_id)}</span></p>
                <p className="mt-2 text-indigo-700 font-bold">Total Bill: {settings.currency} {selectedInvoiceForPayment.total.toLocaleString()}</p>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Receipt installment Amount ({settings.currency})</label>
                <div className="relative">
                  <input 
                    type="number" 
                    required 
                    min="1"
                    max={selectedInvoiceForPayment.total}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full bg-slate-50 font-bold text-slate-800 border border-slate-200 rounded-xl py-2.5 text-right font-mono pr-3 pl-8 outline-none focus:bg-white focus:border-indigo-500"
                  />
                  <DollarSign size={15} className="absolute left-3 top-3.5 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Receipt Type / Payment Method</label>
                <select 
                  value={paymentMethod}
                  onChange={(e: any) => setPaymentMethod(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500"
                >
                  <option value="Cash">Cash Handover</option>
                  <option value="Bank Transfer">Bank Transfer (Swift/IBFT)</option>
                  <option value="Easypaisa">Easypaisa Mobile Wallet</option>
                  <option value="JazzCash">JazzCash App Wallet</option>
                  <option value="Credit Card">Credit Card Swipe</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Payment Posting Date</label>
                <input 
                  type="date" 
                  required 
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setIsPaymentOpen(false)}
                  className="px-3.5 py-1.5 hover:bg-slate-100 text-slate-600 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow"
                >
                  Publish Receipt
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
