'use client';

import React, { useMemo, useState } from 'react';
import {
  Clock,
  CreditCard,
  Edit2,
  Eye,
  FilePlus2,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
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
  requestCardClass,
  RequestModuleHeader,
  RequestModuleTabs,
  RequestPagination,
  requestTableClass,
  RequestTagSelector,
  useLocalRequestRecords,
} from './RequestModuleShared';

const AVAILABLE_TAGS = [
  'Urgent',
  'Enterprise Expansion',
  'Mid-cycle Addon',
  'Volume Tier',
  'Annual Prorated',
] as const;

interface AdditionalLicenceRecord {
  id: string;
  Licensereqid: string;
  Subscription_Id: string;
  Customername: string;
  Planname: string;
  Requestedusers: number;
  UserPerAmount: number;
  UserTotalAmount: number;
  RequestDate: string;
  Currency_code: string;
  Status: 'Pending' | 'Paid';
  selectedTags: string[];
  notes: string;
}

const initialFormState = {
  Licensereqid: '',
  Subscription_Id: '',
  Customername: '',
  Planname: '',
  Requestedusers: '',
  UserPerAmount: '',
  UserTotalAmount: '',
  RequestDate: '',
  Currency_code: 'USD',
  Status: 'Pending' as 'Pending' | 'Paid',
  selectedTags: [] as string[],
  notes: '',
};

