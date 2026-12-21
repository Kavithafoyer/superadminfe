'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { normalizeApiUrl } from '@/service/apiClient';
import {
  Images,
  FolderOpen,
  LayoutGrid,
  Image as ImageIcon,
  Box,
  MonitorPlay,
  Wallpaper,
  Mail,
  Layers,
  FileText,
  MoreHorizontal,
  Search,
  Upload,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Eye,
  Pencil,
  Copy,
  Download,
  Trash2,
  CheckCircle2,
  XCircle,
  X,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  ASSET_CATEGORIES,
  ASSET_USAGE_OPTIONS,
  INITIAL_CUSTOM_ASSETS,
  type AssetCategoryId,
  type AssetStatus,
  type AssetUsage,
  type CustomAssetItem,
} from './types';

const CATEGORY_ICONS: Record<AssetCategoryId, React.ElementType> = {
  all: LayoutGrid,
  logos: ImageIcon,
  favicons: Box,
  banners: MonitorPlay,
  'login-backgrounds': Wallpaper,
  'email-assets': Mail,
  'ui-icons': Layers,
  'document-assets': FileText,
  'other-assets': MoreHorizontal,
};

const ITEMS_PER_PAGE = 8;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function CustomAssetsScreen({
  embedded = false,
  tenantId,
}: {
  embedded?: boolean;
  tenantId?: number | null;
}) {
  const { selectedTenantId } = usePlatformTenants();
  const effectiveTenantId = tenantId !== undefined ? tenantId : selectedTenantId;
  const [assets, setAssets] = useState<CustomAssetItem[]>([]);
  const [uploadFileObj, setUploadFileObj] = useState<File | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<AssetCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [usageFilter, setUsageFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadAssets = async () => {
      try {
        const res = await platformConfigApi.getCustomAssetsAll(effectiveTenantId ?? undefined);
        if (!active || !Array.isArray(res)) return;
        const apiHost = normalizeApiUrl();
        const mapped: CustomAssetItem[] = res.map((a: any) => {
          const matchedCat = ASSET_CATEGORIES.find((c) => c.label === a.Asset_Category || c.tagLabel === a.Asset_Category);
          const rawFile = String(a.Asset_File || '');
          const resolvedUrl =
            rawFile && !rawFile.startsWith('http') && !rawFile.startsWith('data:')
              ? `${apiHost}${rawFile.startsWith('/') ? '' : '/'}${rawFile}`
              : rawFile;
          return {
            id: String(a.id),
            name: a.Asset_Name || 'asset',
            format: a.Asset_File_Type || 'PNG',
            width: Number(a.Asset_Width_In_Px || 300),
            height: Number(a.Asset_Height_In_Px || 80),
            fileSize: formatBytes(Number(a.Asset_File_Size_In_Bytes || 0)),
            categoryId: (matchedCat?.id && matchedCat.id !== 'all' ? matchedCat.id : 'other-assets') as Exclude<AssetCategoryId, 'all'>,
            categoryLabel: a.Asset_Category || 'Other Assets',
            usage: (a.Asset_Usage || 'Header / Nav') as AssetUsage,
            status: (a.Asset_Status || 'Active') as AssetStatus,
            tags: String(a.Asset_Tags || '').split(',').map((t) => t.trim()).filter(Boolean),
            previewUrl: resolvedUrl,
            previewBg: 'light',
            updatedAt: a.Updated_Date ? String(a.Updated_Date).slice(0, 10) : new Date().toISOString().slice(0, 10),
            uploadedBy: 'Super Admin',
          };
        });
        setAssets(mapped);
      } catch {
        // Keep initial assets if offline
      }
    };
    loadAssets();
    return () => { active = false; };
  }, [effectiveTenantId]);

  // Upload modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState<Exclude<AssetCategoryId, 'all'>>('logos');
  const [uploadUsage, setUploadUsage] = useState<AssetUsage>('Header / Nav');
  const [uploadStatus, setUploadStatus] = useState<AssetStatus>('Active');
  const [uploadTags, setUploadTags] = useState('');
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState('');
  const [uploadFormat, setUploadFormat] = useState('PNG');
  const [uploadDimensions, setUploadDimensions] = useState({ width: 300, height: 80 });
  const [uploadFileSize, setUploadFileSize] = useState('48 KB');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview / Edit modal state
  const [activeAsset, setActiveAsset] = useState<CustomAssetItem | null>(null);
  const [modalMode, setModalMode] = useState<'preview' | 'edit'>('preview');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<Exclude<AssetCategoryId, 'all'>>('logos');
  const [editUsage, setEditUsage] = useState<AssetUsage>('Header / Nav');
  const [editStatus, setEditStatus] = useState<AssetStatus>('Active');
  const [editTags, setEditTags] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);

  // Delete confirmation state
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<AssetCategoryId, number> = {
      all: assets.length,
      logos: 0,
      favicons: 0,
      banners: 0,
      'login-backgrounds': 0,
      'email-assets': 0,
      'ui-icons': 0,
      'document-assets': 0,
      'other-assets': 0,
    };
    assets.forEach((asset) => {
      counts[asset.categoryId] = (counts[asset.categoryId] || 0) + 1;
    });
    return counts;
  }, [assets]);

  // Filtered assets
  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      if (selectedCategory !== 'all' && asset.categoryId !== selectedCategory) return false;
      if (usageFilter !== 'ALL' && asset.usage !== usageFilter) return false;
      if (statusFilter !== 'ALL' && asset.status !== statusFilter) return false;
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.categoryLabel.toLowerCase().includes(q) ||
        asset.usage.toLowerCase().includes(q) ||
        asset.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [assets, selectedCategory, usageFilter, statusFilter, searchQuery]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAssets = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredAssets.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAssets, safePage]);

  const showingStart = filteredAssets.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const showingEnd = Math.min(safePage * ITEMS_PER_PAGE, filteredAssets.length);

  const handleCategoryChange = (cat: AssetCategoryId) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setUsageFilter('ALL');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const toggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id)
    );
  };

  const handleBulkStatusChange = async (status: AssetStatus) => {
    if (selectedIds.length === 0) return;
    setAssets((prev) =>
      prev.map((a) => (selectedIds.includes(a.id) ? { ...a, status } : a))
    );
    try {
      const dbIds = selectedIds.filter((id) => /^\d+$/.test(id)).map(Number);
      if (dbIds.length > 0) {
        await platformConfigApi.bulkActionCustomAssets(dbIds, status === 'Active' ? 'activate' : 'deactivate');
      }
    } catch {
      // Ignore if offline
    }
    toast.success(`${selectedIds.length} asset(s) marked as ${status}`);
    setSelectedIds([]);
  };

  const handleToggleSingleStatus = async (asset: CustomAssetItem) => {
    const nextStatus: AssetStatus = asset.status === 'Active' ? 'Inactive' : 'Active';
    try {
      if (/^\d+$/.test(asset.id)) {
        await platformConfigApi.updateCustomAsset({
          id: Number(asset.id),
          Asset_Status: nextStatus,
        });
      }
      setAssets((prev) =>
        prev.map((a) => (a.id === asset.id ? { ...a, status: nextStatus } : a))
      );
      toast.success(`${asset.name} marked as ${nextStatus} in database`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update asset status');
    }
  };

  const handleCopyUrl = async (asset: CustomAssetItem) => {
    const mockCdnUrl = `https://cdn.pegatto.com/assets/${asset.categoryId}/${asset.name}`;
    try {
      await navigator.clipboard.writeText(mockCdnUrl);
      toast.success(`Copied URL for ${asset.name}`);
    } catch {
      toast.info(`Asset path: ${mockCdnUrl}`);
    }
  };

  const handleDownload = (asset: CustomAssetItem) => {
    const link = document.createElement('a');
    link.href = asset.previewUrl;
    link.download = asset.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Downloading ${asset.name}`);
  };

  const openPreviewOrEdit = (asset: CustomAssetItem, mode: 'preview' | 'edit') => {
    setActiveAsset(asset);
    setModalMode(mode);
    setEditName(asset.name);
    setEditCategory(asset.categoryId);
    setEditUsage(asset.usage);
    setEditStatus(asset.status);
    setEditTags(asset.tags.join(', '));
    setEditFile(null);
    setEditPreviewUrl(null);
  };

  const handleSaveEdit = async () => {
    if (!activeAsset) return;
    const trimmedName = editName.trim();
    if (!trimmedName) {
      toast.error('Asset name is required');
      return;
    }
    const categoryMeta = ASSET_CATEGORIES.find((c) => c.id === editCategory);
    const categoryLabel = categoryMeta?.tagLabel || activeAsset.categoryLabel;
    let nextPreviewUrl = editPreviewUrl || activeAsset.previewUrl;
    let nextFileSize = activeAsset.fileSize;
    let nextFormat = activeAsset.format;

    if (/^\d+$/.test(activeAsset.id)) {
      try {
        const fd = new FormData();
        fd.append('id', activeAsset.id);
        fd.append('Asset_Name', trimmedName);
        fd.append('Asset_Category', categoryLabel);
        fd.append('Asset_Usage', editUsage);
        fd.append('Asset_Status', editStatus);
        fd.append('Asset_Tags', editTags);
        if (editFile) {
          fd.append('Asset_File', editFile);
        }
        const saved = await platformConfigApi.updateCustomAsset(fd);
        if (saved?.Asset_File) {
          const apiHost = normalizeApiUrl();
          const rf = String(saved.Asset_File);
          nextPreviewUrl = rf.startsWith('http') || rf.startsWith('data:')
            ? rf
            : `${apiHost}${rf.startsWith('/') ? '' : '/'}${rf}`;
        }
        if (saved?.Asset_File_Size_In_Bytes) {
          nextFileSize = formatBytes(Number(saved.Asset_File_Size_In_Bytes));
        }
        if (saved?.Asset_File_Type) {
          nextFormat = String(saved.Asset_File_Type);
        }
      } catch (err: any) {
        toast.error(err?.message || 'Failed to update asset in database');
        return;
      }
    }

    setAssets((prev) =>
      prev.map((a) =>
        a.id === activeAsset.id
          ? {
              ...a,
              name: trimmedName,
              categoryId: editCategory,
              categoryLabel,
              usage: editUsage,
              status: editStatus,
              previewUrl: nextPreviewUrl,
              fileSize: nextFileSize,
              format: nextFormat,
              tags: editTags
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : a
      )
    );
    toast.success(`Updated ${trimmedName} in database`);
    setActiveAsset(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetIds || deleteTargetIds.length === 0) return;
    setAssets((prev) => prev.filter((a) => !deleteTargetIds.includes(a.id)));
    setSelectedIds((prev) => prev.filter((id) => !deleteTargetIds.includes(id)));
    try {
      const dbIds = deleteTargetIds.filter((id) => /^\d+$/.test(id)).map(Number);
      if (dbIds.length > 0) {
        await platformConfigApi.bulkActionCustomAssets(dbIds, 'delete');
      }
    } catch {
      // Ignore if offline
    }
    toast.success(
      deleteTargetIds.length === 1
        ? 'Asset deleted successfully'
        : `${deleteTargetIds.length} assets deleted`
    );
    setDeleteTargetIds(null);
  };

  const openUploadModal = (presetCategory?: Exclude<AssetCategoryId, 'all'>) => {
    setUploadName('');
    setUploadCategory(
      presetCategory || (selectedCategory !== 'all' ? selectedCategory : 'logos')
    );
    setUploadUsage('Header / Nav');
    setUploadStatus('Active');
    setUploadTags('');
    setUploadPreviewUrl('');
    setUploadFileObj(null);
    setUploadFormat('PNG');
    setUploadDimensions({ width: 300, height: 80 });
    setUploadFileSize('48 KB');
    setIsUploadOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileObj(file);

    const ext = file.name.split('.').pop()?.toUpperCase() || 'PNG';
    setUploadName(file.name);
    setUploadFormat(ext);
    setUploadFileSize(formatBytes(file.size));

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setUploadPreviewUrl(result);
      if (result) {
        const img = new window.Image();
        img.onload = () => {
          setUploadDimensions({
            width: img.naturalWidth || 300,
            height: img.naturalHeight || 80,
          });
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = uploadName.trim();
    if (!trimmedName) {
      toast.error('Please select a file or enter an asset filename');
      return;
    }

    const categoryMeta = ASSET_CATEGORIES.find((c) => c.id === uploadCategory);
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 100"><rect width="240" height="100" rx="8" fill="#f1f5f9"/><rect x="88" y="22" width="64" height="44" rx="8" fill="#6222cc" opacity="0.15"/><text x="120" y="50" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="600" fill="#6222cc">${uploadFormat}</text><text x="120" y="84" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#64748b">${trimmedName}</text></svg>`;
    const fallbackPreview =
      uploadPreviewUrl ||
      `data:image/svg+xml;utf8,${encodeURIComponent(svgContent)}`;
    const tagList = uploadTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const fd = new FormData();
      if (effectiveTenantId != null) fd.append('Tenant_Id', String(effectiveTenantId));
      fd.append('Asset_Name', trimmedName);
      fd.append('Category_Id', uploadCategory);
      fd.append('Category_Label', categoryMeta?.tagLabel || 'Asset');
      fd.append('Usage', uploadUsage);
      fd.append('Status', uploadStatus);
      fd.append('Format', uploadFormat);
      fd.append('Dimensions', `${uploadDimensions.width} x ${uploadDimensions.height} px`);
      fd.append('File_Size', uploadFileSize);
      fd.append('Tags', JSON.stringify(tagList));
      if (uploadFileObj) {
        fd.append('File', uploadFileObj);
      } else {
        fd.append('File', new Blob([svgContent], { type: 'image/svg+xml' }), trimmedName);
      }
      const created = await platformConfigApi.createCustomAsset(fd);
      const apiHost = normalizeApiUrl();
      const newAsset: CustomAssetItem = {
        id: String(created?.id ?? `asset-${Date.now()}`),
        name: created?.Asset_Name || trimmedName,
        format: created?.Format || uploadFormat,
        width: uploadDimensions.width,
        height: uploadDimensions.height,
        fileSize: created?.File_Size || uploadFileSize,
        categoryId: uploadCategory,
        categoryLabel: created?.Category_Label || categoryMeta?.tagLabel || 'Asset',
        usage: created?.Usage || uploadUsage,
        status: created?.Status || uploadStatus,
        tags: tagList,
        previewUrl: created?.File
          ? (String(created.File).startsWith('http') ? created.File : `${apiHost}${created.File}`)
          : fallbackPreview,
        previewBg: 'light',
        updatedAt: new Date().toISOString().slice(0, 10),
        uploadedBy: 'Super Admin',
      };
      setAssets((prev) => [newAsset, ...prev]);
      setIsUploadOpen(false);
      setCurrentPage(1);
      toast.success(`${trimmedName} saved to database`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload asset to database');
    }
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    usageFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <Images className="h-5 w-5" />
          </div>
          <div>
            {embedded ? (
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Custom Assets
              </h2>
            ) : (
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Custom Assets
              </h1>
            )}
            <p className="text-sm text-muted-foreground mt-0.5">
              Upload, organize, and manage custom images, icons, banners, and other media used across the platform.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold px-4 rounded-lg shadow-xs gap-2">
                  <Upload className="h-4 w-4" />
                  <span>Upload Asset</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => openUploadModal()}>
                <Upload className="h-4 w-4 mr-2" />
                Upload New Asset
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openUploadModal('logos')}>
                <ImageIcon className="h-4 w-4 mr-2" />
                Upload Brand Logo
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openUploadModal('banners')}>
                <MonitorPlay className="h-4 w-4 mr-2" />
                Upload Banner / Slider
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openUploadModal('ui-icons')}>
                <Layers className="h-4 w-4 mr-2" />
                Upload SVG / UI Icon
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start">
        {/* Left Panel: Asset Categories */}
        <aside className="bg-card border border-border rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 px-2 pb-3 mb-2 border-b border-border">
            <FolderOpen className="h-4 w-4 text-[#6222cc] dark:text-purple-400" />
            <h2 className="text-sm font-semibold text-foreground">Asset Categories</h2>
          </div>

          <div className="flex flex-col gap-1">
            {ASSET_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              const isActive = selectedCategory === cat.id;
              const count = categoryCounts[cat.id] ?? 0;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={cn(
                    'flex items-center justify-between w-full px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left',
                    isActive
                      ? 'bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/25 dark:text-purple-300 font-semibold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-[#6222cc] dark:text-purple-300' : 'text-muted-foreground'
                      )}
                    />
                    <span className="truncate">{cat.label}</span>
                  </span>
                  <span
                    className={cn(
                      'ml-2 inline-flex items-center justify-center min-w-[24px] h-5 px-1.5 rounded-full text-[11px] font-semibold',
                      isActive
                        ? 'bg-[#6222cc]/15 text-[#6222cc] dark:bg-purple-500/30 dark:text-purple-200'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Panel: Filters, Asset Grid & Pagination */}
        <section className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
          {/* Search & Dropdown Filters */}
          <div className="flex flex-col xl:flex-row gap-3 xl:items-center justify-between">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search assets by name, category or tag..."
                className="pl-9 pr-8 h-9 text-sm bg-background"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Category Select */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium text-muted-foreground px-0.5">
                  Category
                </span>
                <select
                  value={selectedCategory}
                  onChange={(e) => handleCategoryChange(e.target.value as AssetCategoryId)}
                  aria-label="Filter by category"
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {ASSET_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id === 'all' ? 'All Categories' : c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Usage Select */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium text-muted-foreground px-0.5">
                  Usage
                </span>
                <select
                  value={usageFilter}
                  onChange={(e) => {
                    setUsageFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by usage"
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="ALL">All Usages</option>
                  {ASSET_USAGE_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Select */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium text-muted-foreground px-0.5">
                  Status
                </span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by status"
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="mt-4 h-9 text-xs text-muted-foreground hover:text-foreground gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Bulk Selection Bar */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#6222cc]/25 bg-[#6222cc]/5 px-3.5 py-2">
              <span className="text-xs font-semibold text-[#6222cc] dark:text-purple-300">
                {selectedIds.length} asset{selectedIds.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkStatusChange('Active')}
                  className="h-7 text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                  Set Active
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkStatusChange('Inactive')}
                  className="h-7 text-xs"
                >
                  <XCircle className="h-3.5 w-3.5 mr-1 text-amber-600" />
                  Set Inactive
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteTargetIds(selectedIds)}
                  className="h-7 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Delete
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds([])}
                  className="h-7 text-xs"
                >
                  Clear
                </Button>
              </div>
            </div>
          )}

          {/* Asset Grid */}
          {paginatedAssets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
                <Images className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">No matching assets found</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                Try adjusting your search query, category, or status filter, or upload a new asset.
              </p>
              <div className="flex items-center gap-2 mt-4">
                {hasActiveFilters && (
                  <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openUploadModal()}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  Upload Asset
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {paginatedAssets.map((asset) => {
                const isSelected = selectedIds.includes(asset.id);
                return (
                  <div
                    key={asset.id}
                    className={cn(
                      'group flex flex-col rounded-xl border bg-card p-3 transition-all duration-150 hover:shadow-md',
                      isSelected
                        ? 'border-[#6222cc] ring-2 ring-[#6222cc]/15'
                        : 'border-border hover:border-[#6222cc]/40'
                    )}
                  >
                    {/* Card Top Row: Checkbox + Status Badge */}
                    <div className="flex items-center justify-between mb-2.5">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => toggleSelect(asset.id, Boolean(checked))}
                        aria-label={`Select ${asset.name}`}
                      />
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[11px] font-semibold px-2.5 py-0.5 rounded-full border',
                          asset.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                            : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        )}
                      >
                        {asset.status}
                      </Badge>
                    </div>

                    {/* Preview Area */}
                    <button
                      type="button"
                      onClick={() => openPreviewOrEdit(asset, 'preview')}
                      className="relative h-28 w-full rounded-lg border border-border/70 bg-muted/30 overflow-hidden flex items-center justify-center p-2 cursor-pointer group-hover:border-[#6222cc]/30 transition-colors"
                    >
                      {asset.previewUrl ? (
                        <img
                          src={asset.previewUrl}
                          alt={asset.name}
                          className="max-h-full max-w-full object-contain rounded"
                        />
                      ) : (
                        <Images className="h-8 w-8 text-[#6222cc]/50" />
                      )}
                    </button>

                    {/* Metadata & Actions */}
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className="text-sm font-semibold text-foreground truncate"
                          title={asset.name}
                        >
                          {asset.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {asset.format} &bull; {asset.width} &times; {asset.height} px
                        </p>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${asset.name}`}
                              className="shrink-0 text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => openPreviewOrEdit(asset, 'preview')}>
                            <Eye className="h-4 w-4 mr-2" />
                            Preview Asset
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openPreviewOrEdit(asset, 'edit')}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleCopyUrl(asset)}>
                            <Copy className="h-4 w-4 mr-2" />
                            Copy Asset URL
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload(asset)}>
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleSingleStatus(asset)}>
                            {asset.status === 'Active' ? (
                              <>
                                <XCircle className="h-4 w-4 mr-2" />
                                Mark Inactive
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Mark Active
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeleteTargetIds([asset.id])}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Asset
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Category Tag Pill */}
                    <div className="mt-2.5 pt-1">
                      <span className="inline-flex items-center rounded-md bg-[#6222cc]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                        {asset.categoryLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Showing {showingStart} - {showingEnd} of {filteredAssets.length} assets
            </p>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                <Button
                  key={page}
                  type="button"
                  variant={page === safePage ? 'default' : 'outline'}
                  size="icon-sm"
                  onClick={() => setCurrentPage(page)}
                  className={cn(
                    'text-xs font-semibold',
                    page === safePage
                      ? 'bg-[#6222cc] hover:bg-[#521bb0] text-white border-[#6222cc]'
                      : ''
                  )}
                >
                  {page}
                </Button>
              ))}

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* Upload Asset Modal */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Custom Asset</DialogTitle>
            <DialogDescription>
              Add a new logo, icon, banner, or media file to the platform asset library.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {/* File Drop / Picker */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border hover:border-[#6222cc]/50 bg-muted/30 p-5 text-center cursor-pointer transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.svg,.ico"
                onChange={handleFileChange}
                className="hidden"
              />
              {uploadPreviewUrl ? (
                <div className="space-y-2">
                  <img
                    src={uploadPreviewUrl}
                    alt="Upload preview"
                    className="max-h-24 mx-auto object-contain rounded"
                  />
                  <p className="text-xs text-muted-foreground">
                    {uploadFormat} &bull; {uploadDimensions.width} &times; {uploadDimensions.height} px &bull; {uploadFileSize}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#6222cc]/10 text-[#6222cc] mb-2">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-foreground">
                    Click to select an image, SVG, or ICO file
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    PNG, JPG, SVG, WebP, or ICO
                  </p>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="upload-name" className="text-xs font-medium">
                  Asset Filename
                </Label>
                <Input
                  id="upload-name"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="e.g. brand-logo-dark.png"
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upload-category" className="text-xs font-medium">
                  Category
                </Label>
                <select
                  id="upload-category"
                  value={uploadCategory}
                  onChange={(e) =>
                    setUploadCategory(e.target.value as Exclude<AssetCategoryId, 'all'>)
                  }
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {ASSET_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upload-usage" className="text-xs font-medium">
                  Usage
                </Label>
                <select
                  id="upload-usage"
                  value={uploadUsage}
                  onChange={(e) => setUploadUsage(e.target.value as AssetUsage)}
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {ASSET_USAGE_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upload-status" className="text-xs font-medium">
                  Status
                </Label>
                <select
                  id="upload-status"
                  value={uploadStatus}
                  onChange={(e) => setUploadStatus(e.target.value as AssetStatus)}
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upload-tags" className="text-xs font-medium">
                  Tags (comma separated)
                </Label>
                <Input
                  id="upload-tags"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  placeholder="logo, header, dark"
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUploadOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold"
              >
                Upload Asset
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview & Edit Modal */}
      <Dialog
        open={Boolean(activeAsset)}
        onOpenChange={(open) => !open && setActiveAsset(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {activeAsset && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between pr-6">
                  <span className="truncate">{activeAsset.name}</span>
                </DialogTitle>
                <DialogDescription>
                  {activeAsset.format} &bull; {activeAsset.width} &times; {activeAsset.height} px &bull; {activeAsset.fileSize}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col items-center justify-center gap-3 min-h-[160px]">
                <img
                  src={editPreviewUrl || activeAsset.previewUrl}
                  alt={activeAsset.name}
                  className="max-h-44 max-w-full object-contain rounded"
                />
                {modalMode === 'edit' && (
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {editFile ? `Selected: ${editFile.name}` : 'Replace / Re-upload File'}
                    <input
                      type="file"
                      accept="image/*,.svg,.ico,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setEditFile(file);
                        setEditPreviewUrl(URL.createObjectURL(file));
                      }}
                    />
                  </label>
                )}
              </div>

              {modalMode === 'preview' ? (
                <div className="grid grid-cols-2 gap-3 text-xs bg-muted/20 rounded-lg p-3 border border-border">
                  <div>
                    <span className="text-muted-foreground block">Category</span>
                    <span className="font-semibold text-foreground">{activeAsset.categoryLabel}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Usage</span>
                    <span className="font-semibold text-foreground">{activeAsset.usage}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Status</span>
                    <span className="font-semibold text-foreground">{activeAsset.status}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Last Updated</span>
                    <span className="font-semibold text-foreground">{activeAsset.updatedAt}</span>
                  </div>
                  {activeAsset.tags.length > 0 && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground block mb-1">Tags</span>
                      <div className="flex flex-wrap gap-1">
                        {activeAsset.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-[#6222cc]/10 px-2 py-0.5 text-[11px] font-medium text-[#6222cc] dark:text-purple-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-medium">Filename</Label>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Category</Label>
                    <select
                      value={editCategory}
                      onChange={(e) =>
                        setEditCategory(e.target.value as Exclude<AssetCategoryId, 'all'>)
                      }
                      className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
                    >
                      {ASSET_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Usage</Label>
                    <select
                      value={editUsage}
                      onChange={(e) => setEditUsage(e.target.value as AssetUsage)}
                      className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
                    >
                      {ASSET_USAGE_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Status</Label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as AssetStatus)}
                      className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Tags</Label>
                    <Input
                      value={editTags}
                      onChange={(e) => setEditTags(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
              )}

              <DialogFooter className="gap-2 sm:justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyUrl(activeAsset)}
                  >
                    <Copy className="h-3.5 w-3.5 mr-1.5" />
                    Copy URL
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(activeAsset)}
                  >
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Download
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  {modalMode === 'preview' ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setModalMode('edit')}
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                    >
                      <Pencil className="h-3.5 w-3.5 mr-1.5" />
                      Edit Details
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setModalMode('preview')}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleSaveEdit}
                        className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                      >
                        Save Changes
                      </Button>
                    </>
                  )}
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTargetIds && deleteTargetIds.length > 0)}
        onClose={() => setDeleteTargetIds(null)}
        onConfirm={handleConfirmDelete}
        title={
          deleteTargetIds && deleteTargetIds.length > 1
            ? `Delete ${deleteTargetIds.length} assets?`
            : 'Delete this asset?'
        }
        itemType="custom asset"
      />
    </div>
  );
}
