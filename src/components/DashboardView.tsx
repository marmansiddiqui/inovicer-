import { useState, useMemo } from 'react';
import { 
  Customer, 
  Invoice, 
  Payment, 
  ActivityLog, 
  SystemSettings 
} from '../types';
import { 
  Users, 
  FileText, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Calendar, 
  ArrowUpRight, 
  UserPlus, 
  CheckSquare, 
  Edit 
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  Legend 
} from 'recharts';

interface DashboardViewProps {
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  activities: ActivityLog[];
  settings: SystemSettings;
  onNavigateToInvoices: () => void;
  onNavigateToCustomers: () => void;
  onSelectInvoice: (id: string) => void;
}

export default function DashboardView({
  customers,
  invoices,
  payments,
  activities,
  settings,
  onNavigateToInvoices,
  onNavigateToCustomers,
  onSelectInvoice
}: DashboardViewProps) {
  // Current designated date reference: June 6, 2026
  const TODAY_STR = "2026-06-06";
  const TODAY = new Date(TODAY_STR);

  // Financial Calculators
  const stats = useMemo(() => {
    let paidRevenue = 0;
    let pendingRevenue = 0;
    let overdueRevenue = 0;

    // Calculate Paid Revenue directly from stored payments table
    paidRevenue = payments.reduce((acc, pay) => acc + pay.amount, 0);

    // Calculate total dues & outstanding amounts per invoice
    invoices.forEach(inv => {
      if (inv.status === 'Cancelled') return;

      // Find payments on this invoice
      const invoicePayments = payments.filter(p => p.invoice_id === inv.id);
      const paidOnInvoice = invoicePayments.reduce((acc, p) => acc + p.amount, 0);
      const remaining = Math.max(0, inv.total - paidOnInvoice);

      if (inv.status === 'Paid') {
        // Double check paid calculation alignment
      } else if (inv.status === 'Overdue' || (new Date(inv.due_date) < TODAY)) {
        overdueRevenue += remaining;
        pendingRevenue += remaining;
      } else {
        pendingRevenue += remaining;
      }
    });

    const totalRevenue = paidRevenue + pendingRevenue;

    return {
      totalCustomers: customers.length,
      totalInvoices: invoices.length,
      paidRevenue,
      pendingRevenue,
      overdueRevenue,
      totalRevenue
    };
  }, [customers, invoices, payments]);

  // Urgent alerts system (overdue, due today, due tomorrow)
  const alerts = useMemo(() => {
    const todayStr = TODAY_STR;
    const tomorrow = new Date(TODAY);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const dueToday: Invoice[] = [];
    const dueTomorrow: Invoice[] = [];
    const overdue: Invoice[] = [];

    invoices.forEach(inv => {
      if (inv.status === 'Paid' || inv.status === 'Cancelled') return;

      // Calculate paid on invoice so far
      const invoicePayments = payments.filter(p => p.invoice_id === inv.id);
      const paidOnInvoice = invoicePayments.reduce((acc, p) => acc + p.amount, 0);
      
      // Only include if actual remaining balance exists
      if (paidOnInvoice >= inv.total) return;

      if (inv.due_date === todayStr) {
        dueToday.push(inv);
      } else if (inv.due_date === tomorrowStr) {
        dueTomorrow.push(inv);
      } else if (new Date(inv.due_date) < TODAY) {
        overdue.push(inv);
      }
    });

    return { dueToday, dueTomorrow, overdue };
  }, [invoices, payments]);

  // Chart 1 Data: Monthly Revenue Analysis
  const monthlyRevenueData = useMemo(() => {
    const monthlyMap: Record<string, { month: string; paid: number; billsCreated: number }> = {
      "21-01": { month: "Jan", paid: 0, billsCreated: 0 },
      "21-02": { month: "Feb", paid: 0, billsCreated: 0 },
      "21-03": { month: "Mar", paid: 0, billsCreated: 0 },
      "21-04": { month: "Apr", paid: 0, billsCreated: 0 },
      "21-05": { month: "May", paid: 0, billsCreated: 0 },
      "21-06": { month: "Jun", paid: 0, billsCreated: 0 }
    };

    // Override with dates from 2026 as matches invoice seeds
    const months2026 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const series = months2026.map((m, idx) => {
      const monthNum = String(idx + 1).padStart(2, '0');
      
      // Calculate created invoices in that month
      const invoicesCreated = invoices.filter(inv => {
        const d = new Date(inv.created_at || inv.issue_date);
        return d.getFullYear() === 2026 && String(d.getMonth() + 1).padStart(2, '0') === monthNum;
      }).reduce((sum, inv) => sum + inv.total, 0);

      // Payments received in that month
      const paidRec = payments.filter(p => {
        const d = new Date(p.payment_date);
        return d.getFullYear() === 2026 && String(d.getMonth() + 1).padStart(2, '0') === monthNum;
      }).reduce((sum, p) => sum + p.amount, 0);

      return {
        name: m,
        "Total Invoiced": invoicesCreated,
        "Payments Collected": paidRec
      };
    });

    return series;
  }, [invoices, payments]);

  // Chart 2 Data: Invoice Status Distribution
  const invoiceStatusData = useMemo(() => {
    const statusCounts: Record<string, number> = {};
    invoices.forEach(inv => {
      statusCounts[inv.status] = (statusCounts[inv.status] || 0) + 1;
    });

    const statusColors: Record<string, string> = {
      'Paid': '#10b981',        // Emerald-500
      'Due': '#f59e0b',         // Amber-500
      'Overdue': '#ef4444',     // Red-500
      'Partial Paid': '#6366f1',// Indigo-500
      'Draft': '#6b7280',       // Gray-500
      'Cancelled': '#d1d5db'    // Gray-300
    };

    return Object.keys(statusCounts).map(status => ({
      name: status,
      value: statusCounts[status],
      color: statusColors[status] || '#a855f7'
    }));
  }, [invoices]);

  // Chart 3: Utility Bill Type Distribution & Average Cost
  const utilityConsumptionTypeData = useMemo(() => {
    let electricityAmount = 0;
    let waterAmount = 0;
    let gasAmount = 0;

    invoices.forEach(inv => {
      if (inv.type === 'utility' && inv.utility_details) {
        const uDet = inv.utility_details;
        const totalCost = inv.total;
        if (uDet.utility_type === 'Electricity') electricityAmount += totalCost;
        else if (uDet.utility_type === 'Water') waterAmount += totalCost;
        else if (uDet.utility_type === 'Gas') gasAmount += totalCost;
      }
    });

    return [
      { name: 'Electricity Bills', value: electricityAmount, color: '#eab308' },
      { name: 'Gas Bills', value: gasAmount, color: '#f97316' },
      { name: 'Water Bills', value: waterAmount, color: '#06b6d4' }
    ].filter(item => item.value > 0);
  }, [invoices]);

  // Helper formatting for currency
  const formatCurrency = (val: number) => {
    return `${settings.currency} ${val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 1 })}`;
  };

  // Find customer names for alerts
  const getCustomerName = (customerId: string) => {
    return customers.find(c => c.id === customerId)?.name || "Unknown Customer";
  };

  return (
    <div className="space-y-8" id="dashboard_root">
      
      {/* Top Welcome Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between py-2 border-b border-slate-100 gap-4" id="dashboard_heading">
        <div>
          <h1 className="text-3xl font-sans font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Hello, welcome to <span className="font-semibold text-indigo-600">{settings.business_details.name}</span> billing engine.</p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-indigo-50 border border-indigo-100 text-indigo-700 px-4 py-2 rounded-xl font-mono shadow-sm">
          <Calendar size={14} />
          <span>System Date: {TODAY_STR}</span>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4" id="dashboard_stat_cards">
        
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow transition">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Customers</span>
            <div className="bg-blue-50 text-blue-600 p-2 rounded-lg"><Users size={16} /></div>
          </div>
          <div>
            <h3 className="text-2xl font-bold font-mono tracking-tight text-slate-800">{stats.totalCustomers}</h3>
            <p className="text-xs text-blue-600 font-medium mt-1 cursor-pointer hover:underline" onClick={onNavigateToCustomers}>View database</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow transition">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Invoices</span>
            <div className="bg-purple-50 text-purple-600 p-2 rounded-lg"><FileText size={16} /></div>
          </div>
          <div>
            <h3 className="text-2xl font-bold font-mono tracking-tight text-slate-800">{stats.totalInvoices}</h3>
            <p className="text-xs text-purple-600 font-medium mt-1 cursor-pointer hover:underline" onClick={onNavigateToInvoices}>Invoice registry</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Paid Revenue</span>
            <div className="bg-emerald-50 text-emerald-700 p-2 rounded-lg"><CheckCircle size={16} /></div>
          </div>
          <div>
            <h3 className="text-xl font-bold font-mono tracking-tight text-emerald-800">{formatCurrency(stats.paidRevenue)}</h3>
            <span className="text-[10px] text-emerald-600 font-mono bg-emerald-50 px-2 py-0.5 rounded mt-1 inline-block">100% Cleared</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 font-medium font-sans">Pending Dues</span>
            <div className="bg-amber-50 text-amber-700 p-2 rounded-lg"><Clock size={16} /></div>
          </div>
          <div>
            <h3 className="text-xl font-bold font-mono tracking-tight text-amber-800">{formatCurrency(stats.pendingRevenue)}</h3>
            <span className="text-[10px] text-amber-600 font-mono bg-amber-50 px-2 py-0.5 rounded mt-1 inline-block">Expected</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-rose-500 rounded-l-none flex flex-col justify-between hover:shadow transition animate-pulse">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">Overdue bills</span>
            <div className="bg-rose-50 text-rose-700 p-2 rounded-lg"><AlertTriangle size={16} /></div>
          </div>
          <div>
            <h3 className="text-xl font-bold font-mono tracking-tight text-rose-800">{formatCurrency(stats.overdueRevenue)}</h3>
            <span className="text-[10px] text-rose-600 font-mono bg-rose-50 px-2 py-0.5 rounded mt-1 inline-block">Overdue</span>
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-850 shadow-sm flex flex-col justify-between hover:shadow transition">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Total Booked</span>
            <div className="bg-slate-800 text-white p-2 rounded-lg"><TrendingUp size={16} /></div>
          </div>
          <div>
            <h3 className="text-xl font-bold font-mono tracking-tight text-white">{formatCurrency(stats.totalRevenue)}</h3>
            <span className="text-[10px] text-indigo-300 font-mono bg-indigo-500/20 px-2 py-0.5 rounded mt-1 inline-block">Gross Value</span>
          </div>
        </div>

      </div>

      {/* Middle Section: Active Red-Alerts & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard_alarms_grid">
        
        {/* Module 6 & 1: Due Alerts panel */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="text-rose-500 animate-pulse" size={20} />
              <span>Real-Time Due & Overdue Alerts</span>
            </h2>
            <span className="text-xs text-rose-500 font-bold font-mono">Action Required</span>
          </div>

          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            
            {/* OVERDUE INVOICES (Red highlight) */}
            {alerts.overdue.map(inv => (
              <div 
                key={inv.id} 
                className="flex items-center justify-between p-3.5 bg-red-50 hover:bg-red-100/80 border border-red-100 rounded-xl transition cursor-pointer"
                onClick={() => onSelectInvoice(inv.id)}
              >
                <div className="flex items-start gap-3">
                  <div className="bg-red-500 text-white rounded-lg p-2 mt-0.5">
                    <AlertTriangle size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-xs text-red-900">{inv.invoice_number}</span>
                      <span className="text-[10px] font-semibold bg-red-200 text-red-800 px-1.5 py-0.25 rounded">OVERDUE</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Customer: <span className="font-medium text-slate-800">{getCustomerName(inv.customer_id)}</span>
                    </p>
                    <p className="text-[10px] text-red-700/80 mt-1 font-medium">Was due on {inv.due_date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800">{formatCurrency(inv.total)}</p>
                  <span className="text-[10px] text-indigo-600 underline font-medium mt-1 inline-block">Track item</span>
                </div>
              </div>
            ))}

            {/* DUE TODAY INVOICES (Amber bold) */}
            {alerts.dueToday.map(inv => (
              <div 
                key={inv.id} 
                className="flex items-center justify-between p-3.5 bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 rounded-xl transition cursor-pointer"
                onClick={() => onSelectInvoice(inv.id)}
              >
                <div className="flex items-start gap-3">
                  <div className="bg-amber-500 text-white rounded-lg p-2 mt-0.5">
                    <Clock size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-xs text-amber-900">{inv.invoice_number}</span>
                      <span className="text-[10px] font-semibold bg-amber-200 text-amber-800 px-1.5 py-0.25 rounded">DUE TODAY</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Customer: <span className="font-medium text-slate-800">{getCustomerName(inv.customer_id)}</span>
                    </p>
                    <p className="text-[10px] text-amber-700 mt-1 font-medium">Expires today at midnight!</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800">{formatCurrency(inv.total)}</p>
                  <span className="text-[10px] text-indigo-600 underline font-medium mt-1 inline-block">Track item</span>
                </div>
              </div>
            ))}

            {/* DUE TOMORROW */}
            {alerts.dueTomorrow.map(inv => (
              <div 
                key={inv.id} 
                className="flex items-center justify-between p-3.5 bg-yellow-50/50 hover:bg-yellow-100/50 border border-yellow-100 rounded-xl transition cursor-pointer"
                onClick={() => onSelectInvoice(inv.id)}
              >
                <div className="flex items-start gap-3">
                  <div className="bg-yellow-500 text-yellow-900 rounded-lg p-2 mt-0.5">
                    <Clock size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-xs text-yellow-900">{inv.invoice_number}</span>
                      <span className="text-[10px] font-semibold bg-yellow-200 text-yellow-800 px-1.5 py-0.25 rounded">DUE TOMORROW</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Customer: <span className="font-medium text-slate-800">{getCustomerName(inv.customer_id)}</span>
                    </p>
                    <p className="text-[10px] text-yellow-700 mt-1 font-medium">Due on {inv.due_date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800">{formatCurrency(inv.total)}</p>
                  <span className="text-[10px] text-indigo-600 underline font-medium mt-1 inline-block">Track item</span>
                </div>
              </div>
            ))}

            {alerts.overdue.length === 0 && alerts.dueToday.length === 0 && alerts.dueTomorrow.length === 0 && (
              <div className="py-12 text-center text-slate-400 space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <CheckCircle size={32} className="mx-auto text-emerald-500" />
                <p className="text-sm font-medium text-slate-600">Perfect Billing State!</p>
                <p className="text-xs">No overdue or high warning invoices detected for today.</p>
              </div>
            )}

          </div>
        </div>

        {/* Activity Logs feed */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
              <span className="text-xs font-mono text-slate-400">Chronological</span>
            </div>
            
            <div className="space-y-3 max-h-[290px] overflow-y-auto pr-1">
              {activities.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-12">No activity recorded yet.</p>
              ) : (
                activities.map(act => (
                  <div key={act.id} className="flex gap-3 text-xs items-start border-l border-slate-100 pl-3 relative pb-2">
                    <div className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-indigo-500 border border-white" />
                    <div>
                      <p className="font-medium text-slate-700">{act.description}</p>
                      {act.details && <p className="text-[10px] text-slate-400 font-mono mt-0.5">{act.details}</p>}
                      <span className="text-[10px] font-mono text-slate-400 block mt-1">
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-indigo-600 font-semibold cursor-pointer" onClick={onNavigateToInvoices}>
            <span>View All Ledger Logs</span>
            <ArrowUpRight size={14} />
          </div>
        </div>

      </div>

      {/* Analytics Visualizers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="dashboard_charts">
        
        {/* Area Chart - Revenue vs Payments */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Revenue Cash Flow (2026)</h2>
            <p className="text-xs text-slate-500">Monthly billing compared with actual cash collections</p>
          </div>
          <div className="h-64" id="revenue_area_chart">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthlyRevenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="invCol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="paidCol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #f1f5f9' }} />
                <Area type="monotone" dataKey="Total Invoiced" stroke="#6366f1" fillOpacity={1} fill="url(#invCol)" strokeWidth={2} />
                <Area type="monotone" dataKey="Payments Collected" stroke="#10b981" fillOpacity={1} fill="url(#paidCol)" strokeWidth={2} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution & Utility Bill Mix */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-950">Invoice Status Mix</h2>
              <p className="text-[11px] text-slate-500">Proportion of unpaid, drafted, and settled assets</p>
            </div>
            
            <div className="h-44 relative" id="invoice_status_pie">
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie
                    data={invoiceStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {invoiceStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                <span className="text-xl font-bold text-slate-800">{invoices.length}</span>
                <span className="text-[10px] text-slate-400 capitalize">Invoices</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
              {invoiceStatusData.map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
                  <span className="text-slate-600 font-medium">{entry.name}: {entry.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">Utility Share Val</h2>
              <p className="text-[11px] text-slate-500">Total generated asset split between resources</p>
            </div>

            {utilityConsumptionTypeData.length === 0 ? (
              <p className="text-xs text-slate-400 text-center my-auto">No utility bills issued yet.</p>
            ) : (
              <>
                <div className="h-40" id="utility_mix_bar_chart">
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={utilityConsumptionTypeData} margin={{ left: -15, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={9} />
                      <Tooltip formatter={(v) => `${settings.currency} ${Number(v).toLocaleString()}`} />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {utilityConsumptionTypeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="text-[10px] flex justify-between">
                  {utilityConsumptionTypeData.map((item, index) => (
                    <div key={index} className="text-center">
                      <span className="block font-medium text-slate-500">{item.name.split(' ')[0]}</span>
                      <span className="font-bold text-slate-800">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
