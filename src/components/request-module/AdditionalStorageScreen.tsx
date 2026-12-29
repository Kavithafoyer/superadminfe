'use client';

import React, { useMemo, useState } from 'react';
import {
  Edit2,
  Eye,
  HardDrive,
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
  RequestModuleTabs,
  RequestPagination,
  requestTableClass,
  RequestTagSelector,
  useLocalRequestRecords,
} from './RequestModuleShared';

const AVAILABLE_TAGS = [
  'S3 Volume',
  'High IOPS',
  'Hot Storage',
  'Archive Tier',
  'Urgent Allocation',
  'Enterprise Bucket',
] as const;

interface AdditionalStorageRecord {
  id: string;
  Storage_Id: string;
  Subscription_Id: string;
  Customer_Name: string;
  Plan_Name: string;
  Additionalstorage: number;
  UnitPrice: number;
  storageTotalAmount: string;
  RequestDate: string;
  Status: 'Pending' | 'Paid';
  selectedTags: string[];
  notes: string;
}

const initialFormState = {
  Storage_Id: '',
  Subscription_Id: '',
  Customer_Name: '',
  Plan_Name: '',
  Additionalstorage: '',
  UnitPrice: '2',
  storageTotalAmount: '',
  RequestDate: '',
  Status: 'Pending' as 'Pending' | 'Paid',
  selectedTags: [] as string[],
  notes: '',
};

