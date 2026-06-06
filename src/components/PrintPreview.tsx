import { useMemo, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Customer, Invoice, Payment, SystemSettings, InvoiceTemplate } from '../types';
import { 
  Printer, 
  ArrowLeft, 
  Download, 
  MapPin, 
  Phone, 
  Mail, 
  DollarSign, 
  Calendar, 
  CheckCircle,
  FileText,
  Zap,
  Droplet,
  Flame,
  Notebook
} from 'lucide-react';

interface PrintPreviewProps {
  invoice: Invoice;
  customer: Customer;
  payments: Payment[];
  settings: SystemSettings;
  activeTemplate: InvoiceTemplate;
  onBack: () => void;
}

export default function PrintPreview({
  invoice,
  customer,
  payments,
  settings,
  activeTemplate,
  onBack
}: PrintPreviewProps) {
  
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Quick shorthand vars
  const layout = activeTemplate.layout_json;

  const fontStyleClass = useMemo(() => {
    switch (layout.fontFamily) {
      case 'Space Grotesk': return 'font-["Space_Grotesk"]';
      case 'Playfair Display': return 'font-["Playfair_Display"]';
      case 'JetBrains Mono': return 'font-["JetBrains_Mono"]';
      default: return 'font-sans';
    }
  }, [layout]);

  // Combined payment ledger
  const invoicePayments = useMemo(() => {
    return payments.filter(p => p.invoice_id === invoice.id);
  }, [payments, invoice]);

  const totalPaid = useMemo(() => {
    return invoicePayments.reduce((sum, p) => sum + p.amount, 0);
  }, [invoicePayments]);

  const remainingBalance = useMemo(() => {
    return Math.max(0, invoice.total - totalPaid);
  }, [invoice, totalPaid]);

  const renderLogo = () => {
    const details = settings.business_details;
    const type = details.logo_type || 'emoji';
    const position = details.logo_position || layout.logoPosition || 'left';
    const size = details.logo_size || 64;
    const emoji = details.logo_emoji || '🚀';
    const url = details.logo_url || '';

    return (
      <div className={`flex mb-6 ${
        position === 'left' ? 'justify-start' : 
        position === 'center' ? 'justify-center' : 'justify-end'
      }`}>
        {type === 'emoji' ? (
          <div 
            className="rounded-full flex items-center justify-center font-bold text-white shadow-xs"
            style={{ 
              backgroundColor: layout.accentColor,
              width: `${size}px`,
              height: `${size}px`,
              fontSize: `${Math.max(12, size * 0.45)}px`
            }}
          >
            {emoji}
          </div>
        ) : (
          <div 
            className="rounded border border-slate-200 flex items-center justify-center overflow-hidden bg-slate-50"
            style={{ 
              width: `${size}px`,
              height: `${size}px`
            }}
          >
            {url ? (
              <img 
                src={url} 
                alt="business logo" 
                className="object-contain w-full h-full"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div 
                className="w-full h-full rounded-full flex items-center justify-center font-bold text-white"
                style={{ backgroundColor: layout.accentColor }}
              >
                🚀
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const downloadHighQualityPDF = async () => {
    const invoiceEl = document.getElementById('invoice_print_paper');
    if (!invoiceEl) return;
    
    setIsGeneratingPDF(true);
    try {
      // Temporarily remove shadow and border to make the generated PDF pure and crisp
      const originalBorder = invoiceEl.style.border;
      const originalShadow = invoiceEl.style.boxShadow;
      const originalBorderRadius = invoiceEl.style.borderRadius;
      
      invoiceEl.style.border = 'none';
      invoiceEl.style.boxShadow = 'none';
      invoiceEl.style.borderRadius = '0';
      
      const canvas = await html2canvas(invoiceEl, {
        scale: 2.5, // Retain excellent crisp visual display
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      // Restore styles
      invoiceEl.style.border = originalBorder;
      invoiceEl.style.boxShadow = originalShadow;
      invoiceEl.style.borderRadius = originalBorderRadius;
      
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      
      // A4 dimensions in mm
      const pdfWidth = 210;
      const pdfHeight = 297;
      
      // Calculate width and height in mm corresponding to the A4 canvas aspect ratio
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const imgWidth = pdfWidth;
      const imgHeight = (canvasHeight * pdfWidth) / canvasWidth;
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      let heightLeft = imgHeight;
      let position = 0;
      
      // Add the first page
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pdfHeight;
      
      // Handle multiple pages if the invoice is longer than one A4 page
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pdfHeight;
      }
      
      pdf.save(`Invoice_${invoice.invoice_number}.pdf`);
    } catch (err) {
      console.error('Failed to generate high-quality PDF:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const downloadOfflineHTML = () => {
    const invoiceEl = document.getElementById('invoice_print_paper');
    if (!invoiceEl) return;
    
    let stylesHtml = '';
    for (const style of Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))) {
      stylesHtml += style.outerHTML;
    }
    
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice_${invoice.invoice_number}</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Space+Grotesk:wght@400;500;600;700&display=swap font-display=swap">
  <script src="https://cdn.tailwindcss.com"></script>
  ${stylesHtml}
  <style>
    @page {
      size: A4;
      margin: 15mm;
    }
    @media print {
      body { background: white !important; color: black !important; padding: 0 !important; margin: 0 !important; }
      .no-print { display: none !important; }
      #invoice_container {
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
      }
    }
    body { background-color: #f8fafc; margin: 0; padding: 40px; font-family: 'Inter', sans-serif; display: flex; justify-content: center; }
  </style>
</head>
<body>
  <div id="invoice_container" class="w-full max-w-[800px] bg-white p-6 sm:p-12 shadow-md border border-slate-200 text-slate-800 rounded-xl">
    ${invoiceEl.innerHTML}
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice_${invoice.invoice_number}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const triggerPrint = () => {
    const invoiceEl = document.getElementById('invoice_print_paper');
    if (!invoiceEl) return;

    let stylesHtml = '';
    for (const style of Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))) {
      stylesHtml += style.outerHTML;
    }

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice - ${invoice.invoice_number}</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Space+Grotesk:wght@400;500;600;700&display=swap font-display=swap">
  <script src="https://cdn.tailwindcss.com"></script>
  ${stylesHtml}
  <style>
    @page {
      size: A4;
      margin: 15mm;
    }
    @media print {
      body { background: white !important; color: black !important; padding: 0 !important; margin: 0 !important; }
      .no-print { display: none !important; }
      #invoice_paper {
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
      }
    }
    body { background-color: #ffffff; padding: 40px; font-family: 'Inter', sans-serif; }
    #invoice_paper { max-width: 800px; margin: 0 auto; }
  </style>
</head>
<body>
  <div id="invoice_paper">
    ${invoiceEl.innerHTML}
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 500);
    };
  </script>
</body>
</html>`);
      printWindow.document.close();
    } else {
      // Fallback
      window.print();
    }
  };

  return (
    <div className="space-y-6" id="print_preview_root">
      
      {/* Top action header (Excluded from print output using no-print) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-slate-100 no-print gap-4">
        <button 
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to registry list</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button 
            onClick={downloadOfflineHTML}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-2 cursor-pointer"
          >
            <Download size={15} />
            <span>Download HTML Invoice</span>
          </button>

          <button 
            onClick={downloadHighQualityPDF}
            disabled={isGeneratingPDF}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition inline-flex items-center gap-2 cursor-pointer"
          >
            {isGeneratingPDF ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <FileText size={15} />
                <span>Download PDF Document</span>
              </>
            )}
          </button>
          
          <button 
            onClick={triggerPrint}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer size={15} />
            <span>Browser Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Actual printable sheet paper wrapper */}
      <div className="flex items-center justify-center py-4 bg-slate-100/50 rounded-2xl border border-slate-200/50 p-2 sm:p-6 no-print">
        
        {/* Render page */}
        <div 
          id="invoice_print_paper"
          className={`bg-white max-w-[800px] w-full p-6 sm:p-12 shadow-md border border-slate-200/70 text-slate-800 leading-relaxed text-xs antialiased ${fontStyleClass}`}
          style={{ 
            fontSize: layout.fontSize === 'sm' ? '11px' : layout.fontSize === 'md' ? '12px' : '13px'
          }}
        >
          
          {/* Logo Alignment */}
          {renderLogo()}

          {/* Heading block (Dynamic alignment) */}
          <div className={`flex flex-col md:flex-row gap-6 justify-between pb-6 border-b border-slate-100 items-start ${
            layout.headerPosition === 'right' ? 'md:flex-row-reverse' : ''
          }`}>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold font-sans tracking-tight" style={{ color: layout.headerColor }}>
                {settings.business_details.name}
              </h1>
              <p className="text-[10px] text-slate-500 max-w-sm">{settings.business_details.address}</p>
              <div className="text-[10px] text-slate-400 space-y-0.5">
                <p>Phone: {settings.business_details.phone} | Email: {settings.business_details.email}</p>
                {settings.business_details.tax_number && <p>Tax Code (NTN): <span className="font-mono">{settings.business_details.tax_number}</span></p>}
                {settings.business_details.registration_number && <p>Reg Code: <span className="font-mono">{settings.business_details.registration_number}</span></p>}
              </div>
            </div>

            <div className={`${layout.headerPosition === 'right' ? 'text-left' : 'text-right'} md:max-w-xs font-mono`}>
              <span className="text-xl font-bold uppercase tracking-tight block px-2.5 py-1 rounded inline-block" style={{ color: layout.accentColor, backgroundColor: `${layout.accentColor}10` }}>
                {invoice.type === 'utility' ? 'UTILITY BILL' : 'INVOICE'}
              </span>
              <p className="text-xs text-slate-700 font-bold mt-2">Bill Serial: {invoice.invoice_number}</p>
              <p className="text-[10px] text-slate-400">Issued On: {invoice.issue_date}</p>
              <p className="text-[10px] text-slate-500 font-sans font-bold">Due On: {invoice.due_date}</p>
              
              {/* Payment Overdue status ribbon */}
              <div className="mt-2.5 inline-block">
                <span className={`px-2 py-0.5 text-[9px] font-bold rounded ${
                  invoice.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' :
                  invoice.status === 'Overdue' ? 'bg-red-100 text-red-800' :
                  invoice.status === 'Partial Paid' ? 'bg-indigo-100 text-indigo-700' :
                  'bg-amber-100 text-amber-800'
                }`}>{invoice.status}</span>
              </div>
            </div>
          </div>

          {/* Customer profile address & secondary info panels */}
          <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 my-8 ${
            layout.customerSection === 'right' ? 'direction-rtl text-right' : ''
          }`}>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Billing Customer:</span>
              <h4 className="font-bold text-slate-900 text-sm">{customer.name}</h4>
              {customer.company_name && <p className="text-xs text-slate-600 font-medium">{customer.company_name}</p>}
              <p className="text-[10px] text-slate-500 leading-relaxed max-w-xs mt-1">{customer.address}</p>
              <p className="text-[10px] text-slate-400 mt-2 font-mono">
                Phone: {customer.phone} {customer.whatsapp && `| WhatsApp: ${customer.whatsapp}`}
              </p>
              <p className="text-[10px] text-slate-400 break-all">Email: {customer.email}</p>
            </div>

            <div className={`space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs font-medium ${
              layout.customerSection === 'right' ? 'text-right' : 'text-left md:text-right'
            }`}>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Billing details:</span>
              <div className="space-y-1 font-mono text-[11px] text-slate-700 mt-1">
                {invoice.type === 'utility' && invoice.utility_details ? (
                  <>
                    <p className="font-sans font-bold text-slate-800">Utility Resource: Metered</p>
                    <p>Sensor Meter Serial: <b>{customer.meter_number || 'N/A'}</b></p>
                    <p>Current Reading: {invoice.utility_details.current_reading} units</p>
                    <p>Previous Reading: {invoice.utility_details.previous_reading} units</p>
                    <p className="text-slate-900 font-bold">Total Consumed: {invoice.utility_details.units_consumed} units</p>
                  </>
                ) : (
                  <>
                    <p>Payment Term: Net 15 days</p>
                    <p>Account Type: Corporate Ledger</p>
                    <p>Primary Currency: {settings.currency}</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* MAIN BILLING ITEM TABLE */}
          {invoice.type === 'normal' && invoice.items && (
            <div className="border border-slate-100 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 font-bold border-b border-slate-100 text-slate-600" style={{ backgroundColor: layout.tableColor }}>
                    <th className="p-3 pl-4">No.</th>
                    <th className="p-3">Product Description / Consultancy Support Service</th>
                    <th className="p-3 text-center">Quantity</th>
                    <th className="p-3 text-right">Unit Rate</th>
                    <th className="p-3 pr-4 text-right">Net Surcharges</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((it, idx) => (
                    <tr key={it.id} className="text-slate-700">
                      <td className="p-3 pl-4 font-mono font-semibold">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-800">{it.item_name}</td>
                      <td className="p-3 text-center font-mono">{it.quantity}</td>
                      <td className="p-3 text-right font-mono">{settings.currency} {it.price.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                      <td className="p-3 pr-4 text-right font-bold font-mono text-slate-900">{settings.currency} {(it.quantity * it.price).toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* MAIN METERS CALCULATION TABLE (UTILITY) */}
          {invoice.type === 'utility' && invoice.utility_details && (
            <div className="border border-slate-100 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 font-bold border-b border-slate-100 text-slate-600" style={{ backgroundColor: layout.tableColor }}>
                    <th className="p-3 pl-4">Calculation Factors</th>
                    <th className="p-3 text-center font-mono text-slate-700">Unit base</th>
                    <th className="p-3 text-right font-mono text-slate-700">Rate per Unit</th>
                    <th className="p-3 pr-4 text-right">Line Gross Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
                  <tr>
                    <td className="p-3 pl-4 font-semibold text-slate-800 font-sans">Units consumed difference cost (Metered)</td>
                    <td className="p-3 text-center">{invoice.utility_details.units_consumed} units</td>
                    <td className="p-3 text-right">{settings.currency} {invoice.utility_details.unit_rate}</td>
                    <td className="p-3 pr-4 text-right font-bold text-slate-900">{settings.currency} {invoice.subtotal.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                  </tr>
                  {invoice.utility_details.meter_rent > 0 && (
                    <tr>
                      <td className="p-3 pl-4 font-sans text-slate-600">Base Meter Rent Charges</td>
                      <td className="p-3 text-center text-slate-400">—</td>
                      <td className="p-3 text-right text-slate-400">—</td>
                      <td className="p-3 pr-4 text-right font-bold text-slate-900">{settings.currency} {invoice.utility_details.meter_rent.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                    </tr>
                  )}
                  {invoice.utility_details.service_charges > 0 && (
                    <tr>
                      <td className="p-3 pl-4 font-sans text-slate-600">Base Municipal Service Fee</td>
                      <td className="p-3 text-center text-slate-400">—</td>
                      <td className="p-3 text-right text-slate-400">—</td>
                      <td className="p-3 pr-4 text-right font-bold text-slate-900">{settings.currency} {invoice.utility_details.service_charges.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                    </tr>
                  )}
                  {invoice.status === 'Overdue' && invoice.utility_details.late_fee > 0 && (
                    <tr className="bg-rose-50 text-rose-800">
                      <td className="p-3 pl-4 font-bold font-sans">Late payment penalty surcharge (Overdue status)</td>
                      <td className="p-3 text-center text-rose-400">—</td>
                      <td className="p-3 text-right text-rose-400">—</td>
                      <td className="p-3 pr-4 text-right font-bold">{settings.currency} {invoice.utility_details.late_fee.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* LOWER SECTION: SUMMARIES & NOTES GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            
            {/* Notes & cover text */}
            <div className="space-y-4">
              {layout.showNotesSection && invoice.notes && (
                <div className="bg-slate-50/70 p-4 border rounded-xl leading-relaxed text-slate-600 border-slate-100">
                  <span className="text-[9px] uppercase font-bold text-slate-500 block mb-1 flex items-center gap-1.5 font-sans">
                    <Notebook size={11} className="text-slate-400" />
                    Statement Terms / Public notes
                  </span>
                  <p className="text-slate-600">{invoice.notes}</p>
                </div>
              )}

              {/* Fractional Payment Installments block */}
              {invoicePayments.length > 0 && (
                <div className="space-y-2 text-[10px]">
                  <span className="text-[9px] uppercase font-bold text-indigo-700 tracking-wider block">Logged Receipts Payments Timeline:</span>
                  <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-100 leading-normal font-mono">
                    {invoicePayments.map(p => (
                      <div key={p.id} className="p-2 flex items-center justify-between text-slate-600 hover:bg-slate-50/50">
                        <span>{new Date(p.payment_date).toLocaleDateString()} via {p.payment_method}</span>
                        <span className="font-bold text-slate-800">{settings.currency} {p.amount.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Calculations math block */}
            <div className="space-y-2 font-mono text-right text-[11px] font-medium" style={{ color: layout.textColor }}>
              
              <div className="flex justify-between border-b pb-1 border-slate-100">
                <span className="text-slate-500">Gross bill Subtotal:</span>
                <span className="text-slate-800">{settings.currency} {invoice.subtotal.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
              </div>

              {layout.showDiscountSection && invoice.discount > 0 && (
                <div className="flex justify-between border-b border-slate-100 pb-1 text-emerald-600 font-bold">
                  <span className="text-emerald-500">Discount adjustment:</span>
                  <span>-{settings.currency} {invoice.discount.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
                </div>
              )}

              {layout.showTaxSection && invoice.tax > 0 && (
                <div className="flex justify-between border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Value Added Tax ({invoice.tax}%):</span>
                  <span className="text-slate-800">
                    {settings.currency} {((Math.max(0, invoice.subtotal - invoice.discount) * invoice.tax) / 100).toLocaleString(undefined, { minimumFractionDigits: 1 })}
                  </span>
                </div>
              )}

              <div className="flex justify-between pt-1 font-bold text-slate-900 border-b border-double text-xs border-slate-300">
                <span>Total Booked billing:</span>
                <span>{settings.currency} {invoice.total.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
              </div>

              <div className="flex justify-between pt-1 border-b pb-1 border-slate-100 text-emerald-700 font-bold">
                <span>Amount Settled:</span>
                <span>{settings.currency} {totalPaid.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
              </div>

              <div className="flex justify-between items-center pt-2 text-sm font-bold border-t" style={{ borderColor: layout.accentColor }}>
                <span className="font-sans text-slate-950">Net Unpaid Due Amount:</span>
                <span className="text-base font-extrabold pr-1.5" style={{ color: layout.accentColor }}>
                  {settings.currency} {remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 1 })}
                </span>
              </div>

            </div>

          </div>

          {/* Signature Lane */}
          {layout.showSignatureSection && (
            <div className={`mt-16 pt-6 border-t border-slate-100 flex ${
              layout.signatureSection === 'right' ? 'justify-end' : 'justify-start'
            }`}>
              <div className="text-center w-40">
                <div className="h-6 font-serif italic text-slate-400 text-center flex items-end justify-center select-none border-b border-slate-350 pb-1">Authorized audit sign</div>
                <span className="text-[9px] uppercase font-bold text-slate-400 tracking-widest block mt-2">Billing Operations Manager</span>
              </div>
            </div>
          )}

          {/* Sincere thanks card */}
          <div className="mt-12 text-center text-slate-400 text-[10px] space-y-1 pt-6 border-t border-slate-50">
            <p className="font-semibold text-slate-500">Thank you for your business / cooperative bills clearing!</p>
            <p>Generated dynamically via Inovicer Invoice & Utility Billings PWA Engine.</p>
          </div>

        </div>

      </div>

      {/* DUMB BLOCK FOR NATIVE PRINTS */}
      <div 
        className="hidden print:block text-slate-800 leading-relaxed text-xs antialiased w-full p-2"
        style={{ 
          fontFamily: layout.fontFamily === 'Inter' ? '"Inter", sans-serif' :
                      layout.fontFamily === 'Space Grotesk' ? '"Space Grotesk", sans-serif' :
                      layout.fontFamily === 'Playfair Display' ? '"Playfair Display", serif' :
                      '"JetBrains Mono", monospace'
        }}
      >
        {/* Repeating printable sheet without borders or extraneous container wrappers */}
          {/* Logo Alignment */}
          {renderLogo()}

          <div className="flex justify-between pb-6 border-b border-slate-100 items-start">
            <div>
              <h1 className="text-2xl font-bold font-sans tracking-tight" style={{ color: layout.headerColor }}>{settings.business_details.name}</h1>
              <p className="text-[10px] text-slate-500 mt-1 max-w-sm">{settings.business_details.address}</p>
              <p className="text-[10px] text-slate-400">Phone: {settings.business_details.phone} | Email: {settings.business_details.email}</p>
            </div>
            <div className="text-right font-mono">
              <span className="text-xl font-bold uppercase tracking-tight block" style={{ color: layout.accentColor }}>INVOICE DETAILED</span>
              <p className="text-xs text-slate-750 font-bold mt-2">Bill Serial: {invoice.invoice_number}</p>
              <p className="text-[10px] text-slate-400">Issued On: {invoice.issue_date} | Due On: {invoice.due_date}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 my-8">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Billing Customer:</span>
              <h4 className="font-bold text-slate-900 text-sm">{customer.name}</h4>
              <p className="text-[10px] text-slate-500 leading-relaxed mt-1">{customer.address}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Utility context:</span>
              <p className="text-[10px] mt-1 font-mono">Meter ID: {customer.meter_number || 'N/A'}</p>
              {invoice.type === 'utility' && invoice.utility_details && (
                <p className="text-[10px] text-slate-400 font-mono">Units: {invoice.utility_details.units_consumed} Used</p>
              )}
            </div>
          </div>

          {/* Items Print out representation */}
          {invoice.type === 'normal' && invoice.items && (
            <table className="w-full text-left border-collapse text-xs mb-6">
              <thead>
                <tr className="bg-slate-100 font-bold border-b border-slate-205" style={{ backgroundColor: layout.tableColor }}>
                  <th className="p-3">Item statement details</th>
                  <th className="p-3 text-center">Qty</th>
                  <th className="p-3 text-right">Rate</th>
                  <th className="p-3 text-right">Booked Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map(it => (
                  <tr key={it.id}>
                    <td className="p-3 font-semibold text-slate-800">{it.item_name}</td>
                    <td className="p-3 text-center">{it.quantity}</td>
                    <td className="p-3 text-right">{settings.currency} {it.price}</td>
                    <td className="p-3 text-right font-bold">{settings.currency} {it.quantity * it.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {invoice.type === 'utility' && invoice.utility_details && (
            <table className="w-full text-left order-collapse text-xs mb-6">
              <thead>
                <tr className="bg-slate-100 font-bold border-b border-slate-205" style={{ backgroundColor: layout.tableColor }}>
                  <th className="p-3">Calculation Factor</th>
                  <th className="p-3 text-center">Unit Used</th>
                  <th className="p-3 text-right">Line Gross Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="p-3 font-sans">Units Consumed Cost (Metered)</td>
                  <td className="p-3 text-center">{invoice.utility_details.units_consumed} units</td>
                  <td className="p-3 text-right font-bold">{settings.currency} {invoice.subtotal}</td>
                </tr>
                {invoice.utility_details.meter_rent > 0 && (
                  <tr>
                    <td className="p-3 font-sans">Meter Rent Charges</td>
                    <td className="p-3 text-center">—</td>
                    <td className="p-3 text-right font-bold">{settings.currency} {invoice.utility_details.meter_rent}</td>
                  </tr>
                )}
                {invoice.utility_details.service_charges > 0 && (
                  <tr>
                    <td className="p-3 font-sans">Base Service Fee</td>
                    <td className="p-3 text-center">—</td>
                    <td className="p-3 text-right font-bold">{settings.currency} {invoice.utility_details.service_charges}</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          <div className="grid grid-cols-2 gap-8 items-start my-6">
            <div className="text-[10px]">
              {invoice.notes && <p>Cover note: {invoice.notes}</p>}
            </div>
            <div className="space-y-1.5 font-mono text-right text-[11px]">
              <p>Gross Subtotal: {settings.currency} {invoice.subtotal}</p>
              {invoice.discount > 0 && <p>Discount Deduction: -{settings.currency} {invoice.discount}</p>}
              <p className="text-sm font-bold" style={{ color: layout.accentColor }}>Total Booked billing: {settings.currency} {invoice.total}</p>
              <p>Amount Settled: {settings.currency} {totalPaid}</p>
              <p className="text-sm font-extrabold">Net Unpaid Due Amount: {settings.currency} {remainingBalance}</p>
            </div>
          </div>

          {layout.showSignatureSection && (
            <div className="mt-16 flex justify-end">
              <div className="text-center w-40">
                <div className="h-6 font-serif italic text-slate-400 border-b border-slate-350 select-none">Authorized sign stamp</div>
                <span className="text-[9px] uppercase font-bold text-slate-400 tracking-widest block mt-2">Operations Manager</span>
              </div>
            </div>
          )}
      </div>

    </div>
  );
}
