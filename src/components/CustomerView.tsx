import React, { useState, useMemo } from 'react';
import { Customer, Invoice, Payment, SystemSettings } from '../types';
import { 
  Plus, 
  Search, 
  Phone, 
  Mail, 
  MapPin, 
  Info, 
  Gauge, 
  CreditCard, 
  CheckCircle, 
  Clock, 
  Notebook, 
  Eye, 
  Trash2, 
  PlusCircle, 
  DollarSign, 
  X, 
  Wrench,
  ChevronRight
} from 'lucide-react';
import { addActivity } from '../db';

interface CustomerViewProps {
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  settings: SystemSettings;
  onAddCustomer: (customer: Omit<Customer, 'id' | 'created_at'>) => void;
  onUpdateCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onSelectInvoice: (id: string) => void;
}

export default function CustomerView({
  customers,
  invoices,
  payments,
  settings,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onSelectInvoice
}: CustomerViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(customers[0]?.id || null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // New Customer Form State
  const [newCustName, setNewCustName] = useState('');
  const [newCustCompany, setNewCustCompany] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustWhatsapp, setNewCustWhatsapp] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustNotes, setNewCustNotes] = useState('');
  const [newCustMeter, setNewCustMeter] = useState('');
  const [newCustPrevReading, setNewCustPrevReading] = useState(0);

  // Edit Customer Form State
  const [editCustId, setEditCustId] = useState('');
  const [editCustName, setEditCustName] = useState('');
  const [editCustCompany, setEditCustCompany] = useState('');
  const [editCustPhone, setEditCustPhone] = useState('');
  const [editCustWhatsapp, setEditCustWhatsapp] = useState('');
  const [editCustEmail, setEditCustEmail] = useState('');
  const [editCustAddress, setEditCustAddress] = useState('');
  const [editCustNotes, setEditCustNotes] = useState('');
  const [editCustMeter, setEditCustMeter] = useState('');
  const [editCustPrevReading, setEditCustPrevReading] = useState(0);
  const [editCustCurrReading, setEditCustCurrReading] = useState(0);

  // Filter & Search customers
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const targetStr = `${c.name} ${c.company_name || ''} ${c.email} ${c.phone}`.toLowerCase();
      return targetStr.includes(search.toLowerCase());
    });
  }, [customers, search]);

  // Handle Select Customer safely
  const selectedCustomer = useMemo(() => {
    return customers.find(c => c.id === selectedCustomerId) || customers[0] || null;
  }, [customers, selectedCustomerId]);

  // Financial Stats for selected customer
  const customerStats = useMemo(() => {
    if (!selectedCustomer) return { totalInvoiced: 0, totalPaid: 0, totalDue: 0, list: [] as Invoice[] };

    const custInvoices = invoices.filter(inv => inv.customer_id === selectedCustomer.id && inv.status !== 'Cancelled');
    const totalInvoiced = custInvoices.reduce((sum, inv) => sum + inv.total, 0);

    let totalPaid = 0;
    custInvoices.forEach(inv => {
      const invPayments = payments.filter(p => p.invoice_id === inv.id);
      totalPaid += invPayments.reduce((sum, p) => sum + p.amount, 0);
    });

    const totalDue = Math.max(0, totalInvoiced - totalPaid);

    return {
      totalInvoiced,
      totalPaid,
      totalDue,
      list: custInvoices
    };
  }, [selectedCustomer, invoices, payments]);

  // Open Edit Dialog
  const openEditDialog = (cust: Customer) => {
    setEditCustId(cust.id);
    setEditCustName(cust.name);
    setEditCustCompany(cust.company_name || '');
    setEditCustPhone(cust.phone);
    setEditCustWhatsapp(cust.whatsapp || '');
    setEditCustEmail(cust.email);
    setEditCustAddress(cust.address);
    setEditCustNotes(cust.notes || '');
    setEditCustMeter(cust.meter_number || '');
    setEditCustPrevReading(cust.previous_reading || 0);
    setEditCustCurrReading(cust.current_reading || 0);
    setIsEditModalOpen(true);
  };

  // Submit Add Customer
  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustPhone || !newCustEmail) {
      alert("Please fill in Name, Phone and Email!");
      return;
    }
    onAddCustomer({
      name: newCustName,
      company_name: newCustCompany,
      phone: newCustPhone,
      whatsapp: newCustWhatsapp,
      email: newCustEmail,
      address: newCustAddress,
      notes: newCustNotes,
      meter_number: newCustMeter,
      previous_reading: newCustPrevReading,
      current_reading: newCustPrevReading // align defaults
    });

    // Clear and close
    setNewCustName('');
    setNewCustCompany('');
    setNewCustPhone('');
    setNewCustWhatsapp('');
    setNewCustEmail('');
    setNewCustAddress('');
    setNewCustNotes('');
    setNewCustMeter('');
    setNewCustPrevReading(0);
    setIsAddModalOpen(false);
  };

  // Submit Edit Customer
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCustName || !editCustPhone || !editCustEmail) {
      alert("Name, Phone, and Email are strictly required.");
      return;
    }
    const target = customers.find(c => c.id === editCustId);
    if (!target) return;

    onUpdateCustomer({
      ...target,
      name: editCustName,
      company_name: editCustCompany,
      phone: editCustPhone,
      whatsapp: editCustWhatsapp,
      email: editCustEmail,
      address: editCustAddress,
      notes: editCustNotes,
      meter_number: editCustMeter,
      previous_reading: editCustPrevReading,
      current_reading: editCustCurrReading
    });

    setIsEditModalOpen(false);
  };

  // Delete action safely
  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you absolutely sure you want to delete customer "${name}"? This removes historical profile mappings.`)) {
      onDeleteCustomer(id);
      setSelectedCustomerId(customers.find(c => c.id !== id)?.id || null);
    }
  };

  const formatCurrency = (val: number) => {
    return `${settings.currency} ${val.toLocaleString(undefined, { minimumFractionDigits: 1 })}`;
  };

  return (
    <div className="space-y-6" id="customers_root">
      
      {/* Header and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 border-b border-slate-100 gap-4" id="customers_header">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500 mt-1">Manage core profiles, search logs, specify utility meter readings, and audit payment balances.</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="bg-indigo-600 inline-flex items-center gap-2 hover:bg-indigo-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm hover:shadow-md transition self-start sm:self-auto"
          id="btn_add_customer"
        >
          <Plus size={18} />
          <span>Add New Customer</span>
        </button>
      </div>

      {/* Main Grid: Left List, Right Detailed Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="customers_view_grid">
        
        {/* Left Column: Customer Listings */}
        <div className="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 text-slate-400" size={17} />
            <input 
              type="text" 
              placeholder="Search via name, company, or email..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-lg text-sm transition outline-none"
              id="customer_search"
            />
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1" id="customers_list">
            {filteredCustomers.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <p className="text-xs">No matching customers found.</p>
              </div>
            ) : (
              filteredCustomers.map(c => (
                <div 
                  key={c.id}
                  onClick={() => setSelectedCustomerId(c.id)}
                  className={`p-3.5 rounded-lg border transition text-left cursor-pointer flex items-center justify-between ${
                    selectedCustomer?.id === c.id 
                    ? 'bg-indigo-50/70 border-indigo-200 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">{c.name}</h3>
                    {c.company_name && <p className="text-xs text-slate-500 mt-1">{c.company_name}</p>}
                    <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                      <span className="font-mono bg-slate-100 text-slate-600 px-1.5 py-0.25 rounded">ID: {c.id}</span>
                      {c.meter_number && <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.25 rounded font-mono inline-flex items-center gap-1">📋 Metered</span>}
                    </div>
                  </div>
                  <ChevronRight size={16} className={selectedCustomer?.id === c.id ? 'text-indigo-500' : 'text-slate-300'} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Complete Customer File Sheet */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[500px]" id="customer_file_panel">
          {selectedCustomer ? (
            <div className="space-y-6">
              
              {/* Profile Card Header */}
              <div className="flex flex-col sm:flex-row items-start justify-between border-b border-slate-100 pb-4 gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{selectedCustomer.name}</h2>
                  {selectedCustomer.company_name ? (
                    <p className="text-sm text-slate-500 font-medium mt-0.5">{selectedCustomer.company_name}</p>
                  ) : (
                    <span className="text-xs text-slate-400 italic">Individual Account</span>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">Member since {new Date(selectedCustomer.created_at).toLocaleDateString()}</p>
                </div>
                
                {/* Actions Row */}
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => openEditDialog(selectedCustomer)}
                    className="p-2 border border-slate-200 hover:border-indigo-500 hover:text-indigo-600 rounded-xl text-slate-500 transition tooltip" 
                    title="Edit Customer"
                  >
                    <Wrench size={16} />
                  </button>
                  <button 
                    onClick={() => handleDelete(selectedCustomer.id, selectedCustomer.name)}
                    className="p-2 border border-slate-200 hover:border-red-500 hover:text-red-600 rounded-xl text-slate-500 transition tooltip" 
                    title="Delete Account"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Core Specs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Information Segment */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Info size={12} />
                    <span>Basic Details</span>
                  </h3>
                  
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone size={14} className="text-slate-400" />
                      <span>{selectedCustomer.phone}</span>
                    </div>
                    {selectedCustomer.whatsapp && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <span className="bg-emerald-100 text-emerald-800 font-extrabold text-[8px] px-1 rounded">WA</span>
                        <span className="text-emerald-700">{selectedCustomer.whatsapp}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-slate-600">
                      <Mail size={14} className="text-slate-400" />
                      <span className="break-all">{selectedCustomer.email}</span>
                    </div>
                    <div className="flex items-start gap-2 text-slate-600">
                      <MapPin size={14} className="text-slate-400 mt-0.5" />
                      <span>{selectedCustomer.address}</span>
                    </div>
                  </div>
                </div>

                {/* Meter Details Segment */}
                <div className="space-y-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
                    <Gauge size={14} className="text-slate-500" />
                    <span>Meter Configuration</span>
                  </h3>

                  {selectedCustomer.meter_number ? (
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Meter Serial:</span>
                        <span className="font-mono font-bold text-slate-800">{selectedCustomer.meter_number}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Previous Reading:</span>
                        <span className="font-mono font-medium text-slate-700">{selectedCustomer.previous_reading || 0} units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Current Reading:</span>
                        <span className="font-mono font-medium text-slate-700">{selectedCustomer.current_reading || 0} units</span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-2">
                      <p className="text-xs text-slate-400 italic">No associated utilities configuration. Click edit to configure units.</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Balances Board */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="block text-[10px] text-slate-300 font-semibold uppercase tracking-wider">Gross Billed</span>
                  <p className="text-base font-bold mt-1">{formatCurrency(customerStats.totalInvoiced)}</p>
                </div>
                <div className="border-x border-slate-800">
                  <span className="block text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Total Settled</span>
                  <p className="text-base font-bold text-emerald-300 mt-1">{formatCurrency(customerStats.totalPaid)}</p>
                </div>
                <div>
                  <span className="block text-[10px] text-amber-400 font-semibold uppercase tracking-wider">Current Due</span>
                  <p className="text-base font-bold text-amber-300 mt-1">{formatCurrency(customerStats.totalDue)}</p>
                </div>
              </div>

              {/* Notes block */}
              {selectedCustomer.notes && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Notebook size={12} />
                    <span>Internal Client Notes</span>
                  </h3>
                  <div className="bg-amber-50/50 p-3 rounded-xl border border-amber-100 text-xs text-slate-700">
                    {selectedCustomer.notes}
                  </div>
                </div>
              )}

              {/* Customer Specific Invoice Ledgers */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <CreditCard size={12} />
                  <span>Invoice & Bill Statements Ledger</span>
                </h3>

                <div className="border border-slate-100 rounded-xl overflow-hidden max-h-[220px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold">
                        <th className="p-2.5">Invoice</th>
                        <th className="p-2.5">Type</th>
                        <th className="p-2.5">Due Date</th>
                        <th className="p-2.5 text-right">Amt</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customerStats.list.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-6 text-slate-400 italic">No invoices billed to this account yet.</td>
                        </tr>
                      ) : (
                        customerStats.list.map(inv => (
                          <tr key={inv.id} className="hover:bg-slate-50/60">
                            <td className="p-2.5 font-mono font-semibold text-slate-800">{inv.invoice_number}</td>
                            <td className="p-2.5 capitalize font-medium">{inv.type}</td>
                            <td className="p-2.5 text-slate-500">{inv.due_date}</td>
                            <td className="p-2.5 text-right font-semibold">{formatCurrency(inv.total)}</td>
                            <td className="p-2.5">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold inline-block ${
                                inv.status === 'Paid' ? 'bg-emerald-50 text-emerald-700' :
                                inv.status === 'Overdue' ? 'bg-red-50 text-red-700 font-extrabold' :
                                inv.status === 'Due' ? 'bg-amber-50 text-amber-700' :
                                'bg-slate-100 text-slate-700'
                              }`}>{inv.status}</span>
                            </td>
                            <td className="p-2.5 text-center">
                              <button 
                                onClick={() => onSelectInvoice(inv.id)}
                                className="text-indigo-600 hover:text-indigo-800 font-medium inline-flex items-center gap-0.5"
                              >
                                <Eye size={12} />
                                <span>Track</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          ) : (
            <div className="py-24 text-center text-slate-400">
              <p className="text-sm">Please register or configure a customer profile to display.</p>
            </div>
          )}
        </div>

      </div>

      {/* MODAL 1: ADD CUSTOMER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Add New Customer</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddNew} className="p-5 space-y-4 text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Customer Name *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. Imran Khan"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Company Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Khan Logistics SRL"
                    value={newCustCompany}
                    onChange={(e) => setNewCustCompany(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Phone Number *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. 03001234567"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">WhatsApp Number</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 03001234567"
                    value={newCustWhatsapp}
                    onChange={(e) => setNewCustWhatsapp(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Email Address *</label>
                <input 
                  type="email" 
                  required 
                  placeholder="e.g. imran@khanlogistics.pk"
                  value={newCustEmail}
                  onChange={(e) => setNewCustEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Physical Address</label>
                <textarea 
                  rows={2}
                  placeholder="Full office or home address..."
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <span className="text-xs font-bold text-indigo-700 uppercase tracking-widest block">Optional Utility / Meter Hooking</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1 font-mono">Meter Reference Serial</label>
                    <input 
                      type="text" 
                      placeholder="e.g. ELEC-0091-PK"
                      value={newCustMeter}
                      onChange={(e) => setNewCustMeter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1 font-mono">Previous Meter Unit Base</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 10450"
                      value={newCustPrevReading}
                      onChange={(e) => setNewCustPrevReading(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Additional Internal Notes</label>
                <textarea 
                  rows={2}
                  placeholder="Terms, outstanding details, preferences..."
                  value={newCustNotes}
                  onChange={(e) => setNewCustNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow"
                >
                  Confirm Account
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CUSTOMER */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Edit Customer Information</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Customer Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={editCustName}
                    onChange={(e) => setEditCustName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Company Name</label>
                  <input 
                    type="text" 
                    value={editCustCompany}
                    onChange={(e) => setEditCustCompany(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Phone Number *</label>
                  <input 
                    type="text" 
                    required 
                    value={editCustPhone}
                    onChange={(e) => setEditCustPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">WhatsApp Number</label>
                  <input 
                    type="text" 
                    value={editCustWhatsapp}
                    onChange={(e) => setEditCustWhatsapp(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Email Address *</label>
                <input 
                  type="email" 
                  required 
                  value={editCustEmail}
                  onChange={(e) => setEditCustEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Physical Address</label>
                <textarea 
                  rows={2}
                  value={editCustAddress}
                  onChange={(e) => setEditCustAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-4">
                <span className="text-xs font-bold text-indigo-700 uppercase tracking-widest block">Utility / Meter Configurations</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Meter Serial</label>
                    <input 
                      type="text" 
                      value={editCustMeter}
                      onChange={(e) => setEditCustMeter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Prev Reading</label>
                    <input 
                      type="number" 
                      value={editCustPrevReading}
                      onChange={(e) => setEditCustPrevReading(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Curr Reading</label>
                    <input 
                      type="number" 
                      value={editCustCurrReading}
                      onChange={(e) => setEditCustCurrReading(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Notes Override</label>
                <textarea 
                  rows={2}
                  value={editCustNotes}
                  onChange={(e) => setEditCustNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow"
                >
                  Save Changes
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
