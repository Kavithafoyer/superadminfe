'use client';

import React, { useState } from 'react';
import {
  BarChart2,
  CheckCircle2,
  Copy,
  FileText,
  Layers,
  LayoutGrid,
  Mail,
  Megaphone,
  MessageCircle,
  MoreVertical,
  Pencil,
  Plus,
  Send,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  StatusPill,
  ToggleSwitch,
} from './IntegrationShared';
import {
  CommCampaignItem,
  CommTemplateItem,
  EmailMessageItem,
  INITIAL_COMM_CAMPAIGNS,
  INITIAL_COMM_TEMPLATES,
  INITIAL_EMAIL_MESSAGES,
  INITIAL_INTEGRATION_LOGS,
  INITIAL_WHATSAPP_MESSAGES,
  WhatsAppMessageItem,
} from './integrationData';

type CommMainTab =
  | 'overview'
  | 'whatsapp'
  | 'email'
  | 'templates'
  | 'campaigns'
  | 'logs'
  | 'settings';

const MAIN_TABS: HeaderTabItem<CommMainTab>[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'logs', label: 'Logs', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function WhatsAppEmailScreen() {
  const [activeTab, setActiveTab] = useState<CommMainTab>('overview');
  const [whatsappMessages, setWhatsappMessages] = useState<WhatsAppMessageItem[]>(
    INITIAL_WHATSAPP_MESSAGES
  );
  const [emailMessages, setEmailMessages] = useState<EmailMessageItem[]>(
    INITIAL_EMAIL_MESSAGES
  );
  const [templates, setTemplates] = useState<CommTemplateItem[]>(
    INITIAL_COMM_TEMPLATES
  );
  const [campaigns, setCampaigns] = useState<CommCampaignItem[]>(
    INITIAL_COMM_CAMPAIGNS
  );

  const [sendChannel, setSendChannel] = useState<'WhatsApp' | 'Email' | null>(null);
  const [sendTo, setSendTo] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendBody, setSendBody] = useState('');

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplChannel, setTplChannel] = useState<'WhatsApp' | 'Email'>('WhatsApp');
  const [tplCategory, setTplCategory] =
    useState<CommTemplateItem['category']>('Support');
  const [tplContent, setTplContent] = useState('');

  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [cmpName, setCmpName] = useState('');
  const [cmpChannel, setCmpChannel] = useState<'WhatsApp' | 'Email'>('Email');
  const [cmpAudience, setCmpAudience] = useState('500');

  const [waNumber, setWaNumber] = useState('+91 98765 43210');
  const [waBusiness, setWaBusiness] = useState('Pegatto');
  const [smtpFrom, setSmtpFrom] = useState('support@foyertech.com');
  const [smtpReplyTo, setSmtpReplyTo] = useState('support@foyertech.com');
  const [autoFallbackEmail, setAutoFallbackEmail] = useState(true);

  const copyValue = async (label: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      toast.success(`${label} copied to clipboard`);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendTo.trim() || !sendBody.trim()) {
      toast.error('Recipient and message content are required.');
      return;
    }
    const nowLabel = '07 Dec 2026 04:15 PM';
    if (sendChannel === 'WhatsApp') {
      setWhatsappMessages((prev) => [
        {
          id: `wa-${Date.now()}`,
          to: sendTo.trim(),
          message: sendBody.trim(),
          type: 'Notification',
          status: 'Delivered',
          sentOn: nowLabel,
        },
        ...prev,
      ]);
      toast.success(`WhatsApp message sent to ${sendTo.trim()}`);
    } else if (sendChannel === 'Email') {
      setEmailMessages((prev) => [
        {
          id: `em-${Date.now()}`,
          to: sendTo.trim(),
          subject: sendSubject.trim() || 'Pegatto Notification',
          type: 'Notification',
          status: 'Delivered',
          sentOn: nowLabel,
        },
        ...prev,
      ]);
      toast.success(`Email sent to ${sendTo.trim()}`);
    }
    setSendChannel(null);
    setSendTo('');
    setSendSubject('');
    setSendBody('');
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplContent.trim()) {
      toast.error('Template Name and Content are required.');
      return;
    }
    setTemplates((prev) => [
      {
        id: `tpl-${Date.now()}`,
        name: tplName.trim(),
        channel: tplChannel,
        category: tplCategory,
        status: 'Active',
        content: tplContent.trim(),
      },
      ...prev,
    ]);
    setTemplateModalOpen(false);
    setTplName('');
    setTplContent('');
    toast.success(`Template "${tplName.trim()}" created.`);
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpName.trim()) {
      toast.error('Campaign Name is required.');
      return;
    }
    setCampaigns((prev) => [
      {
        id: `cmp-${Date.now()}`,
        name: cmpName.trim(),
        channel: cmpChannel,
        audience: Number(cmpAudience) || 100,
        scheduledOrSentOn: '07 Dec 2026 04:30 PM',
        status: 'Scheduled',
      },
      ...prev,
    ]);
    setCampaignModalOpen(false);
    setCmpName('');
    toast.success(`Campaign "${cmpName.trim()}" scheduled.`);
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={Mail}
        title="WhatsApp & Email"
        subtitle="Manage WhatsApp and Email communication, templates and campaigns."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Top Two Cards */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* WhatsApp Card */}
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <BrandAvatar brandKey="whatsapp" size="sm" />
                    <CardTitle className="text-base font-bold text-slate-900">
                      WhatsApp (Cloud API)
                    </CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill active activeLabel="Connected" />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('whatsapp')}
                      className="h-7 text-xs border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
                    >
                      <Pencil className="h-3 w-3 mr-1" />
                      Manage
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span>
                      Phone Number :{' '}
                      <strong className="text-slate-900">{waNumber}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue('Phone Number', waNumber)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Copy Phone Number"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>
                      Business Name :{' '}
                      <strong className="text-slate-900">{waBusiness}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue('Business Name', waBusiness)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Copy Business Name"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSendChannel('WhatsApp')}
                    className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                  >
                    <Send className="h-3.5 w-3.5 mr-1.5" />
                    Send Message
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCmpChannel('WhatsApp');
                      setCampaignModalOpen(true);
                    }}
                    className="h-8 text-xs"
                  >
                    <Megaphone className="h-3.5 w-3.5 mr-1.5" />
                    Create Campaign
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab('templates')}
                    className="h-8 text-xs"
                  >
                    <Layers className="h-3.5 w-3.5 mr-1.5" />
                    Message Templates
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab('logs')}
                    className="h-8 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Logs
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-2.5">
                <div className="rounded-lg bg-purple-50/70 px-3 py-1.5 text-xs font-bold text-slate-900">
                  Recent WhatsApp Messages
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">To</th>
                        <th className="py-2 px-2">Message</th>
                        <th className="py-2 px-2">Type</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2">Sent On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {whatsappMessages.slice(0, 4).map((msg, idx) => (
                        <tr key={msg.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-2 font-medium text-slate-800 whitespace-nowrap">
                            {msg.to}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600 truncate max-w-[160px]">
                            {msg.message}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">{msg.type}</td>
                          <td className="py-2.5 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border',
                                msg.status === 'Delivered'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-sky-50 text-sky-700 border-sky-200'
                              )}
                            >
                              {msg.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                            {msg.sentOn}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Email Card */}
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <BrandAvatar brandKey="smtp" size="sm" />
                    <CardTitle className="text-base font-bold text-slate-900">
                      Email (SMTP - GoDaddy)
                    </CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill active activeLabel="Connected" />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('email')}
                      className="h-7 text-xs border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
                    >
                      <Pencil className="h-3 w-3 mr-1" />
                      Manage
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span>
                      From Email :{' '}
                      <strong className="text-slate-900">{smtpFrom}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue('From Email', smtpFrom)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Copy From Email"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>
                      Reply To :{' '}
                      <strong className="text-slate-900">{smtpReplyTo}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue('Reply To', smtpReplyTo)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Copy Reply To"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSendChannel('Email')}
                    className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                  >
                    <Send className="h-3.5 w-3.5 mr-1.5" />
                    Send Email
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCmpChannel('Email');
                      setCampaignModalOpen(true);
                    }}
                    className="h-8 text-xs"
                  >
                    <Megaphone className="h-3.5 w-3.5 mr-1.5" />
                    Create Campaign
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab('templates')}
                    className="h-8 text-xs"
                  >
                    <Layers className="h-3.5 w-3.5 mr-1.5" />
                    Email Templates
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab('logs')}
                    className="h-8 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Logs
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-2.5">
                <div className="rounded-lg bg-purple-50/70 px-3 py-1.5 text-xs font-bold text-slate-900">
                  Recent Email Messages
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">To</th>
                        <th className="py-2 px-2">Subject</th>
                        <th className="py-2 px-2">Type</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2">Sent On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {emailMessages.slice(0, 4).map((msg, idx) => (
                        <tr key={msg.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-2 font-medium text-slate-800 whitespace-nowrap">
                            {msg.to}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600 truncate max-w-[160px]">
                            {msg.subject}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">{msg.type}</td>
                          <td className="py-2.5 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border',
                                msg.status === 'Delivered'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-sky-50 text-sky-700 border-sky-200'
                              )}
                            >
                              {msg.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                            {msg.sentOn}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Two Cards: Message Templates & Campaigns */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Message Templates */}
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-base font-bold text-slate-900">
                  Message Templates (WhatsApp &amp; Email)
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setTemplateModalOpen(true)}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create Template
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">Template Name</th>
                        <th className="py-2 px-2">Channel</th>
                        <th className="py-2 px-2">Category</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {templates.map((tpl, idx) => (
                        <tr key={tpl.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900">
                            {tpl.name}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                              <BrandAvatar
                                brandKey={tpl.channel === 'WhatsApp' ? 'whatsapp' : 'smtp'}
                                size="sm"
                              />
                              {tpl.channel}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">{tpl.category}</td>
                          <td className="py-2.5 px-2">
                            <StatusPill
                              active={tpl.status === 'Active'}
                              activeLabel="Active"
                              inactiveLabel={tpl.status}
                            />
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5 text-slate-500">
                              <button
                                type="button"
                                onClick={() => toast.info(`Editing template: ${tpl.name}`)}
                                className="p-1 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Edit ${tpl.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => copyValue(tpl.name, tpl.content)}
                                className="p-1 hover:text-slate-800 cursor-pointer"
                                aria-label={`Copy ${tpl.name}`}
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <MoreVertical className="h-3.5 w-3.5" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Campaigns */}
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-base font-bold text-slate-900">
                  Campaigns
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCampaignModalOpen(true)}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create Campaign
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">Campaign Name</th>
                        <th className="py-2 px-2">Channel</th>
                        <th className="py-2 px-2">Audience</th>
                        <th className="py-2 px-2">Scheduled / Sent On</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {campaigns.map((cmp, idx) => (
                        <tr key={cmp.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900">
                            {cmp.name}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                              <BrandAvatar
                                brandKey={cmp.channel === 'WhatsApp' ? 'whatsapp' : 'smtp'}
                                size="sm"
                              />
                              {cmp.channel}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 font-medium text-slate-700">
                            {cmp.audience.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                            {cmp.scheduledOrSentOn}
                          </td>
                          <td className="py-2.5 px-2">
                            <StatusPill
                              active={cmp.status === 'Completed'}
                              activeLabel="Completed"
                              inactiveLabel={cmp.status}
                            />
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5 text-slate-500">
                              <button
                                type="button"
                                onClick={() =>
                                  toast.info(`${cmp.name}: ${cmp.audience} recipients reached.`)
                                }
                                className="p-1 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Stats for ${cmp.name}`}
                              >
                                <BarChart2 className="h-3.5 w-3.5" />
                              </button>
                              <MoreVertical className="h-3.5 w-3.5" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {(activeTab === 'whatsapp' || activeTab === 'email') && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">
              {activeTab === 'whatsapp'
                ? 'WhatsApp (Cloud API) Message History'
                : 'Email (SMTP - GoDaddy) Message History'}
            </CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                setSendChannel(activeTab === 'whatsapp' ? 'WhatsApp' : 'Email')
              }
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Send className="h-3.5 w-3.5 mr-1.5" />
              {activeTab === 'whatsapp' ? 'Send Message' : 'Send Email'}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Recipient</th>
                    <th className="py-2.5 px-3">
                      {activeTab === 'whatsapp' ? 'Message' : 'Subject'}
                    </th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Sent On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeTab === 'whatsapp'
                    ? whatsappMessages.map((m) => (
                        <tr key={m.id}>
                          <td className="py-3 px-3 font-medium text-slate-900">{m.to}</td>
                          <td className="py-3 px-3 text-slate-600">{m.message}</td>
                          <td className="py-3 px-3 text-slate-600">{m.type}</td>
                          <td className="py-3 px-3">
                            <StatusPill active activeLabel={m.status} />
                          </td>
                          <td className="py-3 px-3 text-slate-500">{m.sentOn}</td>
                        </tr>
                      ))
                    : emailMessages.map((m) => (
                        <tr key={m.id}>
                          <td className="py-3 px-3 font-medium text-slate-900">{m.to}</td>
                          <td className="py-3 px-3 text-slate-600">{m.subject}</td>
                          <td className="py-3 px-3 text-slate-600">{m.type}</td>
                          <td className="py-3 px-3">
                            <StatusPill active activeLabel={m.status} />
                          </td>
                          <td className="py-3 px-3 text-slate-500">{m.sentOn}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'templates' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">
              All Message Templates ({templates.length})
            </CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() => setTemplateModalOpen(true)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Create Template
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Template Name</th>
                    <th className="py-2.5 px-3">Channel</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Content</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {templates.map((tpl) => (
                    <tr key={tpl.id}>
                      <td className="py-3 px-3 font-semibold text-slate-900">{tpl.name}</td>
                      <td className="py-3 px-3">{tpl.channel}</td>
                      <td className="py-3 px-3">{tpl.category}</td>
                      <td className="py-3 px-3 text-slate-600">{tpl.content}</td>
                      <td className="py-3 px-3">
                        <StatusPill active={tpl.status === 'Active'} activeLabel="Active" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'campaigns' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">
              All Campaigns ({campaigns.length})
            </CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() => setCampaignModalOpen(true)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Create Campaign
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Campaign Name</th>
                    <th className="py-2.5 px-3">Channel</th>
                    <th className="py-2.5 px-3">Audience</th>
                    <th className="py-2.5 px-3">Scheduled / Sent On</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campaigns.map((cmp) => (
                    <tr key={cmp.id}>
                      <td className="py-3 px-3 font-semibold text-slate-900">{cmp.name}</td>
                      <td className="py-3 px-3">{cmp.channel}</td>
                      <td className="py-3 px-3">{cmp.audience.toLocaleString()}</td>
                      <td className="py-3 px-3 text-slate-500">{cmp.scheduledOrSentOn}</td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={cmp.status === 'Completed'}
                          activeLabel="Completed"
                          inactiveLabel={cmp.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Communication Delivery Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Channel</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_INTEGRATION_LOGS.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-3 text-slate-500">{log.timestamp}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{log.source}</td>
                      <td className="py-3 px-3">{log.action}</td>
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

      {activeTab === 'settings' && (
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              WhatsApp &amp; Email Channel Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">WhatsApp Phone Number</Label>
                <Input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Business Display Name</Label>
                <Input value={waBusiness} onChange={(e) => setWaBusiness(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">SMTP From Email</Label>
                <Input value={smtpFrom} onChange={(e) => setSmtpFrom(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">SMTP Reply-To Email</Label>
                <Input value={smtpReplyTo} onChange={(e) => setSmtpReplyTo(e.target.value)} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Fallback to Email if WhatsApp Undelivered
                </div>
                <div className="text-[11px] text-slate-500">
                  Automatically send an email notification when WhatsApp delivery fails.
                </div>
              </div>
              <ToggleSwitch
                checked={autoFallbackEmail}
                onChange={setAutoFallbackEmail}
                ariaLabel="Fallback to Email"
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => toast.success('Channel settings saved.')}
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Save Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Send Message / Email Modal */}
      <Dialog open={sendChannel !== null} onOpenChange={() => setSendChannel(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Send {sendChannel === 'WhatsApp' ? 'WhatsApp Message' : 'Email'}
            </DialogTitle>
            <DialogDescription>
              Dispatch a direct {sendChannel} notification from Pegatto.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {sendChannel === 'WhatsApp' ? 'Phone Number *' : 'Recipient Email *'}
              </Label>
              <Input
                value={sendTo}
                onChange={(e) => setSendTo(e.target.value)}
                placeholder={
                  sendChannel === 'WhatsApp' ? '+91 98765 43210' : 'user@company.com'
                }
              />
            </div>
            {sendChannel === 'Email' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Subject</Label>
                <Input
                  value={sendSubject}
                  onChange={(e) => setSendSubject(e.target.value)}
                  placeholder="Enter email subject"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Message *</Label>
              <Textarea
                rows={3}
                value={sendBody}
                onChange={(e) => setSendBody(e.target.value)}
                placeholder="Write your message..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSendChannel(null)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Send
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Template Modal */}
      <Dialog open={templateModalOpen} onOpenChange={setTemplateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Message Template</DialogTitle>
            <DialogDescription>
              Add a reusable WhatsApp or Email template.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTemplate} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Template Name *</Label>
              <Input
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="e.g. Subscription Renewal Alert"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Channel</Label>
                <select
                  value={tplChannel}
                  onChange={(e) =>
                    setTplChannel(e.target.value as 'WhatsApp' | 'Email')
                  }
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Email">Email</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Category</Label>
                <select
                  value={tplCategory}
                  onChange={(e) =>
                    setTplCategory(e.target.value as CommTemplateItem['category'])
                  }
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="Support">Support</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Service">Service</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Content *</Label>
              <Textarea
                rows={3}
                value={tplContent}
                onChange={(e) => setTplContent(e.target.value)}
                placeholder="Hi {{1}}, your subscription..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTemplateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Create Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Campaign Modal */}
      <Dialog open={campaignModalOpen} onOpenChange={setCampaignModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Campaign</DialogTitle>
            <DialogDescription>
              Schedule a WhatsApp or Email broadcast campaign.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCampaign} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Campaign Name *</Label>
              <Input
                value={cmpName}
                onChange={(e) => setCmpName(e.target.value)}
                placeholder="e.g. Q1 Feature Announcement"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Channel</Label>
                <select
                  value={cmpChannel}
                  onChange={(e) =>
                    setCmpChannel(e.target.value as 'WhatsApp' | 'Email')
                  }
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="Email">Email</option>
                  <option value="WhatsApp">WhatsApp</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Audience Size</Label>
                <Input
                  type="number"
                  min={1}
                  value={cmpAudience}
                  onChange={(e) => setCmpAudience(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCampaignModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Create Campaign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
