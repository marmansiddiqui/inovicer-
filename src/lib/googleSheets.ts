import { Customer, Invoice, Payment } from '../types';

/**
 * Checks if a Google Sheets spreadsheet has "Customers" and "Invoices" tabs,
 * and creates them if they don't exist.
 */
export async function initializeGoogleSpreadsheet(token: string, spreadsheetId: string): Promise<void> {
  try {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const errorMsg = await res.text();
      throw new Error(`Failed to read spreadsheet metadata: ${errorMsg}`);
    }

    const metadata = await res.json();
    const sheetTitles = (metadata.sheets || []).map((s: any) => s.properties?.title);

    const requests: any[] = [];
    if (!sheetTitles.includes('Customers')) {
      requests.push({ addSheet: { properties: { title: 'Customers' } } });
    }
    if (!sheetTitles.includes('Invoices')) {
      requests.push({ addSheet: { properties: { title: 'Invoices' } } });
    }

    if (requests.length > 0) {
      const updateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
      });

      if (!updateRes.ok) {
        const errorMsg = await updateRes.text();
        throw new Error(`Failed to create sheet tabs: ${errorMsg}`);
      }
    }
  } catch (error) {
    console.error('Error in initializeGoogleSpreadsheet:', error);
    throw error;
  }
}

/**
 * Clear existing cells and push latest data to "Customers" and "Invoices" tabs
 */
export async function pushDataToGoogleSheets(
  token: string,
  spreadsheetId: string,
  customers: Customer[],
  invoices: Invoice[]
): Promise<void> {
  // First, verify & initialize tabs
  await initializeGoogleSpreadsheet(token, spreadsheetId);

  // 1. Save Customers Sheet
  const customersHeader = [
    'ID',
    'Name',
    'Company Name',
    'Phone',
    'WhatsApp',
    'Email',
    'Address',
    'Meter Number',
    'Previous Reading',
    'Current Reading',
    'Notes',
    'Created At',
  ];

  const customersRows = customers.map((c) => [
    c.id || '',
    c.name || '',
    c.company_name || '',
    c.phone || '',
    c.whatsapp || '',
    c.email || '',
    c.address || '',
    c.meter_number || '',
    String(c.previous_reading ?? 0),
    String(c.current_reading ?? 0),
    c.notes || '',
    c.created_at || '',
  ]);

  // Clear first
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Customers!A1:Z1000:clear`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });

  // Update
  const updateCustRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Customers!A1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: 'Customers!A1',
        majorDimension: 'ROWS',
        values: [customersHeader, ...customersRows],
      }),
    }
  );

  if (!updateCustRes.ok) {
    const errorMsg = await updateCustRes.text();
    throw new Error(`Failed to write Customers to Google Sheets: ${errorMsg}`);
  }

  // 2. Save Invoices Sheet
  const invoicesHeader = [
    'ID',
    'Invoice Number',
    'Customer ID',
    'Type',
    'Status',
    'Issue Date',
    'Due Date',
    'Subtotal',
    'Tax',
    'Discount',
    'Total',
    'Created At',
    'Notes',
    'Utility Type',
    'Units Consumed',
    'Unit Rate',
    'Meter Rent',
    'Service Charges',
    'Late Fee',
  ];

  const invoicesRows = invoices.map((i) => [
    i.id || '',
    i.invoice_number || '',
    i.customer_id || '',
    i.type || '',
    i.status || '',
    i.issue_date || '',
    i.due_date || '',
    String(i.subtotal ?? 0),
    String(i.tax ?? 0),
    String(i.discount ?? 0),
    String(i.total ?? 0),
    i.created_at || '',
    i.notes || '',
    i.utility_details?.utility_type || '',
    String(i.utility_details?.units_consumed ?? 0),
    String(i.utility_details?.unit_rate ?? 0),
    String(i.utility_details?.meter_rent ?? 0),
    String(i.utility_details?.service_charges ?? 0),
    String(i.utility_details?.late_fee ?? 0),
  ]);

  // Clear first
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Invoices!A1:Z1000:clear`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });

  // Update
  const updateInvRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Invoices!A1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: 'Invoices!A1',
        majorDimension: 'ROWS',
        values: [invoicesHeader, ...invoicesRows],
      }),
    }
  );

  if (!updateInvRes.ok) {
    const errorMsg = await updateInvRes.text();
    throw new Error(`Failed to write Invoices to Google Sheets: ${errorMsg}`);
  }
}

/**
 * Pull and extract customer and invoice records from Google Sheets
 */
