'use client';

import React, { useState } from 'react';
import {
  ArrowLeftRight,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Pencil,
  Play,
  Plus,
  Search,
  Settings,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  exportPaymentGatewaysCsv,
  usePgConfigCreateMutation,
  usePgConfigDeleteMutation,
  usePgConfigListQuery,
  usePgConfigSearchQuery,
  usePgConfigUpdateMutation,
  usePgTestConnectionMutation,
  usePgTransactionsQuery,
  type PaymentGatewayConfigRecord,
} from '@/service/api/integrationPhase2Api';
import { useIntLogListQuery } from '@/service/api/integrationManagementApi';
import { HeaderTabItem, IntegrationPageHeader, StatusPill } from './IntegrationShared';

type GatewayMainTab = 'gateways' | 'transactions' | 'webhooks' | 'configuration' | 'logs';

const MAIN_TABS: HeaderTabItem<GatewayMainTab>[] = [
  { id: 'gateways', label: 'Gateways', icon: CreditCard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'configuration', label: 'Configuration', icon: Settings },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const GATEWAY_TYPES = ['Razorpay', 'Cashfree', 'PayU', 'Stripe', 'PayPal'];
const PAGE_SIZE = 10;

function extractError(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Request failed. Please try again.';
  const data = (err as { data?: unknown }).data;
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.Error === 'string') return obj.Error;
    if (typeof obj.detail === 'string') return obj.detail;
    const parts = Object.entries(obj).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`);
    if (parts.length) return parts.join(' | ');
  }
  return 'Request failed. Please try again.';
}

export function PaymentGatewaysScreen() {
  const [activeTab, setActiveTab] = useState<GatewayMainTab>('gateways');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentGatewayConfigRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaymentGatewayConfigRecord | null>(null);
  const [form, setForm] = useState({
    Display_Name: '',
    Gateway_Type: 'Razorpay',
    Mode: 'Test',
    Supported_Currency: 'INR',
    Test_Key_Id: '',
    Test_Key_Secret: '',
    Live_Key_Id: '',
    Live_Key_Secret: '',
    Webhook_Secret: '',
    Is_Enabled: false,
    Enable_Subscriptions: true,
    Enable_Addons: true,
    Enable_Invoices: true,
  });

  const hasSearch = search.trim().length > 0;
  const listQuery = usePgConfigListQuery({ page, page_size: PAGE_SIZE }, { skip: hasSearch });
  const searchQuery = usePgConfigSearchQuery({ search: search.trim(), page }, { skip: !hasSearch });
  const activeQuery = hasSearch ? searchQuery : listQuery;
  const gateways = activeQuery.data?.results ?? [];
  const totalGateways = activeQuery.data?.count ?? 0;

  const txQuery = usePgTransactionsQuery({ page, page_size: PAGE_SIZE }, { skip: activeTab !== 'transactions' });
  const logsQuery = useIntLogListQuery({ page, page_size: PAGE_SIZE }, { skip: activeTab !== 'logs' });

  const [createGateway, createState] = usePgConfigCreateMutation();
  const [updateGateway, updateState] = usePgConfigUpdateMutation();
  const [deleteGateway] = usePgConfigDeleteMutation();
  const [testConnection, testState] = usePgTestConnectionMutation();

  const openCreate = () => {
    setEditing(null);
    setForm({
      Display_Name: '',
      Gateway_Type: 'Razorpay',
      Mode: 'Test',
      Supported_Currency: 'INR',
      Test_Key_Id: '',
      Test_Key_Secret: '',
      Live_Key_Id: '',
      Live_Key_Secret: '',
      Webhook_Secret: '',
      Is_Enabled: false,
      Enable_Subscriptions: true,
      Enable_Addons: true,
      Enable_Invoices: true,
    });
    setPanelOpen(true);
  };

  const openEdit = (g: PaymentGatewayConfigRecord) => {
    setEditing(g);
    setForm({
      Display_Name: g.Display_Name || '',
      Gateway_Type: g.Gateway_Type || 'Razorpay',
      Mode: g.Mode || 'Test',
      Supported_Currency: g.Supported_Currency || 'INR',
      Test_Key_Id: g.Test_Key_Id || '',
      Test_Key_Secret: g.Test_Key_Secret || '',
      Live_Key_Id: g.Live_Key_Id || '',
      Live_Key_Secret: g.Live_Key_Secret || '',
      Webhook_Secret: g.Webhook_Secret || '',
      Is_Enabled: Boolean(g.Is_Enabled),
      Enable_Subscriptions: Boolean(g.Enable_Subscriptions),
      Enable_Addons: Boolean(g.Enable_Addons),
      Enable_Invoices: Boolean(g.Enable_Invoices),
    });
    setPanelOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        Display_Name: form.Display_Name.trim(),
        Test_Key_Id: form.Test_Key_Id.trim() || null,
        Test_Key_Secret: form.Test_Key_Secret.trim() || null,
        Live_Key_Id: form.Live_Key_Id.trim() || null,
        Live_Key_Secret: form.Live_Key_Secret.trim() || null,
        Webhook_Secret: form.Webhook_Secret.trim() || null,
      };
      if (editing) {
        await updateGateway({ id: editing.id, ...payload }).unwrap();
        toast.success(`Updated "${payload.Display_Name}".`);
      } else {
        await createGateway(payload).unwrap();
        toast.success(`Created "${payload.Display_Name}".`);
      }
      setPanelOpen(false);
      setEditing(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleTest = async (g: PaymentGatewayConfigRecord) => {
    try {
      await testConnection({ id: g.id }).unwrap();
      toast.success(`Connection test succeeded for "${g.Display_Name}".`);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={CreditCard}
        title="Payment Gateways"
        subtitle="Configure Razorpay, Cashfree, Stripe, PayU, and PayPal gateways."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={(t) => {
          setActiveTab(t);
          setPage(1);
        }}
      />

      {activeTab === 'gateways' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className={panelOpen ? 'lg:col-span-8 border-slate-200/90 shadow-xs' : 'lg:col-span-12 border-slate-200/90 shadow-xs'}>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <CardTitle className="text-base font-bold">Configured Gateways ({totalGateways})</CardTitle>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search gateways..." className="h-8 pl-8 w-44 text-xs" />
                </div>
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => exportPaymentGatewaysCsv()}>
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
                <Button size="sm" onClick={openCreate} className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs gap-1">
                  <Plus className="h-3.5 w-3.5" /> Add Gateway
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-2">ID</th>
                    <th className="py-2.5 px-2">Display Name</th>
                    <th className="py-2.5 px-2">Type</th>
                    <th className="py-2.5 px-2">Mode</th>
                    <th className="py-2.5 px-2">Currency</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeQuery.isFetching ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-500"><Loader2 className="h-4 w-4 animate-spin inline mr-2 text-[#6222cc]" />Loading...</td></tr>
                  ) : gateways.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-500">No payment gateways configured yet.</td></tr>
                  ) : gateways.map((g) => (
                    <tr key={g.id}>
                      <td className="py-2.5 px-2 font-semibold text-[#6222cc]">{g.Gateway_Id}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900">{g.Display_Name}</td>
                      <td className="py-2.5 px-2">{g.Gateway_Type}</td>
                      <td className="py-2.5 px-2"><StatusPill active={g.Mode === 'Live'} activeLabel="Live" inactiveLabel="Test" /></td>
                      <td className="py-2.5 px-2">{g.Supported_Currency}</td>
                      <td className="py-2.5 px-2 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => handleTest(g)} disabled={testState.isLoading} title="Test connection" className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer">
                            <Play className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => openEdit(g)} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(g)} className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {panelOpen && (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
              <div className="flex items-center justify-between bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
                <h2 className="text-sm font-bold text-slate-900">{editing ? 'Edit Gateway' : 'Add Gateway'}</h2>
                <button type="button" onClick={() => setPanelOpen(false)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleSave} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Display Name *</Label>
                    <Input required value={form.Display_Name} onChange={(e) => setForm((f) => ({ ...f, Display_Name: e.target.value }))} className="h-9 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Gateway Type</Label>
                      <select value={form.Gateway_Type} onChange={(e) => setForm((f) => ({ ...f, Gateway_Type: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                        {GATEWAY_TYPES.map((gt) => <option key={gt} value={gt}>{gt}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Mode</Label>
                      <select value={form.Mode} onChange={(e) => setForm((f) => ({ ...f, Mode: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                        <option value="Test">Test</option>
                        <option value="Live">Live</option>
                      </select>
                    </div>
                  </div>
                  {form.Mode === 'Test' ? (
                    <>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Test Key ID</Label>
                        <Input value={form.Test_Key_Id} onChange={(e) => setForm((f) => ({ ...f, Test_Key_Id: e.target.value }))} className="h-9 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Test Key Secret</Label>
                        <Input type="password" value={form.Test_Key_Secret} onChange={(e) => setForm((f) => ({ ...f, Test_Key_Secret: e.target.value }))} className="h-9 text-xs" />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Live Key ID</Label>
                        <Input value={form.Live_Key_Id} onChange={(e) => setForm((f) => ({ ...f, Live_Key_Id: e.target.value }))} className="h-9 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Live Key Secret</Label>
                        <Input type="password" value={form.Live_Key_Secret} onChange={(e) => setForm((f) => ({ ...f, Live_Key_Secret: e.target.value }))} className="h-9 text-xs" />
                      </div>
                    </>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Currency</Label>
                      <Input value={form.Supported_Currency} onChange={(e) => setForm((f) => ({ ...f, Supported_Currency: e.target.value.toUpperCase() }))} placeholder="INR" className="h-9 text-xs" />
                    </div>
                    <label className="flex items-center gap-2 self-end pb-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={form.Is_Enabled} onChange={(e) => setForm((f) => ({ ...f, Is_Enabled: e.target.checked }))} className="size-4 accent-[#6222cc]" />
                      Enable Gateway
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-700">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={form.Enable_Subscriptions} onChange={(e) => setForm((f) => ({ ...f, Enable_Subscriptions: e.target.checked }))} className="size-3.5 accent-[#6222cc]" />
                      Subscriptions
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={form.Enable_Addons} onChange={(e) => setForm((f) => ({ ...f, Enable_Addons: e.target.checked }))} className="size-3.5 accent-[#6222cc]" />
                      Add-ons
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={form.Enable_Invoices} onChange={(e) => setForm((f) => ({ ...f, Enable_Invoices: e.target.checked }))} className="size-3.5 accent-[#6222cc]" />
                      Invoices
                    </label>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Webhook Secret</Label>
                    <Input type="password" value={form.Webhook_Secret} onChange={(e) => setForm((f) => ({ ...f, Webhook_Secret: e.target.value }))} className="h-9 text-xs" />
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="outline" size="sm" onClick={() => setPanelOpen(false)}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={createState.isLoading || updateState.isLoading} className="bg-[#6222cc] hover:bg-[#521bb0] text-white">Save</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'transactions' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader><CardTitle className="text-base font-bold">Gateway Transactions</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {(txQuery.data?.results ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No gateway transactions recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Transaction ID</th>
                    <th className="px-3 py-2.5">Reference</th>
                    <th className="px-3 py-2.5">Mode</th>
                    <th className="px-3 py-2.5">Amount</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(txQuery.data?.results ?? []).map((tx, idx) => (
                    <tr key={String(tx.id ?? tx.Transaction_Id ?? idx)} className="hover:bg-purple-50/30">
                      <td className="px-3 py-2.5 font-mono font-medium text-[#6222cc]">{String(tx.Transaction_Id || tx.id || '—')}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-600">{String(tx.Payment_Reference || tx.Gateway_Order_Id || '—')}</td>
                      <td className="px-3 py-2.5 text-slate-600">{String(tx.Payment_Mode || '—')}</td>
                      <td className="px-3 py-2.5 font-semibold text-slate-800">{String(tx.Currency_Code || 'INR')} {String(tx.Amount_Paid ?? tx.Total_Amount ?? 0)}</td>
                      <td className="px-3 py-2.5"><StatusPill active={String(tx.Payment_Status).toLowerCase() === 'paid' || String(tx.Payment_Status).toLowerCase() === 'success'} activeLabel={String(tx.Payment_Status || 'Success')} inactiveLabel={String(tx.Payment_Status || 'Pending')} /></td>
                      <td className="px-3 py-2.5 text-slate-500">{tx.Created_Date ? String(tx.Created_Date).slice(0, 10) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {(activeTab === 'webhooks' || activeTab === 'configuration') && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader><CardTitle className="text-base font-bold">{activeTab === 'webhooks' ? 'Webhook Settings' : 'Gateway Configuration'}</CardTitle></CardHeader>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {gateways.length === 0 ? (
              <p className="py-6 text-center text-slate-500">No payment gateways configured yet.</p>
            ) : gateways.map((g) => (
              <div key={g.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{g.Display_Name} ({g.Gateway_Type})</p>
                  <p className="text-slate-500">Mode: {g.Mode} · Currency: {g.Supported_Currency}</p>
                </div>
                <StatusPill active={Boolean(g.Webhook_Secret)} activeLabel="Secret Configured" inactiveLabel="No Secret" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader><CardTitle className="text-base font-bold">Integration Logs</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-2">Time</th>
                  <th className="py-2 px-2">Integration</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(logsQuery.data?.results ?? []).length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">No logs yet.</td></tr>
                ) : (logsQuery.data?.results ?? []).map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">{l.Created_Date ? new Date(l.Created_Date).toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 font-semibold">{l.Integration_Name || '—'}</td>
                    <td className="py-2.5 px-2">{l.Log_Type}</td>
                    <td className="py-2.5 px-2"><StatusPill active={l.Status === 'Success'} activeLabel="Success" inactiveLabel={l.Status} /></td>
                    <td className="py-2.5 px-2 text-slate-600">{l.Message || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteGateway(deleteTarget.id).unwrap();
            toast.success(`Deleted "${deleteTarget.Display_Name}".`);
          } catch (err) {
            toast.error(extractError(err));
          } finally {
            setDeleteTarget(null);
          }
        }}
        title="Delete Payment Gateway"
        description={`Are you sure you want to delete "${deleteTarget?.Display_Name}"?`}
      />
    </div>
  );
}