export function AdditionalStorageScreen() {
  const { records, setRecords } = useLocalRequestRecords<AdditionalStorageRecord>(
    'request-module-additional-storage',
  );

  const [viewMode, setViewMode] = useState<'list' | 'create' | 'edit'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AdditionalStorageRecord | null>(null);
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleOpenCreate = () => {
    setSelectedRecord(null);
    setFormData(initialFormState);
    setFormErrors({});
    setViewMode('create');
  };

  const handleOpenEdit = (rec: AdditionalStorageRecord) => {
    setSelectedRecord(rec);
    setFormData({
      Storage_Id: rec.Storage_Id,
      Subscription_Id: rec.Subscription_Id,
      Customer_Name: rec.Customer_Name,
      Plan_Name: rec.Plan_Name,
      Additionalstorage: String(rec.Additionalstorage),
      UnitPrice: String(rec.UnitPrice),
      storageTotalAmount: rec.storageTotalAmount,
      RequestDate: rec.RequestDate,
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

  const handleStorageSizeChange = (val: string) => {
    const size = parseFloat(val) || 0;
    const unitPrice = parseFloat(formData.UnitPrice) || 2;
    setFormData((prev) => ({
      ...prev,
      Additionalstorage: val,
      storageTotalAmount: size > 0 ? (size * unitPrice).toFixed(2) : '',
    }));
  };

  const handleUnitPriceChange = (val: string) => {
    const unitPrice = parseFloat(val) || 0;
    const size = parseFloat(formData.Additionalstorage) || 0;
    setFormData((prev) => ({
      ...prev,
      UnitPrice: val,
      storageTotalAmount: unitPrice > 0 && size > 0 ? (size * unitPrice).toFixed(2) : '',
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
    const errors: Record<string, string> = {};
    if (!formData.Subscription_Id.trim()) errors.Subscription_Id = 'Subscription is required';
    if (!formData.Additionalstorage || parseFloat(formData.Additionalstorage) <= 0) {
      errors.Additionalstorage = 'Valid storage capacity (GB) is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const size = parseFloat(formData.Additionalstorage) || 0;
    const unitPrice = parseFloat(formData.UnitPrice) || 2;
    const total = formData.storageTotalAmount || (size * unitPrice).toFixed(2);

    const payload: AdditionalStorageRecord = {
      id: viewMode === 'edit' && selectedRecord ? selectedRecord.id : String(Date.now()),
      Storage_Id: formData.Storage_Id.trim() || `STR-${Date.now().toString().slice(-4)}`,
      Subscription_Id: formData.Subscription_Id.trim(),
      Customer_Name: formData.Customer_Name.trim(),
      Plan_Name: formData.Plan_Name.trim(),
      Additionalstorage: size,
      UnitPrice: unitPrice,
      storageTotalAmount: total,
      RequestDate: formData.RequestDate || new Date().toISOString().split('T')[0],
      Status: formData.Status,
      selectedTags: formData.selectedTags,
      notes: formData.notes,
    };

    if (viewMode === 'edit' && selectedRecord) {
      setRecords((prev) => prev.map((r) => (r.id === selectedRecord.id ? payload : r)));
      toast.success('Additional storage request updated.');
    } else {
      setRecords((prev) => [payload, ...prev]);
      toast.success('Additional storage request saved.');
    }
    handleBackToList();
  };

  const handleDelete = () => {
    if (!selectedRecord) return;
    setRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
    setIsDeleteOpen(false);
    toast.success('Storage request deleted.');
  };

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        rec.Customer_Name.toLowerCase().includes(q) ||
        rec.Plan_Name.toLowerCase().includes(q) ||
        rec.Storage_Id.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'all' || rec.Status.toLowerCase() === statusFilter;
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
              ? `Edit Storage: ${formData.Storage_Id || 'Selected Request'}`
              : 'Request Additional Cloud Storage'
          }
          subtitle="Specify cloud storage expansion quota (GB), per-GB pricing, and audit notes."
          breadcrumb={isEdit ? 'Edit Additional Storage' : 'New Additional Storage'}
          icon={HardDrive}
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
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="Subscription_Id" className="text-xs font-semibold">
                    Active Subscription <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Subscription_Id"
                    placeholder="e.g. SUB-001"
                    value={formData.Subscription_Id}
                    onChange={(e) => setFormData({ ...formData, Subscription_Id: e.target.value })}
                    className={formErrors.Subscription_Id ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Subscription_Id && (
                    <p className="text-[11px] text-rose-500">{formErrors.Subscription_Id}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Customer_Name" className="text-xs font-semibold">
                    Customer Tenant
                  </Label>
                  <Input
                    id="Customer_Name"
                    placeholder="Customer Name"
                    value={formData.Customer_Name}
                    onChange={(e) => setFormData({ ...formData, Customer_Name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Plan_Name" className="text-xs font-semibold">
                    Assigned Plan
                  </Label>
                  <Input
                    id="Plan_Name"
                    placeholder="Plan Name"
                    value={formData.Plan_Name}
                    onChange={(e) => setFormData({ ...formData, Plan_Name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Storage_Id" className="text-xs font-semibold">
                    Storage Request ID
                  </Label>
                  <Input
                    id="Storage_Id"
                    placeholder="Auto-generated if blank"
                    value={formData.Storage_Id}
                    onChange={(e) => setFormData({ ...formData, Storage_Id: e.target.value })}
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
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Storage Capacity &amp; Commercial Pricing
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="Additionalstorage" className="text-xs font-semibold">
                    Capacity (GB) <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Additionalstorage"
                    type="number"
                    min={1}
                    placeholder="e.g. 50"
                    value={formData.Additionalstorage}
                    onChange={(e) => handleStorageSizeChange(e.target.value)}
                    className={formErrors.Additionalstorage ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Additionalstorage && (
                    <p className="text-[11px] text-rose-500">{formErrors.Additionalstorage}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="UnitPrice" className="text-xs font-semibold">
                    Rate Per GB ($)
                  </Label>
                  <Input
                    id="UnitPrice"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="2.00"
                    value={formData.UnitPrice}
                    onChange={(e) => handleUnitPriceChange(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="storageTotalAmount" className="text-xs font-semibold">
                    Total Amount ($)
                  </Label>
                  <Input
                    id="storageTotalAmount"
                    placeholder="Auto-calculated"
                    value={formData.storageTotalAmount}
                    readOnly
                    className="bg-slate-50 font-semibold text-emerald-700"
                  />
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
                  Storage Summary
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
                  <span className="text-slate-500">Capacity Added:</span>
                  <span className="font-semibold text-slate-900">
                    +{formData.Additionalstorage || '0'} GB
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Per GB Rate:</span>
                  <span className="font-semibold text-slate-900">${formData.UnitPrice || '2'}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Total Billable:</span>
                  <span className="font-bold text-[#6222cc] text-sm">
                    ${formData.storageTotalAmount || '0.00'}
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
                  Storage Audit Notes
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <Textarea
                  placeholder="AWS S3 bucket quota enlargement justification or ticket reference..."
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
        title="Additional Storage Requests"
        subtitle="Monitor, provision, and bill client disk quota expansions beyond baseline subscription limits."
        breadcrumb="Additional Storage"
        icon={HardDrive}
        actions={
          <Button
            size="sm"
            className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
            onClick={handleOpenCreate}
          >
            <Plus className="h-4 w-4" />
            Request Additional Storage
          </Button>
        }
      />

      <RequestModuleTabs active="additional-storage" />

      <div className={requestCardClass}>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6222cc]" />
            <Input
              placeholder="Search by customer, plan, or storage ID..."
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
                <th>Storage ID</th>
                <th>Customer Tenant</th>
                <th>Plan</th>
                <th>Capacity Added</th>
                <th>Amount</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    No storage requests found.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="font-mono font-semibold text-[#6222cc]">{rec.Storage_Id}</td>
                    <td className="font-semibold text-slate-900">{rec.Customer_Name || '—'}</td>
                    <td>
                      <Badge variant="outline" className="text-[11px]">
                        {rec.Plan_Name || '—'}
                      </Badge>
                    </td>
                    <td className="font-medium text-slate-800">+{rec.Additionalstorage} GB</td>
                    <td className="font-semibold text-emerald-700">${rec.storageTotalAmount}</td>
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
            <DialogTitle>Storage Request Details</DialogTitle>
            <DialogDescription>Details for request {selectedRecord?.Storage_Id}</DialogDescription>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-3 py-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-900">
                  {selectedRecord.Customer_Name || '—'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Plan:</span>
                <span>{selectedRecord.Plan_Name || '—'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Capacity Added:</span>
                <span className="font-bold text-slate-900">
                  +{selectedRecord.Additionalstorage} GB
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Rate:</span>
                <span>${selectedRecord.UnitPrice} / GB</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Total Billable:</span>
                <span className="font-bold text-[#6222cc] text-sm">
                  ${selectedRecord.storageTotalAmount}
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
        title="Delete Storage Request"
        description="Are you sure you want to delete this additional storage request?"
      />
    </div>
  );
}
