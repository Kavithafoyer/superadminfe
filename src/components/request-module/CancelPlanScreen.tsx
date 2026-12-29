'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Eye,
  Plus,
  Save,
  Search,
  Trash2,
  UserMinus,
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
  'Non-payment',
  'Competitor Switch',
  'Downsizing',
  'Product Fit',
  'Churn Risk',
  'Executive Escalation',
] as const;

interface CancelPlanRecord {
  id: string;
  Customer_Name: string;
  Domain_Name: string;
  Plan_Name: string;
  Noofusers: number;
  ExpireDate: string;
  EffectiveCancelDate: string;
  Reason: string;
  Status: string;
  selectedTags: string[];
  notes: string;
}

const initialFormState = {
  Customer_Name: '',
  Domain_Name: '',
  Plan_Name: '',
  Noofusers: '',
  ExpireDate: '',
  EffectiveCancelDate: '',
  Reason: '',
  selectedTags: [] as string[],
  notes: '',
};

export function CancelPlanScreen() {
  const { records, setRecords } = useLocalRequestRecords<CancelPlanRecord>(
    'request-module-cancel-plan',
  );

  const [viewMode, setViewMode] = useState<'list' | 'create'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<CancelPlanRecord | null>(null);
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleOpenCreate = () => {
    setSelectedRecord(null);
    setFormData(initialFormState);
    setFormErrors({});
    setViewMode('create');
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
    if (!formData.Domain_Name.trim()) errors.Domain_Name = 'Domain name is required';
    if (!formData.Plan_Name.trim()) errors.Plan_Name = 'Plan name is required';
    if (!formData.Noofusers || parseInt(formData.Noofusers, 10) <= 0) {
      errors.Noofusers = 'User count is required';
    }
    if (!formData.ExpireDate) errors.ExpireDate = 'Expiry date is required';
    if (!formData.EffectiveCancelDate) {
      errors.EffectiveCancelDate = 'Effective cancel date is required';
    }
    if (!formData.Reason.trim()) errors.Reason = 'Cancellation reason is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: CancelPlanRecord = {
      id: String(Date.now()),
      Customer_Name: formData.Customer_Name.trim(),
      Domain_Name: formData.Domain_Name.trim(),
      Plan_Name: formData.Plan_Name.trim(),
      Noofusers: parseInt(formData.Noofusers, 10) || 1,
      ExpireDate: formData.ExpireDate,
      EffectiveCancelDate: formData.EffectiveCancelDate,
      Reason: formData.Reason.trim(),
      Status: 'Pending Termination',
      selectedTags: formData.selectedTags,
      notes: formData.notes,
    };

    setRecords((prev) => [payload, ...prev]);
    toast.success('Cancellation request submitted.');
    handleBackToList();
  };

  const handleDelete = () => {
    if (!selectedRecord) return;
    setRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
    setIsDeleteOpen(false);
    toast.success('Cancellation record deleted.');
  };

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const q = searchTerm.trim().toLowerCase();
      return (
        !q ||
        rec.Customer_Name.toLowerCase().includes(q) ||
        rec.Domain_Name.toLowerCase().includes(q) ||
        rec.Plan_Name.toLowerCase().includes(q)
      );
    });
  }, [records, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage]);

  if (viewMode === 'create') {
    return (
      <form onSubmit={handleSubmit} className="space-y-5 pb-10">
        <RequestModuleHeader
          title="Submit Subscription Cancellation Request"
          subtitle="Record tenant domain details, cancellation dates, churn reasons, and retention notes."
          breadcrumb="New Cancellation Request"
          icon={UserMinus}
          onBack={handleBackToList}
          actions={
            <>
              <Button type="button" variant="outline" size="sm" onClick={handleBackToList}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-rose-600 hover:bg-rose-700 text-white gap-1.5"
              >
                <Save className="h-4 w-4" />
                Confirm Cancellation
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Tenant &amp; Domain Specifications
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="Customer_Name" className="text-xs font-semibold">
                    Customer / Tenant Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Customer_Name"
                    placeholder="Customer Name"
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
                  <Label htmlFor="Domain_Name" className="text-xs font-semibold">
                    Domain Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Domain_Name"
                    placeholder="e.g. client.crmfarm.app"
                    value={formData.Domain_Name}
                    onChange={(e) => setFormData({ ...formData, Domain_Name: e.target.value })}
                    className={formErrors.Domain_Name ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Domain_Name && (
                    <p className="text-[11px] text-rose-500">{formErrors.Domain_Name}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Plan_Name" className="text-xs font-semibold">
                    Plan Specification <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Plan_Name"
                    placeholder="Plan Name"
                    value={formData.Plan_Name}
                    onChange={(e) => setFormData({ ...formData, Plan_Name: e.target.value })}
                    className={formErrors.Plan_Name ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Plan_Name && (
                    <p className="text-[11px] text-rose-500">{formErrors.Plan_Name}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Noofusers" className="text-xs font-semibold">
                    Seats Impacted <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Noofusers"
                    type="number"
                    min={1}
                    placeholder="e.g. 10"
                    value={formData.Noofusers}
                    onChange={(e) => setFormData({ ...formData, Noofusers: e.target.value })}
                    className={formErrors.Noofusers ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Noofusers && (
                    <p className="text-[11px] text-rose-500">{formErrors.Noofusers}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Cancellation Dates &amp; Churn Reason
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="ExpireDate" className="text-xs font-semibold">
                    Expiry Date <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="ExpireDate"
                    type="date"
                    value={formData.ExpireDate}
                    onChange={(e) => setFormData({ ...formData, ExpireDate: e.target.value })}
                    className={formErrors.ExpireDate ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.ExpireDate && (
                    <p className="text-[11px] text-rose-500">{formErrors.ExpireDate}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="EffectiveCancelDate" className="text-xs font-semibold">
                    Effective Cancel Date <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="EffectiveCancelDate"
                    type="date"
                    value={formData.EffectiveCancelDate}
                    onChange={(e) =>
                      setFormData({ ...formData, EffectiveCancelDate: e.target.value })
                    }
                    className={formErrors.EffectiveCancelDate ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.EffectiveCancelDate && (
                    <p className="text-[11px] text-rose-500">{formErrors.EffectiveCancelDate}</p>
                  )}
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="Reason" className="text-xs font-semibold">
                    Reason for Cancellation <span className="text-rose-500">*</span>
                  </Label>
                  <Textarea
                    id="Reason"
                    rows={3}
                    className={formErrors.Reason ? 'border-rose-500 text-xs' : 'text-xs'}
                    placeholder="Explain why client is cancelling service, competitor switches, or pricing objections..."
                    value={formData.Reason}
                    onChange={(e) => setFormData({ ...formData, Reason: e.target.value })}
                    required
                  />
                  {formErrors.Reason && (
                    <p className="text-[11px] text-rose-500">{formErrors.Reason}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Cancellation Summary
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
                  <span className="text-slate-500">Domain:</span>
                  <span className="font-mono text-rose-600 font-semibold">
                    {formData.Domain_Name || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Seats:</span>
                  <span className="font-semibold text-slate-900">
                    {formData.Noofusers || '0'} Seats
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-semibold text-rose-600">Pending Termination</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Churn Tags Selector
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <RequestTagSelector
                  tags={AVAILABLE_TAGS}
                  selected={formData.selectedTags}
                  onToggle={toggleTag}
                  activeTone="rose"
                />
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Retention Attempt Notes
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <Textarea
                  placeholder="Record customer retention offers made, counter-proposals, or exit survey feedback..."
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
        title="Plan Cancellation Requests"
        subtitle="Review client offboarding requests, record churn reasons, and schedule tenant de-provisioning."
        breadcrumb="Cancel Plan"
        icon={UserMinus}
        actions={
          <Button
            size="sm"
            className="bg-rose-600 hover:bg-rose-700 text-white gap-1.5"
            onClick={handleOpenCreate}
          >
            <Plus className="h-4 w-4" />
            Submit Cancellation
          </Button>
        }
      />

      <RequestModuleTabs active="cancel-plan" />

      <div className={requestCardClass}>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6222cc]" />
            <Input
              placeholder="Search by customer, domain, or plan..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8 text-xs h-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className={requestTableClass}>
            <thead>
              <tr>
                <th>Customer Tenant</th>
                <th>Domain</th>
                <th>Plan</th>
                <th>Seats</th>
                <th>Effective Date</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    No cancellation requests found.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="font-semibold text-slate-900">{rec.Customer_Name}</td>
                    <td className="font-mono text-slate-600">{rec.Domain_Name}</td>
                    <td>
                      <Badge variant="outline" className="text-[11px]">
                        {rec.Plan_Name}
                      </Badge>
                    </td>
                    <td className="text-slate-600">{rec.Noofusers} Users</td>
                    <td className="text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {rec.EffectiveCancelDate}
                      </span>
                    </td>
                    <td>
                      <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-[11px]">
                        {rec.Status}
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
            <DialogTitle>Cancellation Details</DialogTitle>
            <DialogDescription>Details for cancellation request</DialogDescription>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-3 py-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-900">{selectedRecord.Customer_Name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Domain:</span>
                <span className="font-mono text-slate-900">{selectedRecord.Domain_Name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Plan:</span>
                <span>{selectedRecord.Plan_Name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Effective Date:</span>
                <span>{selectedRecord.EffectiveCancelDate}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 gap-4">
                <span className="text-slate-500 shrink-0">Reason:</span>
                <span className="text-right text-slate-900">{selectedRecord.Reason}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Status:</span>
                <span className="font-semibold text-rose-600">{selectedRecord.Status}</span>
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
        title="Delete Cancellation Request"
        description="Are you sure you want to delete this cancellation request?"
      />
    </div>
  );
}
