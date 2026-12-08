'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  FileText,
  Folder,
  HelpCircle,
  Layers,
  History,
  CheckCircle2,
  Settings,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Eye,
  SquarePen,
  ChevronDown,
  ChevronRight,
  Calendar,
  Link2,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';

type KbTab =
  | 'Articles'
  | 'Categories'
  | 'FAQs'
  | 'Content Types'
  | 'Versions'
  | 'Approvals'
  | 'Settings';

interface KbCategory {
  id: string;
  name: string;
  count: number;
  children?: Array<{ id: string; name: string; count: number }>;
}

interface KbArticle {
  id: string;
  title: string;
  category: string;
  parentGroup: string;
  status: 'Published' | 'Draft';
  version: string;
  updatedOn: string;
  intro: string;
  steps: string[];
  relatedTitles: string[];
}

const INITIAL_CATEGORIES: KbCategory[] = [
  {
    id: 'cat-1',
    name: 'Getting Started',
    count: 6,
    children: [
      { id: 'cat-1a', name: 'Account Setup', count: 3 },
      { id: 'cat-1b', name: 'User Management', count: 3 },
    ],
  },
  {
    id: 'cat-2',
    name: 'Product Guides',
    count: 12,
    children: [
      { id: 'cat-2a', name: 'Pegatto Education', count: 4 },
      { id: 'cat-2b', name: 'Pegatto IT', count: 3 },
      { id: 'cat-2c', name: 'Pegatto People', count: 2 },
      { id: 'cat-2d', name: 'Pegatto Retail', count: 2 },
      { id: 'cat-2e', name: 'Pegatto Real Estate', count: 1 },
    ],
  },
  { id: 'cat-3', name: 'How To', count: 8 },
  { id: 'cat-4', name: 'Troubleshooting', count: 10 },
  { id: 'cat-5', name: 'FAQs', count: 15 },
  { id: 'cat-6', name: 'Release Notes', count: 4 },
];

const INITIAL_ARTICLES: KbArticle[] = [
  {
    id: 'art-1',
    title: 'How to Create a Tenant',
    category: 'Getting Started',
    parentGroup: 'Getting Started',
    status: 'Published',
    version: '1.2',
    updatedOn: '30 Nov 2026',
    intro: 'Follow these steps to create a new tenant in Pegatto.',
    steps: [
      'Go to Tenant Management.',
      'Click Create Tenant.',
      'Enter tenant details (Name, Domain, Admin User, Plan).',
      'Select the required products and modules.',
      'Click Save to activate the tenant.',
    ],
    relatedTitles: ['Add and Manage Users', 'Role and Access Control', 'Configure Basic Settings'],
  },
  {
    id: 'art-2',
    title: 'Add and Manage Users',
    category: 'User Management',
    parentGroup: 'Getting Started',
    status: 'Published',
    version: '1.4',
    updatedOn: '29 Nov 2026',
    intro: 'Learn how to invite internal administrators, assign roles, and manage access.',
    steps: [
      'Navigate to User & Access Management → Internal Users.',
      'Click Add User and fill in the user email and role.',
      'Choose product-level or partner-level permissions.',
      'Send the activation invite and confirm MFA policy.',
    ],
    relatedTitles: ['Role and Access Control', 'Reset User Password', 'How to Create a Tenant'],
  },
  {
    id: 'art-3',
    title: 'Configure Basic Settings',
    category: 'Account Setup',
    parentGroup: 'Getting Started',
    status: 'Draft',
    version: '0.9',
    updatedOn: '28 Nov 2026',
    intro: 'Configure organization profile, branding, timezone, and default currency.',
    steps: [
      'Open Settings Module → Company Details.',
      'Upload the organization logo and enter GST / tax registration details.',
      'Select default timezone and currency format.',
      'Save changes to apply across all tenant portals.',
    ],
    relatedTitles: ['How to Create a Tenant', 'Tenant Activation Guide'],
  },
  {
    id: 'art-4',
    title: 'Reset User Password',
    category: 'User Management',
    parentGroup: 'Getting Started',
    status: 'Published',
    version: '1.1',
    updatedOn: '27 Nov 2026',
    intro: 'Trigger a secure password reset link for locked-out tenant or internal users.',
    steps: [
      'Locate the user in Internal Users or Customer Accounts.',
      'Click Actions → Send Password Reset Email.',
      'Verify the user completes MFA verification on next sign-in.',
    ],
    relatedTitles: ['Add and Manage Users', 'Role and Access Control'],
  },
  {
    id: 'art-5',
    title: 'Role and Access Control',
    category: 'Account Setup',
    parentGroup: 'Getting Started',
    status: 'Published',
    version: '2.0',
    updatedOn: '26 Nov 2026',
    intro: 'Define granular RBAC roles and approval workflows for SuperAdmin teams.',
    steps: [
      'Go to User & Access Management → Roles & Permissions.',
      'Create or select a role template.',
      'Toggle module-level view, create, edit, and approve permissions.',
      'Assign the role to an Access Group.',
    ],
    relatedTitles: ['Add and Manage Users', 'How to Create a Tenant'],
  },
  {
    id: 'art-6',
    title: 'Tenant Activation Guide',
    category: 'Getting Started',
    parentGroup: 'Getting Started',
    status: 'Published',
    version: '1.3',
    updatedOn: '25 Nov 2026',
    intro: 'Verify payment confirmation, provision database instances, and issue license keys.',
    steps: [
      'Open Purchase & Activation → Activation Queue.',
      'Review pending activation request and verify payment status.',
      'Click Approve & Provision to generate the live tenant workspace.',
    ],
    relatedTitles: ['How to Create a Tenant', 'Configure Basic Settings'],
  },
];

