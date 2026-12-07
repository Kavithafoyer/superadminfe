'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Webhook,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  BrandAvatar,
  HeaderTabItem,
  IntegrationPageHeader,
  SecretInput,
  StatusPill,
  ToggleSwitch,
} from './IntegrationShared';
import {
  GatewayMode,
  INITIAL_GATEWAY_TRANSACTIONS,
  INITIAL_GATEWAY_WEBHOOKS,
  INITIAL_INTEGRATION_LOGS,
  INITIAL_PAYMENT_GATEWAYS,
  PaymentGatewayItem,
} from './integrationData';

type GatewayMainTab = 'gateways' | 'transactions' | 'webhooks' | 'configuration' | 'logs';
type GatewayConfigTab = 'general' | 'payment-methods' | 'webhook' | 'advanced';

const MAIN_TABS: HeaderTabItem<GatewayMainTab>[] = [
  { id: 'gateways', label: 'Gateways', icon: CreditCard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'configuration', label: 'Configuration', icon: Settings },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const CONFIG_SUB_TABS: Array<{ id: GatewayConfigTab; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'payment-methods', label: 'Payment Methods' },
  { id: 'webhook', label: 'Webhook' },
  { id: 'advanced', label: 'Advanced' },
];

const CURRENCIES = ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)'];
const GATEWAY_TYPES = ['Razorpay', 'Cashfree', 'PayU', 'Stripe', 'PayPal'];
const ALL_PAYMENT_METHODS = ['Cards', 'UPI', 'NetBanking', 'Wallets', 'EMI', 'Apple Pay', 'Google Pay', 'ACH'];

