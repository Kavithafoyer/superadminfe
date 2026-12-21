'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  useGetSubscriptionCouponPaginatedQuery,
  useSearchSubscriptionCouponQuery,
  useFilterSubscriptionCouponQuery,
  useGetSubscriptionCouponListWithoutPaginationQuery,
  useCreateSubscriptionCouponMutation,
  useUpdateSubscriptionCouponMutation,
  useDeleteSubscriptionCouponMutation,
  useGetSubscriptionCouponRedemptionPaginatedQuery,
  useGetSubscriptionCouponKPIQuery,
  useGetProductMasterLookupsQuery,
  useFilterPlansQuery,
  downloadSubscriptionCouponExportCsv,
} from '@/service/api/superAdminService';
import {
  Tag,
  CheckCircle2,
  Users,
  Coins,
  Plus,
  Search,
  Download,
  SlidersHorizontal,
  ChevronDown,
  Edit2,
  MoreVertical,
  Calendar,
  X,
  Check,
  Percent,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export interface CouponItem {
  id: string;
  code: string;
  name: string;
  discount: string;
  discountType: 'Percentage (%)' | 'Fixed Amount ($)' | 'Free Trial Days';
  discountValue: string;
  applicableTo: string;
  applicablePlanIds: number[];
  applicableProduct: string;
  validFrom: string;
  validTo: string;
  redemptionsCurrent: number;
  redemptionsMax: number | string;
  redemptionsPerTenant: number | string;
  status: 'Active' | 'Scheduled' | 'Draft' | 'Inactive';
  applyNew: boolean;
  applyUpgrade: boolean;
  applyRenewals: boolean;
  restrictCountry: boolean;
  description: string;
}

const INITIAL_COUPONS: CouponItem[] = [
  {
    id: 'c-1',
    code: 'PEGATTO20',
    name: 'New Year Offer',
    discount: '20%',
    discountType: 'Percentage (%)',
    discountValue: '20',
    applicableTo: 'All Plans',
    applicablePlanIds: [],
    applicableProduct: 'All Products',
    validFrom: '01 Jan 2026',
    validTo: '31 Jan 2026',
    redemptionsCurrent: 1238,
    redemptionsMax: 5000,
    redemptionsPerTenant: 1,
    status: 'Active',
    applyNew: true,
    applyUpgrade: true,
    applyRenewals: false,
    restrictCountry: false,
    description: '20% off on all plans for New Year campaign.',
  },
  {
    id: 'c-2',
    code: 'EDU10',
    name: 'Education Special',
    discount: '10%',
    discountType: 'Percentage (%)',
    discountValue: '10',
    applicableTo: 'Pegatto Education',
    applicablePlanIds: [],
    applicableProduct: 'Pegatto Education',
    validFrom: '01 Jan 2026',
    validTo: '28 Feb 2026',
    redemptionsCurrent: 842,
    redemptionsMax: 2000,
    redemptionsPerTenant: 1,
    status: 'Active',
    applyNew: true,
    applyUpgrade: true,
    applyRenewals: true,
    restrictCountry: false,
    description: 'Special 10% educational institution discount.',
  },
  {
    id: 'c-3',
    code: 'CRM30',
    name: 'CRM Launch Offer',
    discount: '30%',
    discountType: 'Percentage (%)',
    discountValue: '30',
    applicableTo: 'Pegatto CRM (Professional)',
    applicablePlanIds: [],
    applicableProduct: 'Pegatto CRM',
    validFrom: '15 Jan 2026',
    validTo: '15 Mar 2026',
    redemptionsCurrent: 316,
    redemptionsMax: 1000,
    redemptionsPerTenant: 1,
    status: 'Active',
    applyNew: true,
    applyUpgrade: false,
    applyRenewals: false,
    restrictCountry: false,
    description: '30% introductory launch discount on CRM Professional.',
  },
  {
    id: 'c-4',
    code: 'PARTNER50',
    name: 'Partner Deal',
    discount: '50%',
    discountType: 'Percentage (%)',
    discountValue: '50',
    applicableTo: 'Implementation Services',
    applicablePlanIds: [],
    applicableProduct: 'All Products',
    validFrom: '01 Jan 2026',
    validTo: '31 Dec 2026',
    redemptionsCurrent: 126,
    redemptionsMax: 500,
    redemptionsPerTenant: 2,
    status: 'Active',
    applyNew: true,
    applyUpgrade: true,
    applyRenewals: false,
    restrictCountry: false,
    description: 'Exclusive partner co-sell implementation discount.',
  },
  {
    id: 'c-5',
    code: 'TRIAL_EXT14',
    name: 'Trial Extension',
    discount: '14 Days',
    discountType: 'Free Trial Days',
    discountValue: '14',
    applicableTo: 'All Trial Plans',
    applicablePlanIds: [],
    applicableProduct: 'All Products',
    validFrom: '01 Jan 2026',
    validTo: '30 Jun 2026',
    redemptionsCurrent: 4120,
    redemptionsMax: '∞',
    redemptionsPerTenant: 1,
    status: 'Active',
    applyNew: false,
    applyUpgrade: true,
    applyRenewals: false,
    restrictCountry: false,
    description: 'Complimentary 14-day trial extension for active evaluations.',
  },
  {
    id: 'c-6',
    code: 'RENEWAL10',
    name: 'Renewal Discount',
    discount: '10%',
    discountType: 'Percentage (%)',
    discountValue: '10',
    applicableTo: 'Renewals Only',
    applicablePlanIds: [],
    applicableProduct: 'All Products',
    validFrom: '01 Feb 2026',
    validTo: '31 Dec 2026',
    redemptionsCurrent: 200,
    redemptionsMax: 1500,
    redemptionsPerTenant: 1,
    status: 'Scheduled',
    applyNew: false,
    applyUpgrade: false,
    applyRenewals: true,
    restrictCountry: false,
    description: 'Early renewal discount for annual tenants.',
  },
  {
    id: 'c-7',
    code: 'SUMMER25',
    name: 'Summer Sale',
    discount: '25%',
    discountType: 'Percentage (%)',
    discountValue: '25',
    applicableTo: 'All Paid Plans',
    applicablePlanIds: [],
    applicableProduct: 'All Products',
    validFrom: '01 Apr 2026',
    validTo: '30 Apr 2026',
    redemptionsCurrent: 0,
    redemptionsMax: 3000,
    redemptionsPerTenant: 1,
    status: 'Draft',
    applyNew: true,
    applyUpgrade: true,
    applyRenewals: false,
    restrictCountry: false,
    description: 'Mid-year summer promotion on all paid subscription tiers.',
  },
  {
    id: 'c-8',
    code: 'BF2026',
    name: 'Black Friday',
    discount: '40%',
    discountType: 'Percentage (%)',
    discountValue: '40',
    applicableTo: 'Selected Plans',
    applicablePlanIds: [],
    applicableProduct: 'Pegatto CRM',
    validFrom: '27 Nov 2026',
    validTo: '30 Nov 2026',
    redemptionsCurrent: 0,
    redemptionsMax: 10000,
    redemptionsPerTenant: 1,
    status: 'Inactive',
    applyNew: true,
    applyUpgrade: false,
    applyRenewals: false,
    restrictCountry: false,
    description: 'Annual Black Friday seasonal promotional offer.',
  },
];

function toIsoDate(raw?: string): string {
  if (!raw || raw === '-') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return '';
}

function mapBackendCoupon(row: any, productLookups: any[] = [], planOptions: any[] = []): CouponItem {
  const dtype = String(row.Discount_Type || 'Percentage');
  const dval = String(row.Discount_Value ?? 0);
  const isPct = dtype.toLowerCase().includes('percent') || dtype === '%';
  const discountLabel = isPct ? `${dval}%` : `${row.Currency_Code || '₹'}${dval}`;
  const uiType: CouponItem['discountType'] = isPct
    ? 'Percentage (%)'
    : dtype.toLowerCase().includes('trial')
      ? 'Free Trial Days'
      : 'Fixed Amount ($)';

  let resolvedProduct = 'All Products';
  const rawProds = Array.isArray(row.Applicable_Products) ? row.Applicable_Products : [];
  if (rawProds.length > 0) {
    const first = rawProds[0];
    if (first && typeof first === 'object' && first.Product_Name) {
      resolvedProduct = first.Product_Name;
    } else {
      const matchedProd = productLookups.find((p: any) => Number(p.id) === Number(first));
      if (matchedProd?.Product_Name) resolvedProduct = matchedProd.Product_Name;
    }
  }

  let resolvedPlan = row.Applicable_Type || 'All Plans';
  const rawPlans = Array.isArray(row.Applicable_Plans) ? row.Applicable_Plans : [];
  const resolvedPlanIds: number[] = [];
  const resolvedPlanNames: string[] = [];
  for (const item of rawPlans) {
    if (item && typeof item === 'object' && item.id) {
      resolvedPlanIds.push(Number(item.id));
      if (item.Plan_Name) resolvedPlanNames.push(String(item.Plan_Name));
    } else if (item !== null && item !== undefined) {
      const pid = Number(item);
      if (!Number.isNaN(pid)) resolvedPlanIds.push(pid);
      const matchedPlan = planOptions.find((p: any) => Number(p.id) === pid);
      if (matchedPlan?.Plan_Name || matchedPlan?.name) {
        resolvedPlanNames.push(String(matchedPlan.Plan_Name || matchedPlan.name));
      }
    }
  }
  if (resolvedPlanNames.length > 0) {
    resolvedPlan = resolvedPlanNames.join(', ');
  }

  return {
    id: String(row.id),
    code: row.Coupon_Code || '',
    name: row.Coupon_Name || '',
    discount: discountLabel,
    discountType: uiType,
    discountValue: dval,
    applicableTo: resolvedPlan,
    applicablePlanIds: resolvedPlanIds,
    applicableProduct: resolvedProduct,
    validFrom: row.Valid_From || '-',
    validTo: row.Valid_To || '-',
    redemptionsCurrent: Number(row.Redemptions_Count ?? 0),
    redemptionsMax: row.Maximum_Redemptions ?? '∞',
    redemptionsPerTenant: Number(row.Redemptions_Per_Tenant ?? 1),
    status: (row.Status || 'Active') as CouponItem['status'],
    applyNew: true,
    applyUpgrade: false,
    applyRenewals: false,
    restrictCountry: false,
    description: row.Description || '',
  };
}

const EMPTY_COUPON_FORM: CouponItem = {
  id: '',
  code: '',
  name: '',
  discount: '',
  discountType: 'Percentage (%)',
  discountValue: '',
  applicableTo: 'All Plans',
  applicablePlanIds: [],
  applicableProduct: 'All Products',
  validFrom: '',
  validTo: '',
  redemptionsCurrent: 0,
  redemptionsMax: '',
  redemptionsPerTenant: '',
  status: 'Active',
  applyNew: true,
  applyUpgrade: false,
  applyRenewals: false,
  restrictCountry: false,
  description: '',
};

export function DiscountsCouponsScreen() {
  const router = useRouter();

  // Active Tab
  const [activeTab, setActiveTab] = useState<'coupons' | 'rules' | 'bulk' | 'history' | 'campaigns'>('coupons');

  // Coupons State (strictly API-backed)
  const [selectedCouponId, setSelectedCouponId] = useState<string>('');
  const [isNewCoupon, setIsNewCoupon] = useState(false);
  const lastSyncedCouponKeyRef = useRef<string>('');

  // Form State
  const [formData, setFormData] = useState<CouponItem>({ ...EMPTY_COUPON_FORM });

  // Filters State
  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterPlan, setFilterPlan] = useState('All Plans');
  const [filterType, setFilterType] = useState('All Types');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [validityRange, setValidityRange] = useState('01 Jan 2026 – 31 Dec 2026');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    name: true,
    discount: true,
    applicableTo: true,
    validFrom: true,
    validTo: true,
    redemptions: true,
    status: true,
  });
  const [openActionMenu, setOpenActionMenu] = useState<{
    coupon: CouponItem;
    top: number;
    left: number;
  } | null>(null);

  const [showPlansDropdown, setShowPlansDropdown] = useState(false);
  const plansDropdownRef = useRef<HTMLDivElement | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showPlansDropdown) return;
    const handleOutside = (e: MouseEvent) => {
      if (plansDropdownRef.current && !plansDropdownRef.current.contains(e.target as Node)) {
        setShowPlansDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showPlansDropdown]);

  useEffect(() => {
    if (!openActionMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setOpenActionMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openActionMenu]);

  const hasFilter = filterStatus !== 'All Status';
  const hasSearch = !hasFilter && Boolean(searchQuery.trim());

  const { data: productLookupsRaw } = useGetProductMasterLookupsQuery();
  const productLookups = useMemo(
    () => (Array.isArray(productLookupsRaw) ? productLookupsRaw : []),
    [productLookupsRaw]
  );
  const { data: plansRaw } = useFilterPlansQuery({});
  const apiProducts = useMemo(
    () =>
      Array.from(
        new Set(
          (Array.isArray(productLookups) ? productLookups : [])
            .map((p: any) => String(p.Product_Name || '').trim())
            .filter(Boolean)
        )
      ),
    [productLookups]
  );
  const apiPlans = useMemo(() => {
    const raw = Array.isArray(plansRaw)
      ? plansRaw
      : (plansRaw as any)?.results || (plansRaw as any)?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [plansRaw]);
  const filterPlanNames = useMemo(() => {
    const scopedPlans =
      filterProduct !== 'All Products'
        ? apiPlans.filter(
            (pl: any) =>
              String(pl.product_name || pl.Product_name || pl.Product || '').trim().toLowerCase() ===
              filterProduct.trim().toLowerCase()
          )
        : apiPlans;
    return Array.from(
      new Set(
        scopedPlans
          .map((pl: any) => String(pl.Plan_Name || pl.name || '').trim())
          .filter(Boolean)
      )
    );
  }, [apiPlans, filterProduct]);
  const formPlanOptions = useMemo(() => {
    const filtered =
      formData.applicableProduct && formData.applicableProduct !== 'All Products'
        ? apiPlans.filter(
            (pl: any) =>
              String(pl.product_name || pl.Product_name || pl.Product || '').trim().toLowerCase() ===
              formData.applicableProduct.trim().toLowerCase()
          )
        : apiPlans;
    return filtered
      .map((pl: any) => ({
        id: Number(pl.id),
        name: String(pl.Plan_Name || pl.name || '').trim(),
        productName: String(pl.product_name || pl.Product_name || '').trim(),
      }))
      .filter((pl: { id: number; name: string }) => Boolean(pl.id && pl.name));
  }, [apiPlans, formData.applicableProduct]);

  const { data: allCouponsRows, refetch: refetchAllCoupons } =
    useGetSubscriptionCouponListWithoutPaginationQuery(undefined, {
      refetchOnMountOrArgChange: true,
    });
  const { data: paginatedRes, refetch: refetchPaginated } =
    useGetSubscriptionCouponPaginatedQuery(
      { page: currentPage },
      { skip: hasFilter || hasSearch, refetchOnMountOrArgChange: true }
    );
  const { data: searchRes, refetch: refetchSearch } = useSearchSubscriptionCouponQuery(
    { search: searchQuery.trim() },
    { skip: !hasSearch, refetchOnMountOrArgChange: true }
  );
  const { data: filterRes, refetch: refetchFilter } = useFilterSubscriptionCouponQuery(
    {
      Status: filterStatus !== 'All Status' ? filterStatus : undefined,
      page: currentPage,
    },
    { skip: !hasFilter, refetchOnMountOrArgChange: true }
  );
  const [createCoupon, { isLoading: isCreating }] = useCreateSubscriptionCouponMutation();
  const [updateCoupon, { isLoading: isUpdating }] = useUpdateSubscriptionCouponMutation();
  const [deleteCoupon] = useDeleteSubscriptionCouponMutation();
  const { data: couponKpi, refetch: refetchCouponKpi } = useGetSubscriptionCouponKPIQuery(
    { Status: filterStatus !== 'All Status' ? filterStatus : undefined },
    { refetchOnMountOrArgChange: true }
  );
  const { data: redemptionsPaginatedRes } = useGetSubscriptionCouponRedemptionPaginatedQuery(
    { page: 1 },
    { skip: activeTab !== 'history', refetchOnMountOrArgChange: true }
  );
  const redemptionRows: any[] = useMemo(() => {
    const raw = Array.isArray(redemptionsPaginatedRes)
      ? redemptionsPaginatedRes
      : redemptionsPaginatedRes?.results || redemptionsPaginatedRes?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [redemptionsPaginatedRes]);
  const totalRedemptionsCount = Number(couponKpi?.total_redemptions ?? 0);
  const totalDiscountGivenFormatted = useMemo(() => {
    const raw = couponKpi?.total_discount_given_formatted;
    if (raw && typeof raw === 'string') {
      return raw.replace(/â‚¹/g, '₹');
    }
    return `₹${Number(couponKpi?.total_discount_given ?? 0).toLocaleString('en-IN')}`;
  }, [couponKpi]);

  const liveRows = useMemo(() => {
    const src = hasFilter ? filterRes : hasSearch ? searchRes : paginatedRes;
    const raw = Array.isArray(src) ? src : src?.results || src?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [hasFilter, hasSearch, filterRes, searchRes, paginatedRes]);

  const coupons = useMemo(
    () => liveRows.map((row: any) => mapBackendCoupon(row, productLookups, apiPlans)),
    [liveRows, productLookups, apiPlans]
  );

  const selectedCoupon = useMemo(
    () => coupons.find((c) => c.id === selectedCouponId) || coupons[0] || EMPTY_COUPON_FORM,
    [coupons, selectedCouponId]
  );

  useEffect(() => {
    if (isNewCoupon) return;
    if (coupons.length > 0) {
      const next = coupons.find((c) => c.id === selectedCouponId) || coupons[0];
      const syncKey = JSON.stringify(next);
      if (lastSyncedCouponKeyRef.current !== syncKey) {
        lastSyncedCouponKeyRef.current = syncKey;
        setSelectedCouponId(next.id);
        setFormData({ ...next });
      }
    } else if (lastSyncedCouponKeyRef.current !== 'EMPTY') {
      lastSyncedCouponKeyRef.current = 'EMPTY';
      setSelectedCouponId('');
      setFormData({ ...EMPTY_COUPON_FORM });
    }
  }, [coupons, isNewCoupon, selectedCouponId]);

  const refetchAll = () => {
    if (hasFilter) refetchFilter();
    else if (hasSearch) refetchSearch();
    else refetchPaginated();
    refetchAllCoupons();
    refetchCouponKpi();
  };

  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      if (filterProduct !== 'All Products' && c.applicableProduct !== filterProduct && c.applicableProduct !== 'All Products') {
        return false;
      }
      if (filterPlan !== 'All Plans' && c.applicableTo !== 'All Plans') {
        const planTokens = c.applicableTo
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (!planTokens.includes(filterPlan.trim().toLowerCase())) {
          return false;
        }
      }
      if (filterType !== 'All Types') {
        if (filterType === 'Percentage' && c.discountType !== 'Percentage (%)') return false;
        if (filterType === 'Fixed' && c.discountType !== 'Fixed Amount ($)') return false;
        if (filterType === 'Trial' && c.discountType !== 'Free Trial Days') return false;
      }
      return true;
    });
  }, [coupons, filterProduct, filterPlan, filterType]);

  const handleDuplicateCoupon = (coupon: CouponItem) => {
    setIsNewCoupon(true);
    setSelectedCouponId('');
    setFormData({
      ...coupon,
      id: '',
      code: `${coupon.code}-COPY`,
      name: `${coupon.name} (Copy)`,
      redemptionsCurrent: 0,
      status: 'Draft',
    });
    setOpenActionMenu(null);
    toast.info(`Duplicated ${coupon.code} — edit and save on the right`);
  };

  const handleDeleteCoupon = async (coupon: CouponItem) => {
    try {
      await deleteCoupon({ id: coupon.id } as any).unwrap();
      toast.success(`Coupon ${coupon.code} deleted`);
      setOpenActionMenu(null);
      refetchAll();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to delete coupon');
    }
  };

  const handleResetFilters = () => {
    setFilterProduct('All Products');
    setFilterPlan('All Plans');
    setFilterType('All Types');
    setFilterStatus('All Status');
    setValidityRange('');
    setSearchQuery('');
    setCurrentPage(1);
    setActiveTab('coupons');
    toast.info('Filters reset');
  };

  // Handle row selection
  const handleSelectRow = (coupon: CouponItem) => {
    setIsNewCoupon(false);
    setSelectedCouponId(coupon.id);
    setFormData({ ...coupon });
  };

  const buildCouponPayload = (statusOverride?: CouponItem['status']) => {
    const matchedProd =
      formData.applicableProduct && formData.applicableProduct !== 'All Products'
        ? (Array.isArray(productLookups) ? productLookups : []).find(
          (p: any) =>
            String(p.Product_Name || '').trim().toLowerCase() ===
            formData.applicableProduct.trim().toLowerCase()
        )
        : null;

    const selectedPlanIds = Array.isArray(formData.applicablePlanIds)
      ? formData.applicablePlanIds.filter((id) => !Number.isNaN(Number(id))).map(Number)
      : [];

    const selectedPlanNames = formPlanOptions
      .filter((pl) => selectedPlanIds.includes(pl.id))
      .map((pl) => pl.name);

    return {
      Coupon_Code: formData.code.trim().toUpperCase(),
      Coupon_Name: formData.name.trim(),
      Discount_Type: formData.discountType.includes('Percentage')
        ? 'Percentage'
        : formData.discountType.includes('Trial')
          ? 'Trial'
          : 'Fixed',
      Discount_Value: Number(String(formData.discountValue).replace(/[^0-9.]/g, '')) || 0,
      Currency_Code: 'INR',
      Applicable_Type:
        selectedPlanIds.length > 0
          ? selectedPlanNames.join(', ') || formData.applicableTo || 'Selected Plans'
          : 'All Plans',
      Applicable_Products: matchedProd?.id ? [Number(matchedProd.id)] : [],
      Applicable_Plans: selectedPlanIds,
      Valid_From: toIsoDate(formData.validFrom),
      Valid_To: toIsoDate(formData.validTo),
      Maximum_Redemptions:
        formData.redemptionsMax === '∞' || !formData.redemptionsMax
          ? null
          : Number(formData.redemptionsMax),
      Redemptions_Per_Tenant: Number(formData.redemptionsPerTenant || 1),
      Status: statusOverride || formData.status || 'Active',
    };
  };

  const validateCouponForm = (): string | null => {
    if (!formData.code.trim()) return 'Coupon Code is required.';
    if (!formData.name.trim()) return 'Coupon Name is required.';
    const dVal = Number(String(formData.discountValue).replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(dVal) || dVal <= 0) {
      return 'Discount Value must be greater than 0.';
    }
    if (formData.discountType.includes('Percentage') && dVal > 100) {
      return 'Percentage discount cannot exceed 100%.';
    }
    const vFrom = toIsoDate(formData.validFrom);
    const vTo = toIsoDate(formData.validTo);
    if (!formData.validFrom || !formData.validTo) {
      return 'Both Valid From and Valid To dates are required.';
    }
    if (vTo < vFrom) {
      return 'Valid To date cannot be earlier than Valid From date.';
    }
    const perTenant = Number(formData.redemptionsPerTenant);
    if (!Number.isFinite(perTenant) || perTenant < 1) {
      return 'Redemptions per Tenant must be at least 1.';
    }
    const maxRedRaw = String(formData.redemptionsMax ?? '').trim();
    if (maxRedRaw && maxRedRaw !== '∞') {
      const maxRed = Number(maxRedRaw);
      if (!Number.isFinite(maxRed) || maxRed < 1) {
        return 'Maximum Redemptions must be at least 1.';
      }
      if (maxRed < perTenant) {
        return 'Maximum Redemptions cannot be less than Redemptions per Tenant.';
      }
    }
    return null;
  };

  const isCreateMode =
    isNewCoupon || !formData.id || Number.isNaN(Number(formData.id)) || Number(formData.id) <= 0;

  // Handle Save
  const handleUpdateCoupon = async () => {
    const validationErr = validateCouponForm();
    if (validationErr) {
      toast.error(validationErr);
      return;
    }
    try {
      const payload = buildCouponPayload();
      if (isCreateMode) {
        const res: any = await createCoupon(payload).unwrap();
        toast.success(`Coupon ${formData.code.trim().toUpperCase()} created successfully!`);
        setIsNewCoupon(false);
        if (res?.id) setSelectedCouponId(String(res.id));
      } else {
        await updateCoupon({ id: Number(formData.id), ...payload }).unwrap();
        toast.success(`Coupon ${formData.code.trim().toUpperCase()} updated successfully!`);
      }
      refetchAll();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to save coupon');
    }
  };

  const handleSaveDraft = async () => {
    const validationErr = validateCouponForm();
    if (validationErr) {
      toast.error(validationErr);
      return;
    }
    try {
      const payload = buildCouponPayload('Draft');
      if (isCreateMode) {
        const res: any = await createCoupon(payload).unwrap();
        if (res?.id) setSelectedCouponId(String(res.id));
      } else {
        await updateCoupon({ id: Number(formData.id), ...payload }).unwrap();
      }
      setIsNewCoupon(false);
      toast.info(`Coupon ${formData.code.trim().toUpperCase()} saved as Draft`);
      refetchAll();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to save draft');
    }
  };

  const handleCreateNew = () => {
    const newId = `new-${Date.now()}`;
    const newCoupon: CouponItem = {
      ...EMPTY_COUPON_FORM,
      id: newId,
    };
    setIsNewCoupon(true);
    setSelectedCouponId(newId);
    setFormData(newCoupon);
  };

  const handleExport = async () => {
    const ok = await downloadSubscriptionCouponExportCsv({
      Status: filterStatus !== 'All Status' ? filterStatus : undefined,
      search: searchQuery.trim() || undefined,
    });
    if (ok) toast.success('Coupons list exported to CSV');
  };

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/subscriptions/plans')}>
          Subscriptions
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Discounts &amp; Coupons</span>
      </div>

      {/* 2. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Discounts &amp; Coupons
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Create and manage promotional discounts, coupon codes, and plan-specific offers.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleCreateNew}
          className="bg-[#6222cc] hover:bg-[#521cb0] text-white font-medium text-xs sm:text-sm h-9 px-4 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Create Coupon</span>
        </Button>
      </div>

      {/* 3. STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Coupons */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-purple-50 text-[#6222cc] rounded-xl border border-purple-100/70 shrink-0">
            <Tag className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Total Coupons</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
              {Number(couponKpi?.total_coupons ?? coupons.length).toLocaleString('en-IN')}
            </h3>
          </div>
        </div>

        {/* Active Coupons */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100/70 shrink-0">
            <CheckCircle2 className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Active Coupons</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
              {Number(couponKpi?.active_coupons ?? 0).toLocaleString('en-IN')}
            </h3>
          </div>
        </div>

        {/* Total Redemptions */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-purple-50 text-[#6222cc] rounded-xl border border-purple-100/70 shrink-0">
            <Users className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Total Redemptions</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
              {totalRedemptionsCount.toLocaleString('en-IN')}
            </h3>
          </div>
        </div>

        {/* Total Discount Given */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl border border-amber-100/70 shrink-0">
            <Coins className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Total Discount Given</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
              {totalDiscountGivenFormatted}
            </h3>
          </div>
        </div>
      </div>

      {/* 4. TABS */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6 sm:space-x-8 text-xs sm:text-sm">
          {[
            { id: 'coupons', label: 'Coupon Codes' },
            { id: 'rules', label: 'Discount Rules' },
            { id: 'bulk', label: 'Bulk Coupons' },
            { id: 'history', label: 'Redemption History' },
            { id: 'campaigns', label: 'Campaigns' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                'pb-3 font-semibold transition-all relative cursor-pointer',
                activeTab === tab.id
                  ? 'text-[#6222cc] border-b-2 border-[#6222cc] -mb-[1px]'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'history' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Coupon Redemption History</h3>
              <p className="text-xs text-slate-500">Live coupon redemptions across subscriptions.</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Coupon</th>
                  <th className="py-3 px-4">Subscription</th>
                  <th className="py-3 px-4 text-right">Original Amount</th>
                  <th className="py-3 px-4 text-right">Discount</th>
                  <th className="py-3 px-4 text-right">Final Amount</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {redemptionRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No coupon redemptions recorded yet.
                    </td>
                  </tr>
                ) : (
                  redemptionRows.map((r: any) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-[#6222cc]">#{r.id}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{r.Coupon_Id ?? '-'}</td>
                      <td className="py-3 px-4 text-slate-600">{r.Subscription_Id ?? '-'}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {r.Currency_Code || '₹'}{Number(r.Original_Amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-700 tabular-nums">
                        -{r.Currency_Code || '₹'}{Number(r.Discount_Amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {r.Currency_Code || '₹'}{Number(r.Final_Amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {r.Created_Date ? String(r.Created_Date).slice(0, 10) : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab !== 'coupons' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center space-y-2 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 capitalize">{activeTab}</h3>
          <p className="text-xs text-slate-500">
            Active coupons configured: {coupons.filter((c) => c.status === 'Active').length} of {coupons.length}. Switch to Coupon Codes to create or edit offers.
          </p>
        </div>
      ) : (
        <>
          {/* 5. FILTER BAR */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 flex-1 max-w-4xl">
                {/* Product */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500">Product</label>
                  <div className="relative">
                    <select
                      value={filterProduct}
                      onChange={(e) => {
                        setFilterProduct(e.target.value);
                        setFilterPlan('All Plans');
                        setCurrentPage(1);
                      }}
                      className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                    >
                      <option value="All Products">All Products</option>
                      {apiProducts.map((prodName) => (
                        <option key={prodName} value={prodName}>
                          {prodName}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Plan */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500">Plan</label>
                  <div className="relative">
                    <select
                      value={filterPlan}
                      onChange={(e) => {
                        setFilterPlan(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                    >
                      <option value="All Plans">All Plans</option>
                      {filterPlanNames.map((planName) => (
                        <option key={planName} value={planName}>
                          {planName}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Coupon Type */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500">Coupon Type</label>
                  <div className="relative">
                    <select
                      value={filterType}
                      onChange={(e) => {
                        setFilterType(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                    >
                      <option value="All Types">All Types</option>
                      <option value="Percentage">Percentage</option>
                      <option value="Fixed">Fixed Amount</option>
                      <option value="Trial">Free Trial Days</option>
                    </select>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500">Status</label>
                  <div className="relative">
                    <select
                      value={filterStatus}
                      onChange={(e) => {
                        setFilterStatus(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                    >
                      <option value="All Status">All Status</option>
                      <option value="Active">Active</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Draft">Draft</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Validity */}
                <div className="space-y-1 min-w-[170px]">
                  <label className="text-[11px] font-semibold text-slate-500">Validity</label>
                  <div className="relative">
                    <Input
                      value={validityRange}
                      onChange={(e) => setValidityRange(e.target.value)}
                      className="h-9 text-xs pl-8 pr-2 font-medium bg-slate-50/70 border-slate-200 rounded-lg"
                    />
                    <Calendar className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Reset & Apply */}
              <div className="flex items-center gap-3 pt-2 sm:pt-0">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Reset
                </button>
                <Button
                  type="button"
                  onClick={() => {
                    refetchAll();
                    toast.success('Coupon filters applied');
                  }}
                  className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 rounded-lg font-medium shadow-2xs cursor-pointer"
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>

          {/* 6. TWO-COLUMN LAYOUT: TABLE (LEFT) & FORM (RIGHT) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT COLUMN: TABLE (7 COLS) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by coupon code or name..."
                    className="pl-9 h-9 text-xs rounded-xl border-slate-200/90 bg-white"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExport}
                    className="bg-white hover:bg-slate-50 text-slate-700 text-xs h-9 px-3 rounded-xl border-slate-200 gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    <span>Export</span>
                  </Button>
                  <div className="relative">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowColumnsMenu((prev) => !prev)}
                      className="bg-white hover:bg-slate-50 text-slate-700 text-xs h-9 px-3 rounded-xl border-slate-200 gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                      <span>Columns</span>
                    </Button>
                    {showColumnsMenu && (
                      <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-lg p-2.5 z-30 space-y-1.5 text-xs">
                        <div className="font-bold text-slate-800 pb-1 border-b border-slate-100">Visible Columns</div>
                        {[
                          { key: 'name', label: 'Coupon Name' },
                          { key: 'discount', label: 'Discount' },
                          { key: 'applicableTo', label: 'Applicable To' },
                          { key: 'validFrom', label: 'Valid From' },
                          { key: 'validTo', label: 'Valid To' },
                          { key: 'redemptions', label: 'Redemptions' },
                          { key: 'status', label: 'Status' },
                        ].map((col) => (
                          <label key={col.key} className="flex items-center gap-2 cursor-pointer py-0.5 text-slate-700">
                            <input
                              type="checkbox"
                              checked={visibleCols[col.key as keyof typeof visibleCols]}
                              onChange={() =>
                                setVisibleCols((prev) => ({
                                  ...prev,
                                  [col.key]: !prev[col.key as keyof typeof visibleCols],
                                }))
                              }
                              className="rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5"
                            />
                            <span>{col.label}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                        <th className="py-3 px-3 w-8 text-center">
                          <input type="checkbox" className="rounded border-slate-300 text-[#6222cc] h-3.5 w-3.5" />
                        </th>
                        <th className="py-3 px-3 font-semibold text-slate-800">Coupon Code</th>
                        {visibleCols.name && <th className="py-3 px-3 font-semibold text-slate-800">Coupon Name</th>}
                        {visibleCols.discount && <th className="py-3 px-3 font-semibold text-slate-800">Discount</th>}
                        {visibleCols.applicableTo && <th className="py-3 px-3 font-semibold text-slate-800">Applicable To</th>}
                        {visibleCols.validFrom && <th className="py-3 px-3 font-semibold text-slate-800">Valid From</th>}
                        {visibleCols.validTo && <th className="py-3 px-3 font-semibold text-slate-800">Valid To</th>}
                        {visibleCols.redemptions && <th className="py-3 px-3 font-semibold text-slate-800">Redemptions</th>}
                        {visibleCols.status && <th className="py-3 px-3 text-center font-semibold text-slate-800">Status</th>}
                        <th className="py-3 px-3 text-center font-semibold text-slate-800">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoupons.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage).map((coupon) => {
                        const isSelected = selectedCouponId === coupon.id;
                        return (
                          <tr
                            key={coupon.id}
                            onClick={() => handleSelectRow(coupon)}
                            className={cn(
                              'transition-colors cursor-pointer',
                              isSelected
                                ? 'bg-purple-50/60 border-l-2 border-l-[#6222cc]'
                                : 'hover:bg-slate-50/70'
                            )}
                          >
                            <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleSelectRow(coupon)}
                                className="rounded border-slate-300 text-[#6222cc] h-3.5 w-3.5"
                              />
                            </td>
                            <td className="py-3 px-3 font-mono font-semibold text-[#6222cc] underline decoration-[#6222cc]/40 whitespace-nowrap">
                              {coupon.code}
                            </td>
                            {visibleCols.name && (
                              <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                                {coupon.name}
                              </td>
                            )}
                            {visibleCols.discount && (
                              <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                                {coupon.discount}
                              </td>
                            )}
                            {visibleCols.applicableTo && (
                              <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                                {coupon.applicableTo}
                              </td>
                            )}
                            {visibleCols.validFrom && (
                              <td className="py-3 px-3 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                                {coupon.validFrom}
                              </td>
                            )}
                            {visibleCols.validTo && (
                              <td className="py-3 px-3 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                                {coupon.validTo}
                              </td>
                            )}
                            {visibleCols.redemptions && (
                              <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                                {coupon.redemptionsCurrent} / {coupon.redemptionsMax}
                              </td>
                            )}
                            {visibleCols.status && (
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                <span
                                  className={cn(
                                    'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                                    coupon.status === 'Active'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : coupon.status === 'Scheduled'
                                        ? 'bg-purple-100 text-purple-700'
                                        : coupon.status === 'Draft'
                                          ? 'bg-slate-100 text-slate-600'
                                          : 'bg-rose-100 text-rose-700'
                                  )}
                                >
                                  {coupon.status}
                                </span>
                              </td>
                            )}
                            <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSelectRow(coupon)}
                                  title="Edit Coupon"
                                  className="p-1 rounded text-slate-400 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (openActionMenu?.coupon.id === coupon.id) {
                                      setOpenActionMenu(null);
                                      return;
                                    }
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const menuWidth = 148;
                                    const left = Math.min(
                                      window.innerWidth - menuWidth - 12,
                                      Math.max(12, rect.right - menuWidth)
                                    );
                                    const top = Math.min(window.innerHeight - 120, rect.bottom + 4);
                                    setOpenActionMenu({ coupon, top, left });
                                  }}
                                  title="More Options"
                                  className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination footer */}
                {(() => {
                  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / rowsPerPage));
                  return (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
                      <div>
                        Showing {filteredCoupons.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}-
                        {Math.min(currentPage * rowsPerPage, filteredCoupons.length)} of {filteredCoupons.length} coupons
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <span>Rows per page:</span>
                          <select
                            value={rowsPerPage}
                            onChange={(e) => {
                              setRowsPerPage(Number(e.target.value));
                              setCurrentPage(1);
                            }}
                            className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700 font-medium cursor-pointer"
                          >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setCurrentPage(1)}
                            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                          >
                            «
                          </button>
                          <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                          >
                            &lt;
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                            <button
                              key={pg}
                              type="button"
                              onClick={() => setCurrentPage(pg)}
                              className={cn(
                                'h-6 w-6 rounded font-medium text-xs flex items-center justify-center cursor-pointer',
                                currentPage === pg
                                  ? 'bg-[#6222cc] text-white font-semibold shadow-xs'
                                  : 'hover:bg-slate-100 text-slate-600'
                              )}
                            >
                              {pg}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                          >
                            &gt;
                          </button>
                          <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => setCurrentPage(totalPages)}
                            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                          >
                            »
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* RIGHT COLUMN: CREATE / EDIT COUPON FORM (5 COLS) */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    {isCreateMode ? 'Create Coupon' : 'Edit Coupon'}
                  </h3>
                  <span className="bg-emerald-100 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                    {formData.status}
                  </span>
                </div>

                <div className="space-y-3.5 text-xs">
                  {/* Row 1: Code & Name */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Coupon Code *</label>
                      <Input
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        placeholder="e.g. WELCOME50"
                        className="text-xs h-9 uppercase font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Coupon Name *</label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter coupon name"
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  {/* Row 2: Discount Type & Value */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Discount Type *</label>
                      <div className="relative">
                        <select
                          value={formData.discountType}
                          onChange={(e) => setFormData({ ...formData, discountType: e.target.value as any })}
                          className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800"
                        >
                          <option value="Percentage (%)">Percentage (%)</option>
                          <option value="Fixed Amount ($)">Fixed Amount ($)</option>
                          <option value="Free Trial Days">Free Trial Days</option>
                        </select>
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Discount Value *</label>
                      <div className="relative">
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={formData.discountValue}
                          onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                          placeholder="0"
                          className="text-xs h-9 pr-10"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                          {formData.discountType.includes('Percentage')
                            ? '%'
                            : formData.discountType.includes('Trial')
                              ? 'Days'
                              : '₹'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Applicable Product & Plans */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Applicable Product</label>
                      <div className="relative">
                        <select
                          value={formData.applicableProduct}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              applicableProduct: e.target.value,
                              applicableTo: 'All Plans',
                              applicablePlanIds: [],
                            })
                          }
                          className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800"
                        >
                          <option value="All Products">All Products</option>
                          {apiProducts.map((prodName) => (
                            <option key={prodName} value={prodName}>
                              {prodName}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-1" ref={plansDropdownRef}>
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-700">Applicable Plans *</label>
                        {formData.applicablePlanIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                applicablePlanIds: [],
                                applicableTo: 'All Plans',
                              })
                            }
                            className="text-[10px] font-semibold text-[#6222cc] hover:underline cursor-pointer"
                          >
                            Reset to All
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowPlansDropdown((prev) => !prev)}
                          className="w-full flex items-center justify-between bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-2.5 py-2 text-xs font-medium text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer text-left"
                        >
                          <span className="truncate">
                            {formData.applicablePlanIds.length === 0
                              ? `All Plans${formData.applicableProduct !== 'All Products' ? ` (${formData.applicableProduct})` : ''}`
                              : `${formData.applicablePlanIds.length} plan${formData.applicablePlanIds.length > 1 ? 's' : ''} selected`}
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-1" />
                        </button>
                        {showPlansDropdown && (
                          <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg p-2 space-y-1 z-40">
                            <label className="flex items-center gap-2 cursor-pointer text-[11px] font-medium text-slate-800 px-1.5 py-1 rounded hover:bg-slate-50">
                              <input
                                type="checkbox"
                                checked={formData.applicablePlanIds.length === 0}
                                onChange={() =>
                                  setFormData({
                                    ...formData,
                                    applicablePlanIds: [],
                                    applicableTo: 'All Plans',
                                  })
                                }
                                className="rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5"
                              />
                              <span>
                                All Plans
                                {formData.applicableProduct !== 'All Products'
                                  ? ` (${formData.applicableProduct})`
                                  : ''}
                              </span>
                            </label>
                            {formPlanOptions.length === 0 ? (
                              <div className="px-2 py-1.5 text-[11px] text-slate-400">
                                No plans found for this product
                              </div>
                            ) : (
                              formPlanOptions.map((pl) => {
                                const checked = formData.applicablePlanIds.includes(pl.id);
                                return (
                                  <label
                                    key={pl.id}
                                    className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-700 px-1.5 py-1 rounded hover:bg-slate-50"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        const nextIds = e.target.checked
                                          ? [...formData.applicablePlanIds, pl.id]
                                          : formData.applicablePlanIds.filter((id) => id !== pl.id);
                                        const nextNames = formPlanOptions
                                          .filter((opt) => nextIds.includes(opt.id))
                                          .map((opt) => opt.name);
                                        setFormData({
                                          ...formData,
                                          applicablePlanIds: nextIds,
                                          applicableTo:
                                            nextIds.length > 0 ? nextNames.join(', ') : 'All Plans',
                                        });
                                      }}
                                      className="rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5"
                                    />
                                    <span className="truncate">
                                      {pl.name}
                                      {formData.applicableProduct === 'All Products' && pl.productName
                                        ? ` (${pl.productName})`
                                        : ''}
                                    </span>
                                  </label>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Valid From & Valid To */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Valid From *</label>
                      <Input
                        type="date"
                        value={toIsoDate(formData.validFrom)}
                        onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Valid To *</label>
                      <Input
                        type="date"
                        value={toIsoDate(formData.validTo)}
                        onChange={(e) => setFormData({ ...formData, validTo: e.target.value })}
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  {/* Row 5: Max Redemptions & Per Tenant */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Maximum Redemptions</label>
                      <Input
                        type="number"
                        min={1}
                        value={formData.redemptionsMax === '∞' ? '' : formData.redemptionsMax}
                        onChange={(e) => setFormData({ ...formData, redemptionsMax: e.target.value })}
                        placeholder="Unlimited (optional)"
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Redemptions per Tenant</label>
                      <Input
                        type="number"
                        min={1}
                        value={formData.redemptionsPerTenant}
                        onChange={(e) => setFormData({ ...formData, redemptionsPerTenant: e.target.value })}
                        placeholder="e.g. 1"
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  {/* Coupon Conditions */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <h4 className="font-bold text-slate-900 text-xs">Coupon Conditions</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.applyNew}
                            onChange={(e) => setFormData({ ...formData, applyNew: e.target.checked })}
                            className="rounded border-slate-300 text-[#6222cc] h-3.5 w-3.5"
                          />
                          <span className="text-slate-700 text-[11px]">Apply to new subscriptions</span>
                        </label>
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 text-[11px]">Description (Internal)</label>
                        <Textarea
                          rows={4}
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Internal notes (optional)"
                          className="text-xs resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Form Bottom Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setFormData({ ...selectedCoupon })}
                      className="text-xs h-9"
                    >
                      Cancel
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleSaveDraft}
                        className="text-xs h-9"
                      >
                        Save as Draft
                      </Button>
                      <Button
                        type="button"
                        disabled={isCreating || isUpdating}
                        onClick={handleUpdateCoupon}
                        className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
                      >
                        {isCreating || isUpdating
                          ? 'Saving...'
                          : isCreateMode
                            ? 'Create Coupon'
                            : 'Update Coupon'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {openActionMenu && (
        <div
          ref={actionMenuRef}
          style={{ top: openActionMenu.top, left: openActionMenu.left }}
          onClick={(e) => e.stopPropagation()}
          className="fixed w-36 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50 flex flex-col text-left text-xs"
        >
          <button
            type="button"
            onClick={() => {
              handleSelectRow(openActionMenu.coupon);
              setOpenActionMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            Edit Coupon
          </button>
          <button
            type="button"
            onClick={() => handleDuplicateCoupon(openActionMenu.coupon)}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            Duplicate
          </button>
          <button
            type="button"
            onClick={() => handleDeleteCoupon(openActionMenu.coupon)}
            className="w-full text-left px-3 py-1.5 hover:bg-rose-50 text-rose-600 cursor-pointer"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
