'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  Edit2,
  Eye,
  Plus,
  Save,
  Search,
  Trash2,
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
  RequestPagination,
  requestTableClass,
  RequestTagSelector,
  useLocalRequestRecords,
} from './RequestModuleShared';

const AVAILABLE_TAGS = [
  'Urgent Renewal',
  'Annual Contract',
  'High Value Client',
  'Discount Approved',
  'Auto-renew Enabled',
] as const;

interface RenewalRecord {
  id: string;
  Renewal_Id: string;
  Subscription_Id: string;
  Customer_Name: string;
  Plan_Name: string;
  RenewalDate: string;
  RenewalPeriod: string;
  RenewalAmount: string;
  TaxAmount: string;
  Payment_Status: 'Pending' | 'Paid';
  selectedTags: string[];
  notes: string;
}

const initialFormState = {
  Renewal_Id: '',
  Subscription_Id: '',
  Customer_Name: '',
  Plan_Name: '',
  RenewalDate: '',
  RenewalPeriod: '1 Year',
  RenewalAmount: '',
  TaxAmount: '',
  Payment_Status: 'Pending' as 'Pending' | 'Paid',
  selectedTags: [] as string[],
  notes: '',
};

export function RenewalScreen() {
  const { records, setRecords } = useLocalRequestRecords<RenewalRecord>('request-module-renewal');

  const [viewMode, setViewMode] = useState<'list' | 'create' | 'edit'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due' | 'renewed'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<RenewalRecord | null>(null);
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleOpenCreate = () => {
    setSelectedRecord(null);
    setFormData(initialFormState);
    setFormErrors({});
    setViewMode('create');
  };

  const handleOpenEdit = (rec: RenewalRecord) => {
    setSelectedRecord(rec);
    setFormData({
      Renewal_Id: rec.Renewal_Id,
      Subscription_Id: rec.Subscription_Id,
      Customer_Name: rec.Customer_Name,
      Plan_Name: rec.Plan_Name,
      RenewalDate: rec.RenewalDate,
      RenewalPeriod: rec.RenewalPeriod,
      RenewalAmount: rec.RenewalAmount,
      TaxAmount: rec.TaxAmount,
      Payment_Status: rec.Payment_Status,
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

  const toggleTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tag)
        ? prev.selectedTags.filter((t) => t !== tag)
        : [...prev.selectedTags, tag],
    }));
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!formData.Customer_Name.trim()) errors.Customer_Name = 'Customer name is required';
    if (!formData.RenewalDate) errors.RenewalDate = 'Renewal due date is required';
    if (!formData.RenewalAmount || parseFloat(formData.RenewalAmount) <= 0) {
      errors.RenewalAmount = 'Valid renewal amount is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: RenewalRecord = {
      id: viewMode === 'edit' && selectedRecord ? selectedRecord.id : String(Date.now()),
      Renewal_Id: formData.Renewal_Id.trim() || `RNW-${Date.now().toString().slice(-4)}`,
      Subscription_Id: formData.Subscription_Id.trim(),
      Customer_Name: formData.Customer_Name.trim(),
      Plan_Name: formData.Plan_Name.trim(),
      RenewalDate: formData.RenewalDate,
      RenewalPeriod: formData.RenewalPeriod,
      RenewalAmount: formData.RenewalAmount,
      TaxAmount: formData.TaxAmount || '0',
      Payment_Status: formData.Payment_Status,
      selectedTags: formData.selectedTags,
      notes: formData.notes,
    };

    if (viewMode === 'edit' && selectedRecord) {
      setRecords((prev) => prev.map((r) => (r.id === selectedRecord.id ? payload : r)));
      toast.success('Renewal schedule updated.');
    } else {
      setRecords((prev) => [payload, ...prev]);
      toast.success('Renewal scheduled.');
    }
    handleBackToList();
  };

  const handleDelete = () => {
    if (!selectedRecord) return;
    setRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
    setIsDeleteOpen(false);
    toast.success('Renewal record deleted.');
  };

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        rec.Customer_Name.toLowerCase().includes(q) ||
        rec.Plan_Name.toLowerCase().includes(q) ||
        rec.Renewal_Id.toLowerCase().includes(q);
      const isRenewed = rec.Payment_Status === 'Paid';
      const matchStatus =
        statusFilter === 'all' ? true : statusFilter === 'renewed' ? isRenewed : !isRenewed;
      return matchSearch && matchStatus;
    });
  }, [records, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage]);

  if (viewMode === 'create' || viewMode === 'edit') {
    const isEdit = viewMode === 'edit';
    return (
      <form onSubmit={handleSubmit} className="space-y-5 pb-10">
        <RequestModuleHeader
          title={
            isEdit
              ? `Edit Renewal: ${formData.Renewal_Id || 'Selected Contract'}`
              : 'Schedule Subscription Renewal'
          }
          subtitle="Set extension term, renewal due date, amount, and settlement status."
          breadcrumb={isEdit ? 'Edit Renewal' : 'New Renewal'}
          icon={CalendarClock}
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
                {isEdit ? 'Save Changes' : 'Save Schedule'}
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
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="Subscription_Id" className="text-xs font-semibold">
                    Existing Active Subscription
                  </Label>
                  <Input
                    id="Subscription_Id"
                    placeholder="e.g. SUB-001"
                    value={formData.Subscription_Id}
                    onChange={(e) => setFormData({ ...formData, Subscription_Id: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Customer_Name" className="text-xs font-semibold">
                    Customer / Tenant Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Customer_Name"
                    placeholder="Enter Customer Name"
                    value={formData.Customer_Name}
                    onChange={(e) => setFormData({ ...formData, Customer_Name: e.target.value })}
                    className={formErrors.Customer_Name ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Customer_Name && (
                    <p className="text-[11px] text-rose-500">{formErrors.Customer_Name}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Plan_Name" className="text-xs font-semibold">
                    Plan Specification
                  </Label>
                  <Input
                    id="Plan_Name"
                    placeholder="Plan Name"
                    value={formData.Plan_Name}
                    onChange={(e) => setFormData({ ...formData, Plan_Name: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Renewal Terms &amp; Financial Pricing
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="RenewalDate" className="text-xs font-semibold">
                    Renewal Due Date <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="RenewalDate"
                    type="date"
                    value={formData.RenewalDate}
                    onChange={(e) => setFormData({ ...formData, RenewalDate: e.target.value })}
                    className={formErrors.RenewalDate ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.RenewalDate && (
                    <p className="text-[11px] text-rose-500">{formErrors.RenewalDate}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="RenewalPeriod" className="text-xs font-semibold">
                    Extension Term
                  </Label>
                  <select
                    id="RenewalPeriod"
                    value={formData.RenewalPeriod}
                    onChange={(e) => setFormData({ ...formData, RenewalPeriod: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="1 Month">1 Month</option>
                    <option value="3 Months">3 Months</option>
                    <option value="6 Months">6 Months</option>
                    <option value="1 Year">1 Year</option>
                    <option value="2 Years">2 Years</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="RenewalAmount" className="text-xs font-semibold">
                    Renewal Amount ($) <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="RenewalAmount"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={formData.RenewalAmount}
                    onChange={(e) => setFormData({ ...formData, RenewalAmount: e.target.value })}
                    className={formErrors.RenewalAmount ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.RenewalAmount && (
                    <p className="text-[11px] text-rose-500">{formErrors.RenewalAmount}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="TaxAmount" className="text-xs font-semibold">
                    Tax Amount ($)
                  </Label>
                  <Input
                    id="TaxAmount"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={formData.TaxAmount}
                    onChange={(e) => setFormData({ ...formData, TaxAmount: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Payment_Status" className="text-xs font-semibold">
                    Settlement Status
                  </Label>
                  <select
                    id="Payment_Status"
                    value={formData.Payment_Status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        Payment_Status: e.target.value as 'Pending' | 'Paid',
                      })
                    }
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="Pending">Pending Invoice</option>
                    <option value="Paid">Paid / Settled</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Renewal Summary
                </h2>
              </CardHeader>
              <CardContent className="p-5 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-semibold text-slate-900 truncate max-w-[160px]">
                    {formData.Customer_Name || 'None'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Term:</span>
                  <span className="font-semibold text-slate-900">{formData.RenewalPeriod}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Due Date:</span>
                  <span className="font-semibold text-slate-900">
                    {formData.RenewalDate || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Total:</span>
                  <span className="font-bold text-[#6222cc] text-sm">
                    ${formData.RenewalAmount || '0.00'}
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
                  Renewal Notes
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <Textarea
                  placeholder="Renewal notice context, discount approval reference, or terms..."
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
        title="Renewals Management"
        subtitle="Track upcoming subscription expirations, schedule term renewals, and manage renewal requests."
        breadcrumb="Renewal"
        icon={CalendarClock}
        actions={
          <Button
            size="sm"
            className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
            onClick={handleOpenCreate}
          >
            <Plus className="h-4 w-4" />
            Schedule Renewal
          </Button>
        }
      />

      <div className={requestCardClass}>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6222cc]" />
            <Input
              placeholder="Search by customer, plan, or renewal ID..."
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
              setStatusFilter(e.target.value as 'all' | 'due' | 'renewed');
              setCurrentPage(1);
            }}
            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="due">Renewal Due</option>
            <option value="renewed">Renewed / Paid</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className={requestTableClass}>
            <thead>
              <tr>
                <th>Renewal ID</th>
                <th>Customer Tenant</th>
                <th>Plan</th>
                <th>Due Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    No renewal records found.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => {
                  const isRenewed = rec.Payment_Status === 'Paid';
                  return (
                    <tr key={rec.id} className="hover:bg-purple-50/30 transition-colors">
                      <td className="font-mono font-semibold text-[#6222cc]">{rec.Renewal_Id}</td>
                      <td className="font-semibold text-slate-900">{rec.Customer_Name}</td>
                      <td>
                        <Badge variant="outline" className="text-[11px]">
                          {rec.Plan_Name || '—'}
                        </Badge>
                      </td>
                      <td className="text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {rec.RenewalDate}
                        </span>
                      </td>
                      <td className="font-semibold text-slate-900">${rec.RenewalAmount}</td>
                      <td>
                        <Badge
                          className={
                            isRenewed
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]'
                              : 'bg-amber-50 text-amber-700 border-amber-200 text-[11px]'
                          }
                        >
                          {isRenewed ? 'RENEWED' : 'DUE'}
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
                            aria-label="Edit Renewal"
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
                            aria-label="Delete Renewal"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <RequestPagination
          totalRecords={filteredRecords.length}
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Renewal Schedule Details</DialogTitle>
            <DialogDescription>Details for schedule {selectedRecord?.Renewal_Id}</DialogDescription>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-3 py-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-900">{selectedRecord.Customer_Name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Plan:</span>
                <span>{selectedRecord.Plan_Name || '—'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Due Date:</span>
                <span className="font-medium text-slate-900">{selectedRecord.RenewalDate}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Term:</span>
                <span>{selectedRecord.RenewalPeriod}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Renewal Amount:</span>
                <span className="font-bold text-[#6222cc] text-sm">
                  ${selectedRecord.RenewalAmount}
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
        title="Delete Renewal Schedule"
        description="Are you sure you want to delete this renewal schedule record?"
      />
    </div>
  );
}