export async function pullDataFromGoogleSheets(
  token: string,
  spreadsheetId: string
): Promise<{ customers: Customer[]; invoices: Invoice[] }> {
  // 1. Pull Customers
  const custRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Customers!A1:Z1000`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  let customers: Customer[] = [];
  if (custRes.ok) {
    const data = await custRes.json();
    const rows = data.values || [];
    if (rows.length > 1) {
      const [headers, ...dataRows] = rows;
      
      const idIdx = headers.indexOf('ID');
      const nameIdx = headers.indexOf('Name');
      const companyIdx = headers.indexOf('Company Name');
      const phoneIdx = headers.indexOf('Phone');
      const whatsappIdx = headers.indexOf('WhatsApp');
      const emailIdx = headers.indexOf('Email');
      const addressIdx = headers.indexOf('Address');
      const meterIdx = headers.indexOf('Meter Number');
      const prevReadIdx = headers.indexOf('Previous Reading');
      const currReadIdx = headers.indexOf('Current Reading');
      const notesIdx = headers.indexOf('Notes');
      const createdIdx = headers.indexOf('Created At');

      customers = dataRows.map((r: any[]) => ({
        id: r[idIdx] || `cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        name: r[nameIdx] || 'Unnamed Customer',
        company_name: r[companyIdx] || '',
        phone: r[phoneIdx] || '',
        whatsapp: r[whatsappIdx] || '',
        email: r[emailIdx] || '',
        address: r[addressIdx] || '',
        meter_number: r[meterIdx] || '',
        previous_reading: Number(r[prevReadIdx] || 0),
        current_reading: Number(r[currReadIdx] || 0),
        notes: r[notesIdx] || '',
        created_at: r[createdIdx] || new Date().toISOString(),
      }));
    }
  }

  // 2. Pull Invoices
  const invRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Invoices!A1:Z1000`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  let invoices: Invoice[] = [];
  if (invRes.ok) {
    const data = await invRes.json();
    const rows = data.values || [];
    if (rows.length > 1) {
      const [headers, ...dataRows] = rows;

      const idIdx = headers.indexOf('ID');
      const numberIdx = headers.indexOf('Invoice Number');
      const customerIdIdx = headers.indexOf('Customer ID');
      const typeIdx = headers.indexOf('Type');
      const statusIdx = headers.indexOf('Status');
      const issueIdx = headers.indexOf('Issue Date');
      const dueIdx = headers.indexOf('Due Date');
      const subtotalIdx = headers.indexOf('Subtotal');
      const taxIdx = headers.indexOf('Tax');
      const discountIdx = headers.indexOf('Discount');
      const totalIdx = headers.indexOf('Total');
      const createdIdx = headers.indexOf('Created At');
      const notesIdx = headers.indexOf('Notes');
      const utilTypeIdx = headers.indexOf('Utility Type');
      const unitsIdx = headers.indexOf('Units Consumed');
      const rateIdx = headers.indexOf('Unit Rate');
      const rentIdx = headers.indexOf('Meter Rent');
      const svcIdx = headers.indexOf('Service Charges');
      const lateIdx = headers.indexOf('Late Fee');

      invoices = dataRows.map((r: any[]) => {
        const isUtility = r[typeIdx] === 'utility';
        return {
          id: r[idIdx] || `inv_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          invoice_number: r[numberIdx] || `INV-${Date.now()}`,
          customer_id: r[customerIdIdx] || '',
          type: isUtility ? 'utility' : 'normal',
          status: (r[statusIdx] || 'Draft') as any,
          issue_date: r[issueIdx] || new Date().toISOString().split('T')[0],
          due_date: r[dueIdx] || new Date().toISOString().split('T')[0],
          subtotal: Number(r[subtotalIdx] || 0),
          tax: Number(r[taxIdx] || 0),
          discount: Number(r[discountIdx] || 0),
          total: Number(r[totalIdx] || 0),
          created_at: r[createdIdx] || new Date().toISOString(),
          notes: r[notesIdx] || '',
          items: !isUtility ? [] : undefined,
          utility_details: isUtility ? {
            utility_type: (r[utilTypeIdx] || 'Electricity') as any,
            previous_reading: Number(r[unitsIdx] ? (customers.find(c => c.id === r[customerIdIdx])?.previous_reading || 0) : 0),
            current_reading: Number(r[unitsIdx] ? (customers.find(c => c.id === r[customerIdIdx])?.current_reading || 0) : 0),
            units_consumed: Number(r[unitsIdx] || 0),
            unit_rate: Number(r[rateIdx] || 0),
            service_charges: Number(r[svcIdx] || 0),
            meter_rent: Number(r[rentIdx] || 0),
            late_fee: Number(r[lateIdx] || 0),
          } : undefined,
        };
      });
    }
  }

  return { customers, invoices };
}
