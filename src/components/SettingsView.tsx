import React, { useState } from 'react';
import { SystemSettings, UtilitySettings, BusinessDetails } from '../types';
import { 
  Building, 
  DollarSign, 
  Settings2, 
  Gauge, 
  Lightbulb, 
  Percent, 
  Save, 
  Sun, 
  Moon, 
  HelpCircle,
  Hash,
  Mail,
  Tablet,
  CheckCircle2,
  Wrench,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Upload,
  Trash2,
  Image as ImageIcon,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Cloud,
  ExternalLink
} from 'lucide-react';

interface SettingsViewProps {
  settings: SystemSettings;
  onSave: (settings: SystemSettings) => void;
  googleSheetsToken: string | null;
  onConnectGoogleSheets: (clientId: string, spreadsheetId: string) => void;
  onDisconnectGoogleSheets: () => void;
  onPushSync: () => Promise<void>;
  onPullSync: () => Promise<void>;
  isSyncing: boolean;
}

export default function SettingsView({
  settings,
  onSave,
  googleSheetsToken,
  onConnectGoogleSheets,
  onDisconnectGoogleSheets,
  onPushSync,
  onPullSync,
  isSyncing
}: SettingsViewProps) {
  
  // Settings visual controllers
  const [bName, setBName] = useState(settings.business_details.name);
  const [bAddress, setBAddress] = useState(settings.business_details.address);
  const [bPhone, setBPhone] = useState(settings.business_details.phone);
  const [bEmail, setBEmail] = useState(settings.business_details.email);
  const [bTaxNum, setBTaxNum] = useState(settings.business_details.tax_number || '');
  const [bRegNum, setBRegNum] = useState(settings.business_details.registration_number || '');
  
  // Custom brand logo parameters state
  const [bLogoType, setBLogoType] = useState<'emoji' | 'image'>(settings.business_details.logo_type || 'emoji');
  const [bLogoUrl, setBLogoUrl] = useState(settings.business_details.logo_url || '');
  const [bLogoEmoji, setBLogoEmoji] = useState(settings.business_details.logo_emoji || '🚀');
  const [bLogoPosition, setBLogoPosition] = useState<'left' | 'center' | 'right'>(settings.business_details.logo_position || 'left');
  const [bLogoSize, setBLogoSize] = useState<number>(settings.business_details.logo_size || 64);

  const [activeTheme, setActiveTheme] = useState(settings.theme);
  const [activeCurrency, setActiveCurrency] = useState(settings.currency);
  const [taxPct, setTaxPct] = useState(settings.tax_percentage);

  // Google Sheets state variables
  const [gsClientId, setGsClientId] = useState(settings.google_sheets_settings?.client_id || '');
  const [gsSpreadsheetId, setGsSpreadsheetId] = useState(settings.google_sheets_settings?.spreadsheet_id || '');

  // Meter rates constants
  const [elecCost, setElecCost] = useState(settings.utility_settings.electricity_unit_cost);
  const [waterCost, setWaterCost] = useState(settings.utility_settings.water_unit_cost);
  const [gasCost, setGasCost] = useState(settings.utility_settings.gas_unit_cost);

  const [elecMeter, setElecMeter] = useState(settings.utility_settings.electricity_meter_charge);
  const [waterMeter, setWaterMeter] = useState(settings.utility_settings.water_meter_charge);
  const [gasMeter, setGasMeter] = useState(settings.utility_settings.gas_meter_charge);

  const [defaultSvc, setDefaultSvc] = useState(settings.utility_settings.default_service_charge);

  const [notif, setNotif] = useState('');

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setBLogoUrl(reader.result);
          setBLogoType('image');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName || !bPhone || !bEmail) {
      alert("Name, Phone, and Email details are required.");
      return;
    }

    const updatedSettings: SystemSettings = {
      business_details: {
        name: bName,
        address: bAddress,
        phone: bPhone,
        email: bEmail,
        tax_number: bTaxNum,
        registration_number: bRegNum,
        logo_type: bLogoType,
        logo_url: bLogoUrl,
        logo_emoji: bLogoEmoji,
        logo_position: bLogoPosition,
        logo_size: bLogoSize
      },
      theme: activeTheme,
      currency: activeCurrency,
      tax_percentage: taxPct,
      utility_settings: {
        electricity_unit_cost: elecCost,
        water_unit_cost: waterCost,
        gas_unit_cost: gasCost,
        electricity_meter_charge: elecMeter,
        water_meter_charge: waterMeter,
        gas_meter_charge: gasMeter,
        default_service_charge: defaultSvc
      },
      google_sheets_settings: {
        client_id: gsClientId,
        spreadsheet_id: gsSpreadsheetId,
        is_connected: !!googleSheetsToken,
        last_synced_at: settings.google_sheets_settings?.last_synced_at
      }
    };

    onSave(updatedSettings);
    setNotif("All business details and pricing parameters updated successfully.");
    setTimeout(() => setNotif(''), 3500);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6" id="settings_root">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 border-b border-slate-100 gap-4" id="settings_header">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 font-sans">Settings</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Re-orient business details, configure global currencies, calibrate tax modules, and set default utilities price structures.</p>
        </div>

        {notif && (
          <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl px-4 py-2 text-xs font-semibold flex items-center gap-1.5 animate-pulse shadow">
            <CheckCircle2 size={14} className="text-emerald-600" />
            <span>{notif}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="settings_sections">
        
        {/* Left Hand: Corporate parameters */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6" id="settings_corporate">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Building size={18} className="text-indigo-650 text-indigo-600" />
            <h2 className="text-md font-bold text-slate-800">Corporate Branding & Coordinates</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
            <div>
              <label className="block text-slate-500 mb-1">Business Trading Name *</label>
              <input 
                type="text" required value={bName} onChange={(e) => setBName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Corporate Phone Contact *</label>
              <input 
                type="text" required value={bPhone} onChange={(e) => setBPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
            <div>
              <label className="block text-slate-500 mb-1">Primary Operations Email *</label>
              <input 
                type="email" required value={bEmail} onChange={(e) => setBEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Regulatory Registration Serial (Reg No.)</label>
              <input 
                type="text" value={bRegNum} onChange={(e) => setBRegNum(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
            <div className="sm:col-span-2">
              <label className="block text-slate-500 mb-1">Official Tax Registration Number (e.g. NTN)</label>
              <input 
                type="text" value={bTaxNum} onChange={(e) => setBTaxNum(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="text-xs font-semibold">
            <label className="block text-slate-500 mb-1">Physical Head Address / Outlet Site Location</label>
            <textarea 
              rows={2} value={bAddress} onChange={(e) => setBAddress(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800"
            />
          </div>

          {/* Business Logo Branding Settings Section */}
          <div className="border-t border-slate-100 pt-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Business Branding & Logo</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Settings Controls */}
              <div className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="block text-slate-500 mb-1">Logo Type Preference</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBLogoType('emoji')}
                      className={`py-1.5 px-3 rounded-lg border text-center transition cursor-pointer text-[10px] font-bold ${
                        bLogoType === 'emoji'
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Emoji / Text Branding
                    </button>
                    <button
                      type="button"
                      onClick={() => setBLogoType('image')}
                      className={`py-1.5 px-3 rounded-lg border text-center transition cursor-pointer text-[10px] font-bold ${
                        bLogoType === 'image'
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Upload Image Logo
                    </button>
                  </div>
                </div>

                {bLogoType === 'emoji' ? (
                  <div>
                    <label className="block text-slate-500 mb-1">Company Emblem Emoji / Letter</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={bLogoEmoji}
                      onChange={(e) => setBLogoEmoji(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-semibold text-slate-800"
                      placeholder="e.g. 🚀 or APEX"
                    />
                    <div className="flex flex-wrap items-center gap-1 mt-2">
                      <span className="text-[9px] text-slate-400 font-normal mr-1">Quick Picks:</span>
                      {['🚀', '🏢', '⚡', '💧', '💼', '🏪', '🛠️', '🌍', '🏠', '🔥'].map(em => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setBLogoEmoji(em)}
                          className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer transition text-xs ${
                            bLogoEmoji === em ? 'bg-indigo-100' : 'bg-slate-100 hover:bg-slate-200'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-slate-500 mb-1">Upload Brand Logo</label>
                    <div className="p-3 border border-dashed border-slate-200 bg-slate-50 rounded-xl space-y-2">
                      <div className="flex items-center gap-2">
                        <ImageIcon size={14} className="text-slate-400" />
                        <span className="text-[10px] text-slate-500">Attach PNG, JPG, or SVG</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="block w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-semibold file:bg-indigo-50 file:text-indigo-750 file:text-indigo-600 hover:file:bg-indigo-100 cursor-pointer"
                      />
                      {bLogoUrl && (
                        <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                          <span className="text-[9px] text-emerald-600 font-bold">✓ Active Logo Loaded</span>
                          <button
                            type="button"
                            onClick={() => setBLogoUrl('')}
                            className="text-rose-500 hover:text-rose-700 text-[10px] font-bold flex items-center gap-0.5 cursor-pointer uppercase"
                          >
                            <Trash2 size={11} /> Clear
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Logo alignment */}
                <div>
                  <label className="block text-slate-500 mb-1">Align Logo Placement</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'left', icon: AlignLeft, label: 'LEFT' },
                      { id: 'center', icon: AlignCenter, label: 'CENTER' },
                      { id: 'right', icon: AlignRight, label: 'RIGHT' }
                    ].map(alignment => {
                      const IconComp = alignment.icon;
                      const active = bLogoPosition === alignment.id;
                      return (
                        <button
                          key={alignment.id}
                          type="button"
                          onClick={() => setBLogoPosition(alignment.id as any)}
                          className={`py-1 px-1.5 rounded-lg border flex items-center justify-center gap-1.5 transition cursor-pointer text-[9px] font-bold ${
                            active
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <IconComp size={12} />
                          <span>{alignment.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Logo size slider */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-500">Logo Dimension Sizing</label>
                    <span className="font-mono text-indigo-600 font-bold bg-indigo-50 px-1.5 py-0.5 rounded text-[10px]">
                      {bLogoSize}px
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-400">32px</span>
                    <input
                      type="range"
                      min={32}
                      max={150}
                      step={4}
                      value={bLogoSize}
                      onChange={(e) => setBLogoSize(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 rounded-lg outline-none"
                    />
                    <span className="text-[10px] text-slate-400">150px</span>
                  </div>
                </div>

              </div>

              {/* Side preview card */}
              <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex flex-col justify-between min-h-[180px]">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Live Logo Header Preview</span>
                  <div className="border border-slate-150 bg-white p-4 rounded-lg mt-2 min-h-[100px] flex items-center justify-center">
                    <div className="w-full">
                      <div className={`flex w-full mb-3 ${
                        bLogoPosition === 'left' ? 'justify-start' :
                        bLogoPosition === 'center' ? 'justify-center' : 'justify-end'
                      }`}>
                        {bLogoType === 'emoji' ? (
                          <div 
                            className="rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shadow-xs transition"
                            style={{ 
                              width: `${bLogoSize}px`, 
                              height: `${bLogoSize}px`,
                              fontSize: `${Math.max(12, bLogoSize * 0.45)}px`
                            }}
                          >
                            {bLogoEmoji || '🚀'}
                          </div>
                        ) : (
                          <div 
                            className="bg-slate-55 border bg-slate-50 rounded flex items-center justify-center overflow-hidden transition"
                            style={{ 
                              width: `${bLogoSize}px`, 
                              height: `${bLogoSize}px`
                            }}
                          >
                            {bLogoUrl ? (
                              <img 
                                src={bLogoUrl} 
                                alt="preview branding logo" 
                                className="object-contain w-full h-full"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <span className="text-[9px] text-slate-400">No Image</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className={`text-slate-800 ${
                        bLogoPosition === 'left' ? 'text-left' :
                        bLogoPosition === 'center' ? 'text-center' : 'text-right'
                      }`}>
                        <div className="font-bold text-xs uppercase leading-tight truncate">{bName || "Enterprise Name"}</div>
                        <div className="text-[9px] text-slate-400 truncate mt-0.5">{bEmail || "operator@domain.pk"}</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-[9px] text-slate-400 mt-2">
                  Verify the alignment & proportions look correct for printing.
                </div>
              </div>

            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <span className="text-slate-400 font-mono">Inovicer Corporate Registry 2026</span>
            <button 
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs hover:shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={15} />
              <span>Save System Settings</span>
            </button>
          </div>
        </div>

        {/* Right Hand: Pricing matrices & Currencies */}
        <div className="lg:col-span-5 space-y-6" id="settings_preferences">
          
          {/* Section A: Currencies & Taxes */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <DollarSign size={18} className="text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-800">Currency & Taxation</h2>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-500 mb-1">Billing Currency</label>
                <select 
                  value={activeCurrency} onChange={(e) => setActiveCurrency(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none font-semibold text-slate-705"
                >
                  <option value="PKR">PKR (₨)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED (AED)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Default Tax Rate (%)</label>
                <div className="relative">
                  <input 
                    type="number" min="0" max="100" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl pl-3 pr-8 py-2 outline-none font-mono text-right"
                  />
                  <Percent size={14} className="absolute right-3 top-3 text-slate-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Section B: Google Sheets Live Sync Hub */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="google_sheets_live_sync">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <FileSpreadsheet size={18} className="text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-800">Google Sheets Sync Hub</h2>
            </div>

            <div className="space-y-4 text-xs font-semibold">
              <div className="p-3 bg-emerald-50/50 text-emerald-800 border border-emerald-100/50 rounded-xl space-y-1.5 font-normal leading-relaxed">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <Cloud size={14} className="text-emerald-600" />
                  <span>Real-Time Cloud Synchronization</span>
                </div>
                Connect your business directory and billing logs to Google Sheets with automated real-time backups.
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Google OAuth Client ID</label>
                <input 
                  type="text" 
                  value={gsClientId} 
                  onChange={(e) => setGsClientId(e.target.value)}
                  placeholder="e.g. 1234567-abcdef.apps.googleusercontent.com"
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800 font-mono"
                />
                <p className="text-[10px] text-slate-400 font-normal mt-1 leading-normal">
                  Create OAuth 2.0 Web Client credentials in Google Cloud Console with redirection to <strong className="text-indigo-650">{window.location.origin}</strong>.
                </p>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Google Spreadsheet ID</label>
                <input 
                  type="text" 
                  value={gsSpreadsheetId} 
                  onChange={(e) => setGsSpreadsheetId(e.target.value)}
                  placeholder="e.g. 1a2b3c4d5e6f7g8h9i0j..."
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl px-3 py-2 outline-none font-medium text-slate-800 font-mono"
                />
                <p className="text-[10px] text-slate-400 font-normal mt-1 leading-normal">
                  The long alphanumeric ID found in your Google Spreadsheet's URL bar.
                </p>
              </div>

              {/* Status Badge */}
              <div className="flex items-center justify-between py-2 border-t border-slate-100 mt-2">
                <span className="text-slate-500 text-[11px]">Sync Connection Status:</span>
                {googleSheetsToken ? (
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Connected
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-500 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-lg border border-slate-200">
                    Not Connected
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              {!googleSheetsToken ? (
                <button
                  type="button"
                  disabled={!gsClientId || !gsSpreadsheetId}
                  onClick={() => onConnectGoogleSheets(gsClientId, gsSpreadsheetId)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer text-xs"
                >
                  <Cloud size={15} />
                  <span>Connect Google Sheets Account</span>
                </button>
              ) : (
                <div className="space-y-2 mt-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={onPushSync}
                      className="py-2.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 font-bold border border-indigo-100 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer text-[11px]"
                    >
                      <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
                      <span>Push Local ⬆</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={onPullSync}
                      className="py-2.5 bg-sky-50 hover:bg-sky-100 disabled:opacity-50 text-sky-700 font-bold border border-sky-100 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer text-[11px]"
                    >
                      <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
                      <span>Pull Sheets ⬇</span>
                    </button>
                  </div>

                  {gsSpreadsheetId && (
                    <a
                      href={`https://docs.google.com/spreadsheets/d/${gsSpreadsheetId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 border border-slate-200 hover:border-slate-300 text-slate-600 font-medium text-[10px] rounded-xl flex items-center justify-center gap-1 transition"
                    >
                      <span>Open Connected Google Sheet</span>
                      <ExternalLink size={11} />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={onDisconnectGoogleSheets}
                    className="w-full py-2 text-rose-600 hover:bg-rose-50 font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer text-[10px] uppercase border border-rose-100 animate-slide-in"
                  >
                    <LogOut size={13} />
                    <span>Disconnect Google Sheets Integration</span>
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </form>
  );
}