const FAQS_LIST = [
  { q: 'How do I provision a new tenant instance?', a: 'Use Tenant Management → Create Tenant or approve a request in Purchase & Activation → Activation Queue.' },
  { q: 'How are SLA escalation timers calculated?', a: 'SLA timers follow the Business Hours and Holidays configured under SLA Configuration.' },
  { q: 'Can partners access Knowledge Base guides?', a: 'Yes, published guides under Product Guides and Partner Support are visible in the Partner Portal.' },
];

export function KnowledgeBaseScreen() {
  const [activeTab, setActiveTab] = useState<KbTab>('Articles');
  const [categories, setCategories] = useState<KbCategory[]>(INITIAL_CATEGORIES);
  const [articles, setArticles] = useState<KbArticle[]>(INITIAL_ARTICLES);

  const [expandedCats, setExpandedCats] = useState<string[]>(['cat-1', 'cat-2']);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Published' | 'Draft'>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState<string>(INITIAL_ARTICLES[0].id);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals
  const [previewOpen, setPreviewOpen] = useState(false);
  const [articleFormOpen, setArticleFormOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<KbArticle | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<KbArticle | null>(null);

  const [articleForm, setArticleForm] = useState({
    title: '',
    category: 'Getting Started',
    status: 'Published' as 'Published' | 'Draft',
    version: '1.0',
    intro: '',
    stepsText: '',
  });

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (
        selectedCategoryFilter &&
        a.category !== selectedCategoryFilter &&
        a.parentGroup !== selectedCategoryFilter
      ) {
        return false;
      }
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [articles, selectedCategoryFilter, statusFilter, searchQuery]);

  const activeArticle =
    articles.find((a) => a.id === selectedArticleId) || filteredArticles[0] || articles[0];

  const openCreateArticle = () => {
    setEditingArticle(null);
    setArticleForm({
      title: '',
      category: 'Getting Started',
      status: 'Published',
      version: '1.0',
      intro: '',
      stepsText: '',
    });
    setArticleFormOpen(true);
  };

  const openEditArticle = (art: KbArticle) => {
    setEditingArticle(art);
    setArticleForm({
      title: art.title,
      category: art.category,
      status: art.status,
      version: art.version,
      intro: art.intro,
      stepsText: art.steps.join('\n'),
    });
    setOpenMenuId(null);
    setArticleFormOpen(true);
  };

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleForm.title.trim()) {
      toast.error('Article Title is required');
      return;
    }
    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const steps = articleForm.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingArticle) {
      setArticles((prev) =>
        prev.map((a) =>
          a.id === editingArticle.id
            ? {
                ...a,
                title: articleForm.title.trim(),
                category: articleForm.category,
                status: articleForm.status,
                version: articleForm.version,
                updatedOn: today,
                intro: articleForm.intro.trim(),
                steps: steps.length > 0 ? steps : a.steps,
              }
            : a
        )
      );
      toast.success(`Updated article "${articleForm.title.trim()}"`);
    } else {
      const created: KbArticle = {
        id: `art-${Date.now()}`,
        title: articleForm.title.trim(),
        category: articleForm.category,
        parentGroup: articleForm.category,
        status: articleForm.status,
        version: articleForm.version || '1.0',
        updatedOn: today,
        intro: articleForm.intro.trim() || 'Follow these instructions to complete the task.',
        steps: steps.length > 0 ? steps : ['Open the module.', 'Configure required fields.', 'Click Save.'],
        relatedTitles: ['How to Create a Tenant', 'Add and Manage Users'],
      };
      setArticles((prev) => [created, ...prev]);
      setSelectedArticleId(created.id);
      toast.success(`Created article "${created.title}"`);
    }
    setArticleFormOpen(false);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      toast.error('Category name is required');
      return;
    }
    setCategories((prev) => [
      ...prev,
      { id: `cat-${Date.now()}`, name: newCategoryName.trim(), count: 0 },
    ]);
    toast.success(`Added category "${newCategoryName.trim()}"`);
    setNewCategoryName('');
    setCategoryModalOpen(false);
  };

  const toggleCatExpand = (id: string) => {
    setExpandedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allSelected =
    filteredArticles.length > 0 && filteredArticles.every((a) => selectedIds.includes(a.id));

  return (
    <div
      className="flex flex-col gap-4 w-full pb-8"
      onClick={() => openMenuId && setOpenMenuId(null)}
    >
      {/* 1. Header */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
          <BookOpen className="h-5 w-5 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Knowledge Base
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Create, organize and manage help articles, guides, FAQs and how-to documents.
          </p>
        </div>
      </div>

      {/* 2. Tabs Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-0">
        {(
          [
            { key: 'Articles', icon: <FileText className="h-4 w-4 text-[#6222cc]" /> },
            { key: 'Categories', icon: <Folder className="h-4 w-4 text-slate-600" /> },
            { key: 'FAQs', icon: <HelpCircle className="h-4 w-4 text-slate-600" /> },
            { key: 'Content Types', icon: <Layers className="h-4 w-4 text-slate-600" /> },
            { key: 'Versions', icon: <History className="h-4 w-4 text-slate-600" /> },
            { key: 'Approvals', icon: <CheckCircle2 className="h-4 w-4 text-slate-600" /> },
            { key: 'Settings', icon: <Settings className="h-4 w-4 text-slate-600" /> },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-xs rounded-t-lg border border-b-0 transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-[#6222cc] font-bold border-b-2 border-b-[#6222cc] -mb-px shadow-2xs'
                  : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold hover:bg-white'
              )}
            >
              {tab.icon}
              <span>{tab.key}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Articles Tab (3-column layout) */}
      {activeTab === 'Articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Column 1: Categories Tree (3 cols) */}
          <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#6222cc]" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Categories
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCategoryModalOpen(true)}
                className="h-7 px-2.5 text-[11px] font-semibold border-[#6222cc]/40 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
              >
                + Add Category
              </Button>
            </div>

            <div className="space-y-1 text-xs">
              {categories.map((cat) => {
                const isExpanded = expandedCats.includes(cat.id);
                const hasChildren = Boolean(cat.children && cat.children.length > 0);
                const isCatActive =
                  selectedCategoryFilter === cat.name ||
                  (!selectedCategoryFilter && cat.name === 'Getting Started');

                return (
                  <div key={cat.id} className="space-y-0.5">
                    <div
                      onClick={() =>
                        setSelectedCategoryFilter((prev) => (prev === cat.name ? null : cat.name))
                      }
                      className={cn(
                        'flex items-center gap-1.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors',
                        isCatActive
                          ? 'bg-[#f3e8ff]/70 text-[#6222cc] font-bold'
                          : 'text-slate-800 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      )}
                    >
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCatExpand(cat.id);
                          }}
                          className="p-0.5 text-slate-500 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <Folder
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isCatActive ? 'text-[#6222cc]' : 'text-slate-500'
                        )}
                      />
                      <span className="truncate">
                        {cat.name} ({cat.count})
                      </span>
                    </div>

                    {hasChildren && isExpanded && (
                      <div className="pl-6 space-y-0.5">
                        {cat.children!.map((sub) => {
                          const isSubActive = selectedCategoryFilter === sub.name;
                          return (
                            <div
                              key={sub.id}
                              onClick={() =>
                                setSelectedCategoryFilter((prev) =>
                                  prev === sub.name ? null : sub.name
                                )
                              }
                              className={cn(
                                'flex items-center gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer text-xs',
                                isSubActive
                                  ? 'bg-[#f3e8ff]/70 text-[#6222cc] font-bold'
                                  : 'text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              )}
                            >
                              <Folder className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {sub.name} ({sub.count})
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 2: Articles Table (5 cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#6222cc]" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Articles ({filteredArticles.length})
                </h2>
              </div>
              <Button
                type="button"
                onClick={openCreateArticle}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs px-3 h-8 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Article
              </Button>
            </div>

            <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles..."
                  className="pl-8 h-8 text-xs rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setStatusFilter((s) =>
                    s === 'All' ? 'Published' : s === 'Published' ? 'Draft' : 'All'
                  )
                }
                title={`Status filter: ${statusFilter}`}
                className="h-8 w-8 rounded-lg border border-[#6222cc]/30 bg-purple-50/60 text-[#6222cc] flex items-center justify-center hover:bg-purple-100 cursor-pointer shrink-0"
              >
                <Filter className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                  <tr>
                    <th className="p-3 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? filteredArticles.map((a) => a.id) : []
                          )
                        }
                        className="rounded border-slate-300 text-[#6222cc] cursor-pointer"
                      />
                    </th>
                    <th className="p-3 font-bold">Article Title</th>
                    <th className="p-3 font-bold">Category</th>
                    <th className="p-3 font-bold">Status</th>
                    <th className="p-3 font-bold whitespace-nowrap">Updated On</th>
                    <th className="p-3 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredArticles.map((art) => {
                    const isSelected = activeArticle?.id === art.id;
                    const isChecked = selectedIds.includes(art.id);
                    return (
                      <tr
                        key={art.id}
                        onClick={() => setSelectedArticleId(art.id)}
                        className={cn(
                          'hover:bg-purple-50/30 cursor-pointer transition-colors',
                          isSelected && 'bg-[#f6f2fe] dark:bg-purple-950/30'
                        )}
                      >
                        <td
                          className="p-3 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIds((prev) =>
                              prev.includes(art.id)
                                ? prev.filter((x) => x !== art.id)
                                : [...prev, art.id]
                            );
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="rounded border-slate-300 text-[#6222cc] cursor-pointer"
                          />
                        </td>
                        <td className="p-3 font-bold text-[#6222cc]">{art.title}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                              art.category === 'Getting Started'
                                ? 'bg-purple-100 text-[#6222cc]'
                                : 'bg-blue-100 text-blue-700'
                            )}
                          >
                            {art.category}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                              art.status === 'Published'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'
                            )}
                          >
                            {art.status}
                          </span>
                        </td>
                        <td className="p-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {art.updatedOn}
                        </td>
                        <td
                          className="p-3 text-center relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === art.id ? null : art.id))
                            }
                            className="p-1 text-slate-900 dark:text-slate-100 hover:text-[#6222cc] cursor-pointer shrink-0"
                          >
                            <MoreVertical className="h-4 w-4 stroke-[2.2] shrink-0" />
                          </button>

                          {openMenuId === art.id && (
                            <div className="absolute right-3 top-9 w-36 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1 z-50 flex flex-col text-left text-xs">
                              <button
                                type="button"
                                onClick={() => openEditArticle(art)}
                                className="block w-full text-left px-3 py-1.5 hover:bg-purple-50 text-slate-700 cursor-pointer"
                              >
                                Edit Article
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setArticles((prev) =>
                                    prev.map((x) =>
                                      x.id === art.id
                                        ? {
                                            ...x,
                                            status:
                                              x.status === 'Published' ? 'Draft' : 'Published',
                                          }
                                        : x
                                    )
                                  );
                                  setOpenMenuId(null);
                                }}
                                className="block w-full text-left px-3 py-1.5 hover:bg-purple-50 text-slate-700 cursor-pointer"
                              >
                                Toggle Status
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteTarget(art);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-rose-50 text-rose-600 border-t border-slate-100 flex items-center gap-1.5 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400">
              Showing {filteredArticles.length === 0 ? 0 : 1} – {filteredArticles.length} of{' '}
              {filteredArticles.length} articles
            </div>
          </div>

          {/* Column 3: Article Details (4 cols) */}
          {activeArticle && (
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <SquarePen className="h-4 w-4 text-[#6222cc]" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Article Details
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewOpen(true)}
                    className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openEditArticle(activeArticle)}
                    className="h-7 px-2.5 text-xs bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1 cursor-pointer"
                  >
                    <SquarePen className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {activeArticle.title}
                  </h3>
                  <span
                    className={cn(
                      'px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0',
                      activeArticle.status === 'Published'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    )}
                  >
                    {activeArticle.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Folder className="h-3.5 w-3.5" />
                    {activeArticle.category}
                  </span>
                  <span>|</span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    Version: {activeArticle.version}
                  </span>
                  <span>|</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Updated: {activeArticle.updatedOn}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="px-3 py-1.5 rounded-lg bg-[#f5f2ff] dark:bg-purple-950/40 text-xs font-bold text-slate-900 dark:text-slate-100">
                  Article Content
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">{activeArticle.intro}</p>
                <div className="space-y-2">
                  {activeArticle.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs">
                      <span className="w-5 h-5 rounded-full bg-[#6222cc] text-white font-bold flex items-center justify-center text-[11px] shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200 leading-relaxed">
                        {step}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f5f2ff] dark:bg-purple-950/40 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Link2 className="h-3.5 w-3.5 text-[#6222cc]" />
                  <span>Related Articles</span>
                </div>
                <ul className="space-y-1.5 pl-4 list-disc text-xs text-[#6222cc]">
                  {activeArticle.relatedTitles.map((rel) => (
                    <li key={rel}>
                      <button
                        type="button"
                        onClick={() => {
                          const found = articles.find((a) => a.title === rel);
                          if (found) setSelectedArticleId(found.id);
                        }}
                        className="hover:underline font-medium cursor-pointer text-left"
                      >
                        {rel}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'Categories' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Knowledge Base Categories</h2>
            <Button size="sm" onClick={() => setCategoryModalOpen(true)} className="bg-[#6222cc] text-white text-xs h-8">
              + Add Category
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {categories.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                  <Folder className="h-4 w-4 text-[#6222cc]" />
                  {c.name}
                </div>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-[#6222cc] font-semibold">
                  {c.count} articles
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'FAQs' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Frequently Asked Questions</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {FAQS_LIST.map((f, i) => (
              <div key={i} className="py-3 space-y-1">
                <p className="font-bold text-slate-900 dark:text-slate-100">{f.q}</p>
                <p className="text-slate-600 dark:text-slate-400">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(activeTab === 'Content Types' ||
        activeTab === 'Versions' ||
        activeTab === 'Approvals' ||
        activeTab === 'Settings') && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3 text-xs">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{activeTab}</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Showing {articles.length} Knowledge Base articles across {categories.length} top-level categories.
          </p>
        </div>
      )}

      {/* Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{activeArticle?.title}</DialogTitle>
            <DialogDescription className="text-xs">
              {activeArticle?.category} • Version {activeArticle?.version} • Updated {activeArticle?.updatedOn}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <p className="text-slate-700 dark:text-slate-300">{activeArticle?.intro}</p>
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-800 dark:text-slate-200">
              {activeArticle?.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)} className="text-xs h-9">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Article Modal */}
      <Dialog open={articleFormOpen} onOpenChange={setArticleFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingArticle ? 'Edit Article' : 'Create Article'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveArticle} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Article Title *</label>
              <Input
                value={articleForm.title}
                onChange={(e) => setArticleForm((f) => ({ ...f, title: e.target.value }))}
                required
                className="h-9 text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <Input
                  value={articleForm.category}
                  onChange={(e) => setArticleForm((f) => ({ ...f, category: e.target.value }))}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Status</label>
                <select
                  value={articleForm.status}
                  onChange={(e) =>
                    setArticleForm((f) => ({
                      ...f,
                      status: e.target.value as 'Published' | 'Draft',
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Version</label>
                <Input
                  value={articleForm.version}
                  onChange={(e) => setArticleForm((f) => ({ ...f, version: e.target.value }))}
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Summary</label>
              <Input
                value={articleForm.intro}
                onChange={(e) => setArticleForm((f) => ({ ...f, intro: e.target.value }))}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Steps (one per line)</label>
              <textarea
                rows={4}
                value={articleForm.stepsText}
                onChange={(e) => setArticleForm((f) => ({ ...f, stepsText: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setArticleFormOpen(false)} className="text-xs h-9">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold">
                Save Article
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Category Modal */}
      <Dialog open={categoryModalOpen} onOpenChange={setCategoryModalOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Add Category</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCategory} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Category Name *</label>
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. API Integration Guides"
                className="h-9 text-xs"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCategoryModalOpen(false)} className="text-xs h-9">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold">
                Add
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          setArticles((prev) => prev.filter((x) => x.id !== deleteTarget.id));
          toast.success(`Deleted "${deleteTarget.title}"`);
          setDeleteTarget(null);
        }}
        title="Delete Article"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