export function PaymentGatewaysScreen() {
  const [activeTab, setActiveTab] = useState<GatewayMainTab>('gateways');
  const [configSubTab, setConfigSubTab] = useState<GatewayConfigTab>('general');
  const [gateways, setGateways] = useState<PaymentGatewayItem[]>(INITIAL_PAYMENT_GATEWAYS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_PAYMENT_GATEWAYS[0].id);
  const [draft, setDraft] = useState<PaymentGatewayItem>(INITIAL_PAYMENT_GATEWAYS[0]);
  const [testing, setTesting] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newGatewayName, setNewGatewayName] = useState('');
  const [newGatewayType, setNewGatewayType] = useState('Razorpay');
  const [newGatewayKeyId, setNewGatewayKeyId] = useState('');
  const [newGatewayKeySecret, setNewGatewayKeySecret] = useState('');

  const [globalCurrency, setGlobalCurrency] = useState('INR (₹)');
  const [globalAutoRetry, setGlobalAutoRetry] = useState(true);
  const [globalStrictWebhook, setGlobalStrictWebhook] = useState(true);

  const selectedGateway = gateways.find((g) => g.id === selectedId) ?? gateways[0];

  useEffect(() => {
    if (selectedGateway) {
      setDraft(selectedGateway);
    }
  }, [selectedGateway]);

  const handleToggleGateway = (id: string, nextEnabled: boolean) => {
    setGateways((prev) =>
      prev.map((gw) => (gw.id === id ? { ...gw, enabled: nextEnabled } : gw))
    );
    const target = gateways.find((g) => g.id === id);
    toast.success(
      `${target?.name ?? 'Gateway'} ${nextEnabled ? 'enabled' : 'disabled'}.`
    );
  };

  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.displayName.trim() || !draft.keyId.trim() || !draft.keySecret.trim()) {
      toast.error('Display Name, Key ID, and Key Secret are required.');
      return;
    }
    setGateways((prev) =>
      prev.map((gw) =>
        gw.id === draft.id
          ? { ...draft, name: draft.displayName.trim() }
          : gw
      )
    );
    toast.success(`${draft.displayName} configuration saved.`);
  };

  const handleCancelDraft = () => {
    setDraft(selectedGateway);
    toast.info('Unsaved changes discarded.');
  };

  const handleTestConnection = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.success(
        `${draft.displayName} (${draft.mode === 'test' ? 'Sandbox' : 'Live'}) connection verified successfully.`
      );
    }, 550);
  };

  const handleAddGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGatewayName.trim() || !newGatewayKeyId.trim() || !newGatewayKeySecret.trim()) {
      toast.error('Please fill in Gateway Name, Key ID, and Key Secret.');
      return;
    }
    const id = `gw-${Date.now()}`;
    const created: PaymentGatewayItem = {
      id,
      name: newGatewayName.trim(),
      subtitle: 'Cards, UPI, NetBanking',
      brandKey: newGatewayType.toLowerCase(),
      enabled: true,
      displayName: newGatewayName.trim(),
      gatewayType: newGatewayType,
      keyId: newGatewayKeyId.trim(),
      keySecret: newGatewayKeySecret.trim(),
      mode: 'test',
      supportedCurrency: 'INR (₹)',
      description: `Accept payments via ${newGatewayName.trim()}.`,
      enableForSubscriptions: true,
      enableForAddons: true,
      enableForInvoices: true,
      webhookSecret: 'whsec_generated_key',
      webhookUrl: `https://app.pegatto.in/api/webhooks/${newGatewayType.toLowerCase()}`,
      supportedMethods: ['Cards', 'UPI'],
      autoCapture: true,
      retryFailedPayments: true,
      timeoutSeconds: 30,
    };
    setGateways((prev) => [...prev, created]);
    setSelectedId(id);
    setAddModalOpen(false);
    setNewGatewayName('');
    setNewGatewayKeyId('');
    setNewGatewayKeySecret('');
    toast.success(`${created.name} added to configured gateways.`);
  };

  const toggleMethod = (method: string) => {
    setDraft((prev) => {
      const exists = prev.supportedMethods.includes(method);
      return {
        ...prev,
        supportedMethods: exists
          ? prev.supportedMethods.filter((m) => m !== method)
          : [...prev.supportedMethods, method],
      };
    });
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={CreditCard}
        title="Payment Gateways"
        subtitle="Integrate and manage payment gateways to receive online payments for subscriptions, addons and services."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'gateways' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Configured Gateways */}
          <Card className="lg:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base font-bold text-slate-900">
                Configured Gateways ({gateways.length})
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(true)}
                className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 hover:text-[#521bb0]"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Gateway
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {gateways.map((gw) => {
                const isSelected = gw.id === selectedGateway.id;
                return (
                  <div
                    key={gw.id}
                    onClick={() => setSelectedId(gw.id)}
                    className={cn(
                      'relative flex items-center justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition-all',
                      isSelected
                        ? 'border-[#6222cc]/40 bg-purple-50/50 shadow-xs'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    )}
                  >
                    {isSelected && (
                      <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#6222cc]" />
                    )}
                    <div className="flex items-center gap-3 min-w-0">
                      <BrandAvatar brandKey={gw.brandKey} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {gw.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {gw.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <StatusPill active={gw.enabled} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(gw.id);
                          setConfigSubTab('general');
                        }}
                        aria-label={`Edit ${gw.name}`}
                        className="p-1 text-slate-500 hover:text-[#6222cc] rounded-md hover:bg-white transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <ToggleSwitch
                        checked={gw.enabled}
                        onChange={(checked) => handleToggleGateway(gw.id, checked)}
                        ariaLabel={`Toggle ${gw.name}`}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Right Panel: Selected Gateway Configuration */}
          <Card className="lg:col-span-7 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
              <div className="flex items-center gap-3">
                <BrandAvatar brandKey={draft.brandKey} />
                <CardTitle className="text-base font-bold text-slate-900">
                  {draft.displayName || draft.name} - Configuration
                </CardTitle>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusPill active={draft.enabled} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
                >
                  {testing ? (
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Test Connection
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {/* Sub-tabs */}
              <div className="flex items-center gap-6 border-b border-slate-200 mb-5 overflow-x-auto">
                {CONFIG_SUB_TABS.map((tab) => {
                  const active = configSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setConfigSubTab(tab.id)}
                      className={cn(
                        'pb-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer',
                        active
                          ? 'border-[#6222cc] text-[#6222cc]'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSaveChanges} className="space-y-4">
                {configSubTab === 'general' && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Display Name <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                          value={draft.displayName}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, displayName: e.target.value }))
                          }
                          placeholder="Enter display name"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Gateway Type
                        </Label>
                        <select
                          value={draft.gatewayType}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, gatewayType: e.target.value }))
                          }
                          className="h-9 w-full rounded-md border border-input bg-slate-50 px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
                        >
                          {GATEWAY_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Key ID <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                          value={draft.keyId}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, keyId: e.target.value }))
                          }
                          placeholder="rzp_test_..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Key Secret <span className="text-rose-500">*</span>
                        </Label>
                        <SecretInput
                          value={draft.keySecret}
                          onChange={(val) =>
                            setDraft((prev) => ({ ...prev, keySecret: val }))
                          }
                          placeholder="Enter secret key"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Mode <span className="text-rose-500">*</span>
                        </Label>
                        <div className="flex items-center gap-5 pt-1.5">
                          {(
                            [
                              { value: 'test', label: 'Test (Sandbox)' },
                              { value: 'live', label: 'Live (Production)' },
                            ] as Array<{ value: GatewayMode; label: string }>
                          ).map((option) => (
                            <label
                              key={option.value}
                              className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              <input
                                type="radio"
                                name="gatewayMode"
                                value={option.value}
                                checked={draft.mode === option.value}
                                onChange={() =>
                                  setDraft((prev) => ({ ...prev, mode: option.value }))
                                }
                                className="h-4 w-4 accent-[#6222cc]"
                              />
                              <span>{option.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Supported Currency <span className="text-rose-500">*</span>
                        </Label>
                        <select
                          value={draft.supportedCurrency}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              supportedCurrency: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
                        >
                          {CURRENCIES.map((cur) => (
                            <option key={cur} value={cur}>
                              {cur}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Description (Optional)
                      </Label>
                      <Textarea
                        rows={2}
                        value={draft.description}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, description: e.target.value }))
                        }
                        placeholder="Describe supported payment methods and usage"
                      />
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <Checkbox
                          checked={draft.enableForSubscriptions}
                          onCheckedChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              enableForSubscriptions: Boolean(checked),
                            }))
                          }
                        />
                        <span>Enable for Subscriptions</span>
                      </label>
                      <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <Checkbox
                          checked={draft.enableForAddons}
                          onCheckedChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              enableForAddons: Boolean(checked),
                            }))
                          }
                        />
                        <span>Enable for Add-ons / Extensions</span>
                      </label>
                      <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <Checkbox
                          checked={draft.enableForInvoices}
                          onCheckedChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              enableForInvoices: Boolean(checked),
                            }))
                          }
                        />
                        <span>Enable for Invoices / One-time Payments</span>
                      </label>
                    </div>
                  </>
                )}

                {configSubTab === 'payment-methods' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500">
                      Select the payment instruments customers can use through {draft.displayName}.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {ALL_PAYMENT_METHODS.map((method) => {
                        const checked = draft.supportedMethods.includes(method);
                        return (
                          <label
                            key={method}
                            className={cn(
                              'flex items-center gap-2.5 rounded-lg border p-3 text-xs font-medium cursor-pointer transition-colors',
                              checked
                                ? 'border-[#6222cc]/40 bg-purple-50/40 text-slate-900'
                                : 'border-slate-200 bg-white text-slate-600'
                            )}
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleMethod(method)}
                            />
                            <span>{method}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {configSubTab === 'webhook' && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Webhook Callback URL
                      </Label>
                      <Input
                        value={draft.webhookUrl}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, webhookUrl: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Webhook Signing Secret
                      </Label>
                      <SecretInput
                        value={draft.webhookSecret}
                        onChange={(val) =>
                          setDraft((prev) => ({ ...prev, webhookSecret: val }))
                        }
                        showCopy
                        copyLabel="Webhook Secret"
                      />
                    </div>
                  </div>
                )}

                {configSubTab === 'advanced' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                      <div>
                        <div className="text-xs font-semibold text-slate-800">
                          Auto-Capture Authorized Payments
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Automatically settle authorized payments without manual review.
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={draft.autoCapture}
                        onChange={(val) =>
                          setDraft((prev) => ({ ...prev, autoCapture: val }))
                        }
                        ariaLabel="Auto-Capture Authorized Payments"
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                      <div>
                        <div className="text-xs font-semibold text-slate-800">
                          Retry Failed Subscription Charges
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Schedule automatic dunning retries for failed recurring payments.
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={draft.retryFailedPayments}
                        onChange={(val) =>
                          setDraft((prev) => ({ ...prev, retryFailedPayments: val }))
                        }
                        ariaLabel="Retry Failed Subscription Charges"
                      />
                    </div>
                    <div className="space-y-1.5 max-w-xs">
                      <Label className="text-xs font-semibold text-slate-700">
                        API Request Timeout (seconds)
                      </Label>
                      <Input
                        type="number"
                        min={5}
                        max={120}
                        value={draft.timeoutSeconds}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            timeoutSeconds: Number(e.target.value) || 30,
                          }))
                        }
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <Button type="button" variant="outline" onClick={handleCancelDraft}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'transactions' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Recent Gateway Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Transaction ID</th>
                    <th className="py-2.5 px-3">Gateway</th>
                    <th className="py-2.5 px-3">Tenant</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_GATEWAY_TRANSACTIONS.map((txn) => (
                    <tr key={txn.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-semibold text-slate-900">{txn.id}</td>
                      <td className="py-3 px-3 text-slate-700">{txn.gateway}</td>
                      <td className="py-3 px-3 text-slate-700">{txn.tenant}</td>
                      <td className="py-3 px-3 text-slate-600">{txn.method}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{txn.amount}</td>
                      <td className="py-3 px-3">
                        <span
                          className={cn(
                            'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border',
                            txn.status === 'Captured'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : txn.status === 'Pending'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                          )}
                        >
                          {txn.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">{txn.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'webhooks' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Webhook Deliveries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Event ID</th>
                    <th className="py-2.5 px-3">Gateway</th>
                    <th className="py-2.5 px-3">Event Type</th>
                    <th className="py-2.5 px-3">Endpoint</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Last Attempt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_GATEWAY_WEBHOOKS.map((wh) => (
                    <tr key={wh.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-semibold text-slate-900">{wh.id}</td>
                      <td className="py-3 px-3 text-slate-700">{wh.source}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#6222cc]">{wh.event}</td>
                      <td className="py-3 px-3 text-slate-600 truncate max-w-xs">{wh.endpoint}</td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={wh.status === 'Delivered'}
                          activeLabel="Delivered"
                          inactiveLabel={wh.status}
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-500">{wh.lastAttempt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'configuration' && (
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Global Payment Gateway Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Default Settlement Currency
              </Label>
              <select
                value={globalCurrency}
                onChange={(e) => setGlobalCurrency(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Automatic Failover Routing
                </div>
                <div className="text-[11px] text-slate-500">
                  Route checkout to secondary enabled gateway if primary experiences downtime.
                </div>
              </div>
              <ToggleSwitch
                checked={globalAutoRetry}
                onChange={setGlobalAutoRetry}
                ariaLabel="Automatic Failover Routing"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Strict Webhook Signature Verification
                </div>
                <div className="text-[11px] text-slate-500">
                  Reject callbacks that fail HMAC signature validation.
                </div>
              </div>
              <ToggleSwitch
                checked={globalStrictWebhook}
                onChange={setGlobalStrictWebhook}
                ariaLabel="Strict Webhook Signature Verification"
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => toast.success('Global gateway configuration saved.')}
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Save Global Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Gateway Activity &amp; Audit Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Source</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_INTEGRATION_LOGS.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{log.timestamp}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{log.source}</td>
                      <td className="py-3 px-3 text-slate-700">{log.action}</td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={log.status === 'Success'}
                          activeLabel="Success"
                          inactiveLabel={log.status}
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-600">{log.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Gateway Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Payment Gateway</DialogTitle>
            <DialogDescription>
              Configure a new payment gateway provider for subscription and invoice collection.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddGateway} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Display Name *</Label>
              <Input
                value={newGatewayName}
                onChange={(e) => setNewGatewayName(e.target.value)}
                placeholder="e.g. Razorpay Production"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Gateway Type</Label>
              <select
                value={newGatewayType}
                onChange={(e) => setNewGatewayType(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                {GATEWAY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Key ID *</Label>
              <Input
                value={newGatewayKeyId}
                onChange={(e) => setNewGatewayKeyId(e.target.value)}
                placeholder="Enter Key ID"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Key Secret *</Label>
              <SecretInput
                value={newGatewayKeySecret}
                onChange={setNewGatewayKeySecret}
                placeholder="Enter Key Secret"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Gateway
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