export function AdditionalLicenceScreen() {
  const { records, setRecords } = useLocalRequestRecords<AdditionalLicenceRecord>(
    'request-module-additional-licence',
  );

  const [viewMode, setViewMode] = useState<'list' | 'create' | 'edit'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AdditionalLicenceRecord | null>(null);
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const summary = useMemo(() => {
    const paid = records.filter((r) => r.Status === 'Paid');
    const pending = records.filter((r) => r.Status === 'Pending');
    const additionalSeats = paid.reduce((sum, r) => sum + Number(r.Requestedusers || 0), 0);
    const pendingSeats = pending.reduce((sum, r) => sum + Number(r.Requestedusers || 0), 0);
    const totalSeats = records.reduce((sum, r) => sum + Number(r.Requestedusers || 0), 0);
    return {
      totalRequests: records.length,
      additionalSeats,
      totalSeats,
      pendingCount: pending.length,
      pendingSeats,
    };
  }, [records]);

  const handleOpenCreate = () => {
    setSelectedRecord(null);
    setFormData(initialFormState);
    setFormErrors({});
    setViewMode('create');
  };

  const handleOpenEdit = (rec: AdditionalLicenceRecord) => {
    setSelectedRecord(rec);
    setFormData({
      Licensereqid: rec.Licensereqid,
      Subscription_Id: rec.Subscription_Id,
      Customername: rec.Customername,
      Planname: rec.Planname,
      Requestedusers: String(rec.Requestedusers),
      UserPerAmount: String(rec.UserPerAmount),
      UserTotalAmount: String(rec.UserTotalAmount),
      RequestDate: rec.RequestDate,
      Currency_code: rec.Currency_code,
      Status: rec.Status,
      selectedTags: rec.selectedTags,
      notes: rec.notes,
    });
    setFormErrors({});
    setViewMode('edit');
  };

  const handleBackToList = () => {
    setViewMode('list');
    setFormErrors({});
  };

  const handleUsersChange = (users: string) => {
    const rate = Number(formData.UserPerAmount) || 0;
    const count = Number(users) || 0;
    setFormData((prev) => ({
      ...prev,
      Requestedusers: users,
      UserTotalAmount: count > 0 && rate > 0 ? String(count * rate) : '',
    }));
  };

  const handleRateChange = (rate: string) => {
    const r = Number(rate) || 0;
    const count = Number(formData.Requestedusers) || 0;
    setFormData((prev) => ({
      ...prev,
      UserPerAmount: rate,
      UserTotalAmount: count > 0 && r > 0 ? String(count * r) : '',
    }));
  };

  const toggleTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tag)
        ? prev.selectedTags.filter((t) => t !== tag)
        : [...prev.selectedTags, tag],
    }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.Customername.trim()) errs.Customername = 'Customer name is required';
    if (!formData.Planname.trim()) errs.Planname = 'Plan name is required';
    if (!formData.Requestedusers || Number(formData.Requestedusers) <= 0) {
      errs.Requestedusers = 'Please specify valid user count';
    }
    if (!formData.UserPerAmount || Number(formData.UserPerAmount) <= 0) {
      errs.UserPerAmount = 'Rate per user is required';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const users = Number(formData.Requestedusers);
    const rate = Number(formData.UserPerAmount);
    const total = Number(formData.UserTotalAmount) || users * rate;

    const payload: AdditionalLicenceRecord = {
      id: viewMode === 'edit' && selectedRecord ? selectedRecord.id : String(Date.now()),
      Licensereqid: formData.Licensereqid.trim() || `LIC-${Date.now().toString().slice(-6)}`,
      Subscription_Id: formData.Subscription_Id.trim(),
      Customername: formData.Customername.trim(),
      Planname: formData.Planname.trim(),
      Requestedusers: users,
      UserPerAmount: rate,
      UserTotalAmount: total,
      RequestDate: formData.RequestDate || new Date().toISOString().split('T')[0],
      Currency_code: formData.Currency_code,
      Status: formData.Status,
      selectedTags: formData.selectedTags,
      notes: formData.notes,
    };

    if (viewMode === 'edit' && selectedRecord) {
      setRecords((prev) => prev.map((r) => (r.id === selectedRecord.id ? payload : r)));
      toast.success('Licence request updated.');
    } else {
      setRecords((prev) => [payload, ...prev]);
      toast.success('Licence request saved.');
    }
    handleBackToList();
  };

  const handleDelete = () => {
    if (!selectedRecord) return;
    setRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
    setIsDeleteOpen(false);
    toast.success('Licence request deleted.');
  };

  const filteredList = useMemo(() => {
    return records.filter((rec) => {
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        rec.Customername.toLowerCase().includes(q) ||
        rec.Planname.toLowerCase().includes(q) ||
        rec.Licensereqid.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'all' || rec.Status.toLowerCase() === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [records, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / itemsPerPage));
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, currentPage]);

  if (viewMode === 'create' || viewMode === 'edit') {
    const isEdit = viewMode === 'edit';
    return (
      <form onSubmit={handleSubmit} className="space-y-5 pb-10">
        <RequestModuleHeader
          title={
            isEdit
              ? `Edit Licence: ${formData.Licensereqid || 'Selected Request'}`
              : 'Request Additional User Licences'
          }
          subtitle="Specify additional user seats, pricing per seat, and justification notes."
          breadcrumb={isEdit ? 'Edit Additional Licence' : 'New Additional Licence'}
          icon={FilePlus2}
          onBack={handleBackToList}
          actions={
            <>
              <Button type="button" variant="outline" size="sm" onClick={handleBackToList}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              >
                <Save className="h-4 w-4" />
                {isEdit ? 'Save Changes' : 'Save Request'}
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Link Active Subscription &amp; Tenant
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="Subscription_Id" className="text-xs font-semibold">
                    Subscription ID
                  </Label>
                  <Input
                    id="Subscription_Id"
                    placeholder="e.g. SUB-001"
                    value={formData.Subscription_Id}
                    onChange={(e) => setFormData({ ...formData, Subscription_Id: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Licensereqid" className="text-xs font-semibold">
                    Request ID
                  </Label>
                  <Input
                    id="Licensereqid"
                    placeholder="Auto-generated if blank"
                    value={formData.Licensereqid}
                    onChange={(e) => setFormData({ ...formData, Licensereqid: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Customername" className="text-xs font-semibold">
                    Customer / Tenant Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Customername"
                    placeholder="Enter customer name..."
                    value={formData.Customername}
                    onChange={(e) => setFormData({ ...formData, Customername: e.target.value })}
                    className={formErrors.Customername ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Customername && (
                    <span className="text-[11px] text-rose-500">{formErrors.Customername}</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Planname" className="text-xs font-semibold">
                    Plan Specification <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Planname"
                    placeholder="Enter plan name..."
                    value={formData.Planname}
                    onChange={(e) => setFormData({ ...formData, Planname: e.target.value })}
                    className={formErrors.Planname ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Planname && (
                    <span className="text-[11px] text-rose-500">{formErrors.Planname}</span>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Licence Quota &amp; Commercial Breakdown
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="Requestedusers" className="text-xs font-semibold">
                    Additional Seats <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Requestedusers"
                    type="number"
                    min={1}
                    placeholder="e.g. 5"
                    value={formData.Requestedusers}
                    onChange={(e) => handleUsersChange(e.target.value)}
                    className={formErrors.Requestedusers ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Requestedusers && (
                    <span className="text-[11px] text-rose-500">{formErrors.Requestedusers}</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="UserPerAmount" className="text-xs font-semibold">
                    Rate Per Seat <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="UserPerAmount"
                    type="number"
                    min={1}
                    placeholder="e.g. 15"
                    value={formData.UserPerAmount}
                    onChange={(e) => handleRateChange(e.target.value)}
                    className={formErrors.UserPerAmount ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.UserPerAmount && (
                    <span className="text-[11px] text-rose-500">{formErrors.UserPerAmount}</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="UserTotalAmount" className="text-xs font-semibold">
                    Total Amount
                  </Label>
                  <Input
                    id="UserTotalAmount"
                    type="number"
                    placeholder="Auto-calculated"
                    value={formData.UserTotalAmount}
                    onChange={(e) => setFormData({ ...formData, UserTotalAmount: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="RequestDate" className="text-xs font-semibold">
                    Request Date
                  </Label>
                  <Input
                    id="RequestDate"
                    type="date"
                    value={formData.RequestDate}
                    onChange={(e) => setFormData({ ...formData, RequestDate: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Currency_code" className="text-xs font-semibold">
                    Currency
                  </Label>
                  <select
                    id="Currency_code"
                    value={formData.Currency_code}
                    onChange={(e) => setFormData({ ...formData, Currency_code: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Status" className="text-xs font-semibold">
                    Status
                  </Label>
                  <select
                    id="Status"
                    value={formData.Status}
                    onChange={(e) =>
                      setFormData({ ...formData, Status: e.target.value as 'Pending' | 'Paid' })
                    }
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Request Summary
                </h2>
              </CardHeader>
              <CardContent className="p-5 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Tenant:</span>
                  <span className="font-semibold text-slate-900 truncate max-w-[160px]">
                    {formData.Customername || 'Not Specified'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Seats Added:</span>
                  <span className="font-semibold text-slate-900">
                    {formData.Requestedusers || '0'} Users
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Rate Per Seat:</span>
                  <span className="font-semibold text-slate-900">
                    {formData.Currency_code} {formData.UserPerAmount || '0'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Total Billable:</span>
                  <span className="font-bold text-[#6222cc] text-sm">
                    {formData.Currency_code} {formData.UserTotalAmount || '0'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Tags Selector
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <RequestTagSelector
                  tags={AVAILABLE_TAGS}
                  selected={formData.selectedTags}
                  onToggle={toggleTag}
                />
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Justification Notes
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <Textarea
                  placeholder="Seat quota expansion justification or enterprise approval reference..."
                  rows={3}
                  className="text-xs"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <RequestModuleHeader
        title="Additional Licence Requests"
        subtitle="Manage mid-cycle tenant user seat extensions, prorated additions, and licence provisioning."
        breadcrumb="Additional Licence"
        icon={FilePlus2}
        actions={
          <Button
            size="sm"
            className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
            onClick={handleOpenCreate}
          >
            <Plus className="h-4 w-4" />
            Request Additional Licences
          </Button>
        }
      />

      <RequestModuleTabs active="additional-licence" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-purple-100 bg-purple-50/80 p-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#6222cc]">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 leading-tight">{summary.totalRequests}</div>
            <div className="text-[11px] font-medium text-slate-600">Total Requests</div>
          </div>
        </div>
        <div className="rounded-2xl border border-sky-100 bg-sky-50/80 p-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white shadow-2xs flex items-center justify-center text-sky-600">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 leading-tight">{summary.additionalSeats}</div>
            <div className="text-[11px] font-medium text-slate-600">Paid Seats Added</div>
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white shadow-2xs flex items-center justify-center text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 leading-tight">{summary.totalSeats}</div>
            <div className="text-[11px] font-medium text-slate-600">Total Requested Seats</div>
          </div>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/80 p-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white shadow-2xs flex items-center justify-center text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 leading-tight">
              {summary.pendingCount}
              {summary.pendingSeats > 0 && (
                <span className="ml-1 text-[11px] font-medium text-slate-600">
                  ({summary.pendingSeats} seats)
                </span>
              )}
            </div>
            <div className="text-[11px] font-medium text-slate-600">Pending Requests</div>
          </div>
        </div>
      </div>

      <div className={requestCardClass}>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6222cc]" />
            <Input
              placeholder="Search by customer, plan, or request ID..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8 text-xs h-9"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'paid' | 'pending');
              setCurrentPage(1);
            }}
            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Active / Paid</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className={requestTableClass}>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Customer Tenant</th>
                <th>Plan</th>
                <th>Added Seats</th>
                <th>Amount</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    No additional licence requests found.
                  </td>
                </tr>
              ) : (
                paginatedList.map((rec) => (
                  <tr key={rec.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="font-mono font-semibold text-[#6222cc]">{rec.Licensereqid}</td>
                    <td className="font-semibold text-slate-900">{rec.Customername}</td>
                    <td>
                      <Badge variant="outline" className="text-[11px]">
                        {rec.Planname}
                      </Badge>
                    </td>
                    <td className="font-medium text-slate-800">+{rec.Requestedusers} Seats</td>
                    <td className="font-semibold text-emerald-700">
                      {rec.Currency_code} {rec.UserTotalAmount}
                    </td>
                    <td>
                      <Badge
                        className={
                          rec.Status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]'
                            : 'bg-amber-50 text-amber-700 border-amber-200 text-[11px]'
                        }
                      >
                        {rec.Status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedRecord(rec);
                            setIsViewOpen(true);
                          }}
                          className="h-8 w-8 text-slate-500 hover:text-[#6222cc]"
                          aria-label="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(rec)}
                          className="h-8 w-8 text-slate-500 hover:text-[#6222cc]"
                          aria-label="Edit Request"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedRecord(rec);
                            setIsDeleteOpen(true);
                          }}
                          className="h-8 w-8 text-slate-500 hover:text-rose-600"
                          aria-label="Delete Request"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <RequestPagination
          totalRecords={filteredList.length}
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Licence Request Details</DialogTitle>
            <DialogDescription>Details for request {selectedRecord?.Licensereqid}</DialogDescription>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-3 py-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-900">{selectedRecord.Customername}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Plan:</span>
                <span>{selectedRecord.Planname}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Users Added:</span>
                <span className="font-bold text-slate-900">+{selectedRecord.Requestedusers} Seats</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Rate:</span>
                <span>
                  {selectedRecord.Currency_code} {selectedRecord.UserPerAmount} / seat
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Total Billable:</span>
                <span className="font-bold text-[#6222cc] text-sm">
                  {selectedRecord.Currency_code} {selectedRecord.UserTotalAmount}
                </span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleDelete}
        title="Delete Licence Request"
        description="Are you sure you want to delete this additional licence request?"
      />
    </div>
  );
}
