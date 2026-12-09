'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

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
  code?: string;
  children?: KbCategory[];
}

const STATUSES = ['Draft', 'Pending Approval', 'Approved', 'Rejected', 'Published', 'Archived'] as const;
type KbStatus = (typeof STATUSES)[number];
type WorkflowAction = 'Submit for approval' | 'Approve' | 'Reject' | 'Publish' | 'Archive';

type ContentKind = 'article' | 'faq';
type MasterStatus = 'Active' | 'Inactive';

interface ContentTypeFields {
  ContentType_Name: string;
  ContentType_Code: string;
  Content_Kind: ContentKind;
  Description: string;
  Display_Order: number;
  Status: MasterStatus;
}

interface ContentTypeRecord extends ContentTypeFields {
  id: string;
}

const EMPTY_CONTENT_TYPE: ContentTypeFields = {
  ContentType_Name: '',
  ContentType_Code: '',
  Content_Kind: 'article',
  Description: '',
  Display_Order: 0,
  Status: 'Active',
};

const INITIAL_CONTENT_TYPES: ContentTypeRecord[] = [
  ['how-to', 'How-To Guide', 'HOW_TO'],
  ['user-guide', 'User Guide', 'USER_GUIDE'],
  ['troubleshooting', 'Troubleshooting', 'TROUBLESHOOTING'],
  ['release-notes', 'Release Notes', 'RELEASE_NOTES'],
  ['faq', 'FAQ', 'FAQ'],
].map(([id, name, code], index) => ({
  ...EMPTY_CONTENT_TYPE,
  id,
  ContentType_Name: name,
  ContentType_Code: code,
  Content_Kind: id === 'faq' ? 'faq' : 'article',
  Display_Order: index,
}));
const VISIBILITIES = ['Internal', 'Public', 'All Customers', 'Product Customers', 'Selected Tenants'] as const;
type Visibility = (typeof VISIBILITIES)[number];
const SELECT_CLASS = 'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs';

function nextVersion(version: string) {
  return `1.${Number(version.split('.')[1] ?? 0) + 1}`;
}

function statusClass(status: KbStatus) {
  if (status === 'Published' || status === 'Approved') return 'bg-emerald-100 text-emerald-700';
  if (status === 'Rejected') return 'bg-rose-100 text-rose-700';
  if (status === 'Archived') return 'bg-slate-100 text-slate-700';
  return 'bg-amber-100 text-amber-700';
}

interface KbArticle {
  id: string;
  title: string;
  category: string;
  parentGroup: string;
  status: KbStatus;
  kind?: 'article' | 'faq';
  contentTypeId?: string;
  visibility?: Visibility;
  product?: string;
  tenant?: string;
  tags?: string;
  publishedVersion?: string;
  archivedDraft?: boolean;
  reviewer?: string;
  remarks?: string;
  decision?: 'Approved' | 'Rejected';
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
    children: [
      { id: 'cat-1a', name: 'Account Setup' },
      { id: 'cat-1b', name: 'User Management' },
    ],
  },
  {
    id: 'cat-2',
    name: 'Product Guides',
    children: [
      { id: 'cat-2a', name: 'Pegatto Education' },
      { id: 'cat-2b', name: 'Pegatto IT' },
      { id: 'cat-2c', name: 'Pegatto People' },
      { id: 'cat-2d', name: 'Pegatto Retail' },
      { id: 'cat-2e', name: 'Pegatto Real Estate' },
    ],
  },
  { id: 'cat-3', name: 'How To' },
  { id: 'cat-4', name: 'Troubleshooting' },
  { id: 'cat-5', name: 'FAQs' },
  { id: 'cat-6', name: 'Release Notes' },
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

const INITIAL_FAQS: KbArticle[] = FAQS_LIST.map((faq, index) => ({
  id: `faq-${index + 1}`,
  kind: 'faq',
  title: faq.q,
  category: 'FAQs',
  parentGroup: 'FAQs',
  status: 'Published',
  version: '1.0',
  publishedVersion: '1.0',
  updatedOn: '30 Nov 2026',
  intro: '',
  contentTypeId: 'faq',
  steps: [faq.a],
  relatedTitles: [],
}));

const WORKFLOW_STATUS: Record<WorkflowAction, KbStatus> = {
  'Submit for approval': 'Pending Approval',
  Approve: 'Approved',
  Reject: 'Rejected',
  Publish: 'Published',
  Archive: 'Archived',
};

export function KnowledgeBaseScreen() {
  const [activeTab, setActiveTab] = useState<KbTab>('Articles');
  const [categories, setCategories] = useState<KbCategory[]>(INITIAL_CATEGORIES);
  const [articles, setArticles] = useState<KbArticle[]>([
    ...INITIAL_ARTICLES.map((article) => ({
      ...article,
      contentTypeId: 'how-to',
      publishedVersion: article.status === 'Published' ? article.version : undefined,
    })),
    ...INITIAL_FAQS,
  ]);

  const [expandedCats, setExpandedCats] = useState<string[]>(['cat-1', 'cat-2']);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | KbStatus>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState<string>(INITIAL_ARTICLES[0].id);

  // Modals
  const [previewArticle, setPreviewArticle] = useState<KbArticle | null>(null);
  const [versionHistory, setVersionHistory] = useState<KbArticle[]>([]);
  const [comparison, setComparison] = useState<{ before: KbArticle; after: KbArticle } | null>(null);
  const [contentTypes, setContentTypes] = useState(INITIAL_CONTENT_TYPES);
  const [contentTypeEditor, setContentTypeEditor] = useState<(ContentTypeFields & { id?: string }) | null>(null);
  const [contentTypeFilter, setContentTypeFilter] = useState<'all' | ContentKind>('all');
  const [contentTypeSearch, setContentTypeSearch] = useState('');
  const [contentTypeError, setContentTypeError] = useState('');
  const [workflowTarget, setWorkflowTarget] = useState<{ item: KbArticle; action: WorkflowAction } | null>(null);
  const [workflowText, setWorkflowText] = useState('');
  const [settings, setSettings] = useState({
    enabled: true,
    articleApproval: true,
    faqApproval: true,
    autoPublish: false,
    customerSearch: true,
    relatedArticles: true,
  });
  const [defaultVisibility, setDefaultVisibility] = useState<Visibility>('Internal');
  const [formKind, setFormKind] = useState<'article' | 'faq'>('article');
  const [articleFormOpen, setArticleFormOpen] = useState(false);
  const [versionPickerOpen, setVersionPickerOpen] = useState(false);
  const [versionTargetId, setVersionTargetId] = useState('');
  const [editingArticle, setEditingArticle] = useState<KbArticle | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryCode, setNewCategoryCode] = useState('');
  const [newCategoryParent, setNewCategoryParent] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<KbArticle | null>(null);

  const [articleForm, setArticleForm] = useState({
    title: '',
    category: 'Getting Started',
    contentTypeId: '',
    visibility: 'Internal' as Visibility,
    product: '',
    tenant: '',
    tags: '',
    intro: '',
    stepsText: '',
  });

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (a.kind === 'faq') return false;
      if (
        selectedCategoryFilter &&
        a.category !== selectedCategoryFilter &&
        a.parentGroup !== selectedCategoryFilter
      ) {
        return false;
      }
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (q && ![a.title, a.category, a.intro, a.tags ?? '', ...a.steps].some((value) => value.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [articles, selectedCategoryFilter, statusFilter, searchQuery]);

  const activeArticle = filteredArticles.find((article) => article.id === selectedArticleId) || filteredArticles[0];
  const faqs = articles.filter((article) => article.kind === 'faq');
  const categoryOptions = categories.flatMap((category) => [
    { name: category.name, group: category.name },
    ...(category.children ?? []).map((child) => ({ name: child.name, group: category.name })),
  ]);

  const openCreateArticle = (kind: 'article' | 'faq' = 'article') => {
    setEditingArticle(null);
    setFormKind(kind);
    setArticleForm({
      title: '',
      category: kind === 'faq' ? 'FAQs' : 'Getting Started',
      contentTypeId: contentTypes.find((type) => type.Content_Kind === kind && type.Status === 'Active')?.id ?? '',
      visibility: defaultVisibility,
      product: '',
      tenant: '',
      tags: '',
      intro: '',
      stepsText: '',
    });
    setArticleFormOpen(true);
  };

  const openEditArticle = (art: KbArticle) => {
    if (art.status === 'Pending Approval') return;
    setEditingArticle(art);
    setFormKind(art.kind ?? 'article');
    setArticleForm({
      title: art.title,
      category: art.category,
      contentTypeId: art.contentTypeId ?? '',
      visibility: art.visibility ?? defaultVisibility,
      product: art.product ?? '',
      tenant: art.tenant ?? '',
      tags: art.tags ?? '',
      intro: art.intro,
      stepsText: art.steps.join('\n'),
    });
    setArticleFormOpen(true);
  };

  const hasEditableDraft = (item: KbArticle) =>
    item.status === 'Draft' || (item.status === 'Archived' && item.archivedDraft === true);

  const handleSaveArticle = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = articleForm.title.trim();
    const steps = articleForm.stepsText.split('\n').map((line) => line.trim()).filter(Boolean);
    const category = categoryOptions.find((option) => option.name === articleForm.category);
    const contentType = contentTypes.find((type) =>
      type.id === articleForm.contentTypeId && type.Content_Kind === formKind && type.Status === 'Active');
    if (!title || !steps.length || !category || !contentType) {
      toast.error('Enter a title, category, content type and content.');
      return;
    }
    const newRevision = editingArticle && !hasEditableDraft(editingArticle);
    const saved: KbArticle = {
      ...editingArticle,
      id: editingArticle?.id ?? crypto.randomUUID(),
      kind: formKind,
      title,
      category: category.name,
      parentGroup: category.group,
      status: 'Draft',
      archivedDraft: undefined,
      version: newRevision ? nextVersion(editingArticle.version) : editingArticle?.version ?? '1.0',
      updatedOn: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      contentTypeId: contentType.id,
      visibility: articleForm.visibility,
      product: articleForm.product.trim(),
      tenant: articleForm.visibility === 'Selected Tenants' ? articleForm.tenant : '',
      tags: articleForm.tags.trim(),
      intro: articleForm.intro.trim(),
      steps,
      relatedTitles: editingArticle?.relatedTitles ?? [],
      reviewer: undefined,
      remarks: undefined,
      decision: undefined,
    };
    if (newRevision) setVersionHistory((history) => [...history, editingArticle]);
    setArticles((items) => editingArticle ? items.map((item) => item.id === saved.id ? saved : item) : [saved, ...items]);
    setSelectedArticleId(saved.id);
    setArticleFormOpen(false);
    toast.success('Draft saved locally.');
  };

  const activeContentTypes = contentTypes.filter((type) => type.Content_Kind === formKind && type.Status === 'Active')
    .sort((first, second) => first.Display_Order - second.Display_Order);
  const visibleContentTypes = contentTypes.filter((type) => {
    const query = contentTypeSearch.trim().toLowerCase();
    return (contentTypeFilter === 'all' || type.Content_Kind === contentTypeFilter)
      && [type.ContentType_Name, type.ContentType_Code].some((value) => value.toLowerCase().includes(query));
  }).sort((first, second) => first.Display_Order - second.Display_Order);

  const openContentTypeEditor = (type?: ContentTypeRecord) => {
    setContentTypeError('');
    setContentTypeEditor(type ? { ...type } : { ...EMPTY_CONTENT_TYPE });
  };

  const saveContentType = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contentTypeEditor) return;
    const name = contentTypeEditor.ContentType_Name.trim();
    const code = contentTypeEditor.ContentType_Code.trim();
    const existing = contentTypes.find((type) => type.id === contentTypeEditor.id);
    if (!name || !code) {
      setContentTypeError('Enter a content type name and code.');
      return;
    }
    if (contentTypes.some((type) => type.id !== existing?.id && type.ContentType_Code === code)) {
      setContentTypeError('This code is already in use.');
      return;
    }
    if (existing && existing.Content_Kind !== contentTypeEditor.Content_Kind
      && articles.some((article) => article.contentTypeId === existing.id)) {
      setContentTypeError('This content type is assigned to existing content.');
      return;
    }
    const saved = { ...contentTypeEditor, ContentType_Name: name, ContentType_Code: code, id: existing?.id ?? crypto.randomUUID() };
    setContentTypes((types) => existing ? types.map((type) => type.id === saved.id ? saved : type) : [...types, saved]);
    setContentTypeEditor(null);
    toast.success('Content type saved locally.');
  };

  const approvalRequired = (article: KbArticle) => article.kind === 'faq' ? settings.faqApproval : settings.articleApproval;

  const workflowActions = (item: KbArticle): WorkflowAction[] => {
    if (item.status === 'Archived' || item.status === 'Pending Approval') return [];
    if (item.status === 'Draft') {
      return approvalRequired(item) ? ['Submit for approval', 'Archive'] : ['Submit for approval', 'Publish', 'Archive'];
    }
    return item.status === 'Approved' ? ['Publish', 'Archive'] : ['Archive'];
  };

  const openWorkflow = (item: KbArticle, action: WorkflowAction) => {
    setWorkflowText('');
    setWorkflowTarget({ item, action });
  };

  const applyWorkflow = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workflowTarget) return;
    const { item, action } = workflowTarget;
    const text = workflowText.trim();
    if ((action === 'Submit for approval' || action === 'Reject') && !text) return;
    const status = action === 'Approve' && settings.autoPublish ? 'Published' : WORKFLOW_STATUS[action];
    setArticles((items) => items.map((record) => record.id === item.id && record.version === item.version
      ? {
        ...record,
        status,
        archivedDraft: action === 'Archive' && record.status === 'Draft',
        publishedVersion: status === 'Published' ? record.version : status === 'Archived' ? undefined : record.publishedVersion,
        reviewer: action === 'Submit for approval' ? text : record.reviewer,
        decision: action === 'Approve' ? 'Approved' : action === 'Reject' ? 'Rejected' : record.decision,
        remarks: action === 'Reject' ? text : record.remarks,
      }
      : record));
    setWorkflowTarget(null);
  };

  const restoreVersion = (snapshot: KbArticle) => {
    const current = articles.find((item) => item.id === snapshot.id);
    if (!current || current.status === 'Pending Approval') return;
    setVersionHistory((history) => [...history, current]);
    setArticles((items) => items.map((item) => item.id === current.id ? {
      ...snapshot,
      version: nextVersion(current.version),
      status: 'Draft',
      archivedDraft: undefined,
      publishedVersion: current.publishedVersion,
      reviewer: undefined,
      remarks: undefined,
      decision: undefined,
    } : item));
    toast.success('Version restored as a new local draft.');
  };

  const moveFaq = (index: number, direction: -1 | 1) => {
    const item = faqs[index];
    const neighbor = faqs[index + direction];
    if (!item || !neighbor) return;
    setArticles((items) => items.map((entry) =>
      entry.id === item.id ? neighbor : entry.id === neighbor.id ? item : entry));
  };

  const articleCount = (category: string) =>
    articles.filter((item) => item.kind !== 'faq' && (item.category === category || item.parentGroup === category)).length;

  const handleAddCategory = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    const code = newCategoryCode.trim();
    if (!name || !code) {
      toast.error('Enter a category name and code.');
      return;
    }
    if (categoryOptions.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
      toast.error('This category already exists.');
      return;
    }
    if (categories.flatMap((category) => [category, ...(category.children ?? [])]).some((category) => category.code === code)) {
      toast.error('This category code is already in use.');
      return;
    }
    const created = { id: crypto.randomUUID(), name, code };
    setCategories((items) => newCategoryParent
      ? items.map((item) => item.id === newCategoryParent ? { ...item, children: [...(item.children ?? []), created] } : item)
      : [...items, created]);
    if (newCategoryParent) setExpandedCats((items) => items.includes(newCategoryParent) ? items : [...items, newCategoryParent]);
    setNewCategoryName('');
    setNewCategoryCode('');
    setNewCategoryParent('');
    setCategoryModalOpen(false);
    toast.success(`Added category "${name}" locally.`);
  };

  const toggleCatExpand = (id: string) => {
    setExpandedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allSelected =
    filteredArticles.length > 0 && filteredArticles.every((a) => selectedIds.includes(a.id));

  const versionTarget = articles.find((article) => article.id === versionTargetId);

  if (articleFormOpen) {
    const kindLabel = formKind === 'faq' ? 'FAQ' : 'Article';
    const editingDraft = editingArticle ? hasEditableDraft(editingArticle) : false;
    const draftVersion = editingArticle ? (editingDraft ? editingArticle.version : nextVersion(editingArticle.version)) : '1.0';
    const editorTitle = !editingArticle ? `Create ${kindLabel}` : editingDraft ? `Edit ${kindLabel} Draft` : 'Create Draft Revision';
    const closeEditor = () => setArticleFormOpen(false);

    return (
      <div className="flex w-full flex-col gap-6 pb-12">
        <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <div>
            <button type="button" onClick={closeEditor} className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" /> Knowledge Base / {activeTab}
            </button>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">{editorTitle}</h1>
            {editingArticle && <p className="mt-1 text-sm text-slate-500">{editingArticle.title}</p>}
          </div>
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="outline" onClick={closeEditor}>Cancel</Button>
            <Button type="submit" form="kb-content-editor" className="bg-[#6222cc] text-white hover:bg-[#5219b0]">Save Draft</Button>
          </div>
        </header>
        <section aria-label="Version details" className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Draft version</p>
            <p className="font-semibold">{draftVersion}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Published version</p>
            <p className="font-semibold">{editingArticle?.publishedVersion ?? 'None'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">On save</p>
            <p className="font-semibold">{editingDraft ? 'Update draft' : 'Create draft version'}</p>
          </div>
        </section>
        <form id="kb-content-editor" onSubmit={handleSaveArticle} className="space-y-5">
          <section className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="border-b border-slate-100 pb-2 text-sm font-bold dark:border-slate-800">Classification</h2>
            <div>
              <label htmlFor="kb-title" className="block font-semibold mb-1">{formKind === 'faq' ? 'Question' : 'Article title'} *</label>
              <Input
                id="kb-title"
                maxLength={250}
                value={articleForm.title}
                onChange={(e) => setArticleForm((f) => ({ ...f, title: e.target.value }))}
                required
                className="h-9 text-xs"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 font-semibold">
                <span>Category *</span>
                <select required className={SELECT_CLASS} value={articleForm.category} onChange={(event) => setArticleForm({ ...articleForm, category: event.target.value })}>
                  {categoryOptions.map((category) => (
                    <option key={category.name} value={category.name}>{category.name === category.group ? category.name : `${category.group} / ${category.name}`}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 font-semibold">
                <span>Content type *</span>
                <select required className={SELECT_CLASS} value={articleForm.contentTypeId} onChange={(event) => setArticleForm({ ...articleForm, contentTypeId: event.target.value })}>
                  <option value="">Select a content type</option>
                  {articleForm.contentTypeId && !activeContentTypes.some((type) => type.id === articleForm.contentTypeId) && (
                    <option disabled value={articleForm.contentTypeId}>Assigned type is inactive</option>
                  )}
                  {activeContentTypes.map((type) => <option key={type.id} value={type.id}>{type.ContentType_Name}</option>)}
                </select>
                {!activeContentTypes.length && (
                  <span className="block font-normal text-slate-500">Activate a matching type in Content Types.</span>
                )}
              </label>
              <label className="block space-y-1 font-semibold">
                <span>Visibility</span>
                <select className={SELECT_CLASS} value={articleForm.visibility} onChange={(event) => setArticleForm({ ...articleForm, visibility: event.target.value as Visibility })}>
                  {VISIBILITIES.map((visibility) => <option key={visibility}>{visibility}</option>)}
                </select>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 font-semibold">
                <span>Product{articleForm.visibility === 'Product Customers' ? ' *' : ''}</span>
                <select className={SELECT_CLASS} required={articleForm.visibility === 'Product Customers'} value={articleForm.product} onChange={(event) => setArticleForm({ ...articleForm, product: event.target.value })}>
                  <option value="">Select a product</option>
                  {(INITIAL_CATEGORIES[1].children ?? []).map((product) => <option key={product.id}>{product.name}</option>)}
                </select>
              </label>
              {articleForm.visibility === 'Selected Tenants' && (
                <label className="block space-y-1 font-semibold">
                  <span>Tenant *</span>
                  <select required className={SELECT_CLASS} value={articleForm.tenant} onChange={(event) => setArticleForm({ ...articleForm, tenant: event.target.value })}>
                    <option value="">Select a tenant</option>
                    <option>Demo tenant</option>
                    <option>Training tenant</option>
                  </select>
                </label>
              )}
            </div>
          </section>
          <section className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="border-b border-slate-100 pb-2 text-sm font-bold dark:border-slate-800">Content</h2>
            <div>
              <label htmlFor="kb-summary" className="block font-semibold mb-1">Summary</label>
              <Input
                id="kb-summary"
                value={articleForm.intro}
                onChange={(e) => setArticleForm((f) => ({ ...f, intro: e.target.value }))}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label htmlFor="kb-content" className="block font-semibold mb-1">{formKind === 'faq' ? 'Answer *' : 'Content (one step per line) *'}</label>
              <textarea
                id="kb-content"
                required
                rows={4}
                value={articleForm.stepsText}
                onChange={(e) => setArticleForm((f) => ({ ...f, stepsText: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
              />
            </div>
            <label className="block space-y-1 font-semibold">
              <span>Tags</span>
              <Input value={articleForm.tags} placeholder="Separate tags with commas" onChange={(event) => setArticleForm({ ...articleForm, tags: event.target.value })} />
            </label>
          </section>
        </form>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-4 w-full pb-8"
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
            Manage help articles and FAQs. Changes are local to this preview.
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
                        {cat.name} ({articleCount(cat.name)})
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
                                {sub.name} ({articleCount(sub.name)})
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
                onClick={() => openCreateArticle()}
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
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as 'All' | KbStatus)}
                className={cn(SELECT_CLASS, 'w-auto h-8')}
              >
                <option value="All">All statuses</option>
                {STATUSES.map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                  <tr>
                    <th className="p-3 w-8 text-center">
                      <input
                        type="checkbox"
                        aria-label="Select all visible articles"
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
                  {!filteredArticles.length && (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">No articles match the current filters.</td></tr>
                  )}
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
                        <td className="p-3 text-center" onClick={(event) => event.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select ${art.title}`}
                            checked={isChecked}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setSelectedIds((previous) => checked
                                ? [...previous, art.id]
                                : previous.filter((id) => id !== art.id));
                            }}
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
                              statusClass(art.status)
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
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              aria-label={`Actions for ${art.title}`}
                              className="p-1 text-slate-900 dark:text-slate-100 hover:text-[#6222cc] cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4 stroke-[2.2]" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              {art.status !== 'Pending Approval' && (
                                <DropdownMenuItem onClick={() => openEditArticle(art)}>Edit Article</DropdownMenuItem>
                              )}
                              {art.status === 'Pending Approval' && (
                                <DropdownMenuItem onClick={() => setActiveTab('Approvals')}>View approval</DropdownMenuItem>
                              )}
                              {workflowActions(art).map((action) => (
                                <DropdownMenuItem key={action} onClick={() => openWorkflow(art, action)}>{action}</DropdownMenuItem>
                              ))}
                              {art.status === 'Draft' && !art.publishedVersion && !art.reviewer && !versionHistory.some((version) => version.id === art.id) && (
                                <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(art)}>
                                  <Trash2 className="h-3 w-3" /> Delete
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400">
              Showing {filteredArticles.length === 0 ? 0 : 1} – {filteredArticles.length} of{' '}
              {articles.length - faqs.length} articles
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
                    onClick={() => setPreviewArticle(activeArticle)}
                    className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openEditArticle(activeArticle)}
                    disabled={activeArticle.status === 'Pending Approval'}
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
                      statusClass(activeArticle.status)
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
                    Current version {activeArticle.version}
                    {activeArticle.publishedVersion && activeArticle.publishedVersion !== activeArticle.version
                      ? ` ? Published version ${activeArticle.publishedVersion}` : ''}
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

              {settings.relatedArticles && activeArticle.relatedTitles.length > 0 && <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f5f2ff] dark:bg-purple-950/40 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Link2 className="h-3.5 w-3.5 text-[#6222cc]" />
                  <span>Related Articles</span>
                </div>
                <ul className="space-y-1.5 pl-4 list-disc text-xs text-[#6222cc]">
                  {activeArticle.relatedTitles.filter((title) => articles.some((article) => article.title === title)).map((rel) => (
                    <li key={rel}>
                      <button
                        type="button"
                        onClick={() => {
                          const found = articles.find((a) => a.title === rel);
                          if (found) {
                            setSelectedCategoryFilter(null);
                            setSearchQuery('');
                            setStatusFilter('All');
                            setSelectedArticleId(found.id);
                          }
                        }}
                        className="hover:underline font-medium cursor-pointer text-left"
                      >
                        {rel}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>}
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
                  {articleCount(c.name)} articles
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'FAQs' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Frequently Asked Questions</h2>
            <Button size="sm" onClick={() => openCreateArticle('faq')} className="bg-[#6222cc] text-white text-xs h-8">
              <Plus className="h-3.5 w-3.5" /> Create FAQ
            </Button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {faqs.map((faq, index) => (
              <div key={faq.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">{faq.title}</p>
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', statusClass(faq.status))}>{faq.status}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{faq.steps.join(' ')}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setPreviewArticle(faq)}>Preview</Button>
                  <Button size="sm" variant="outline" disabled={faq.status === 'Pending Approval'} onClick={() => openEditArticle(faq)}>Edit</Button>
                  {workflowActions(faq).map((action) => (
                    <Button key={action} size="sm" variant="outline" onClick={() => openWorkflow(faq, action)}>{action}</Button>
                  ))}
                  <Button size="sm" variant="ghost" aria-label={`Move ${faq.title} up`} disabled={index === 0} onClick={() => moveFaq(index, -1)}>?</Button>
                  <Button size="sm" variant="ghost" aria-label={`Move ${faq.title} down`} disabled={index === faqs.length - 1} onClick={() => moveFaq(index, 1)}>?</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Content Types' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Content Types</h2>
            <Button size="sm" onClick={() => openContentTypeEditor()} className="bg-[#6222cc] text-white text-xs h-8">
              <Plus className="h-3.5 w-3.5" /> Add Content Type
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Input aria-label="Search content types" className="h-9 max-w-xs" placeholder="Search name or code" value={contentTypeSearch} onChange={(event) => setContentTypeSearch(event.target.value)} />
            <select aria-label="Filter content types by kind" className={cn(SELECT_CLASS, 'w-auto')} value={contentTypeFilter} onChange={(event) => setContentTypeFilter(event.target.value as 'all' | ContentKind)}>
              <option value="all">All content kinds</option><option value="article">Article</option><option value="faq">FAQ</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800">
                <tr><th className="py-2">Name</th><th className="py-2">Code</th><th className="py-2">Content kind</th><th className="py-2">Status</th><th className="sr-only">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleContentTypes.map((type) => (
                  <tr key={type.id}>
                    <td className="py-3 pr-2 font-semibold">{type.ContentType_Name}</td><td className="pr-2">{type.ContentType_Code}</td>
                    <td className="pr-2">{type.Content_Kind === 'faq' ? 'FAQ' : 'Article'}</td><td className="pr-2">{type.Status}</td>
                    <td className="text-right">
                      <Button size="sm" variant="ghost" aria-label={`Edit ${type.ContentType_Name}`} onClick={() => openContentTypeEditor(type)}>Edit</Button>
                    </td>
                  </tr>
                ))}
                {!visibleContentTypes.length && <tr><td colSpan={5} className="py-5 text-center text-slate-500">No matching content types.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'Versions' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Version History</h2>
            <Button
              size="sm"
              disabled={!articles.some((article) => article.status !== 'Pending Approval')}
              onClick={() => { setVersionTargetId(''); setVersionPickerOpen(true); }}
              className="h-8 bg-[#6222cc] text-xs text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create Draft Revision
            </Button>
          </div>
          {articles.length === 0 && <p className="py-3 text-slate-500">Create an article or FAQ to start its version history.</p>}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...articles, ...versionHistory].map((version) => {
              const current = articles.find((item) => item.id === version.id);
              if (!current) return null;
              const isCurrent = current.version === version.version;
              return (
                <div key={`${version.id}-${version.version}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-semibold">{version.title}</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      {version.version} ? {current.publishedVersion === version.version ? 'Published' : version.status === 'Published' ? 'Retired' : version.status}
                      {isCurrent && ' ? Current'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPreviewArticle(version)}>Preview</Button>
                    {isCurrent && current.status !== 'Pending Approval' && (
                      <Button size="sm" variant="outline" onClick={() => openEditArticle(current)}>
                        {hasEditableDraft(current) ? 'Edit draft' : 'Create revision'}
                      </Button>
                    )}
                    {!isCurrent && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => setComparison({ before: version, after: current })}>Compare to current</Button>
                        <Button size="sm" variant="outline" disabled={current.status === 'Pending Approval'} onClick={() => restoreVersion(version)}>Restore as draft</Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'Approvals' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3 text-xs">
          <h2 className="text-sm font-bold">Approvals</h2>
          {![...articles, ...versionHistory].some((item) => item.reviewer) && (
            <p className="text-slate-600 dark:text-slate-400">No review requests. Submit a draft from Articles or FAQs.</p>
          )}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...articles, ...versionHistory].filter((item) => item.reviewer).map((item) => (
              <div key={`${item.id}-${item.version}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="space-y-1">
                  <p className="font-semibold">{item.title} ? {item.version}</p>
                  <p className="text-slate-600 dark:text-slate-400">Reviewer {item.reviewer} ? {item.decision ?? item.status}</p>
                  {item.remarks && <p className="text-rose-600">{item.remarks}</p>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPreviewArticle(item)}>Preview</Button>
                  {item.status === 'Pending Approval' && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => openWorkflow(item, 'Approve')}>Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => openWorkflow(item, 'Reject')}>Reject</Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Settings' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3 text-xs">
          <h2 className="text-sm font-bold">Knowledge Base Settings</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ['enabled', 'Enable Knowledge Base'],
              ['articleApproval', 'Require article approval'],
              ['faqApproval', 'Require FAQ approval'],
              ['autoPublish', 'Auto-publish after approval'],
              ['customerSearch', 'Enable customer search'],
              ['relatedArticles', 'Show related articles'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input type="checkbox" className="accent-[#6222cc]" checked={settings[key]}
                  onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })} />
                {label}
              </label>
            ))}
          </div>
          <label className="block max-w-64 space-y-1 font-semibold">
            <span>Default visibility</span>
            <select className={SELECT_CLASS} value={defaultVisibility} onChange={(event) => setDefaultVisibility(event.target.value as Visibility)}>
              {VISIBILITIES.map((visibility) => <option key={visibility}>{visibility}</option>)}
            </select>
          </label>
        </div>
      )}

      <Dialog open={Boolean(contentTypeEditor)} onOpenChange={(open) => { if (!open) setContentTypeEditor(null); }}>
        {contentTypeEditor && (
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{contentTypeEditor.id ? 'Edit Content Type' : 'Add Content Type'}</DialogTitle>
              <DialogDescription>Choose where this type appears in article and FAQ forms.</DialogDescription>
            </DialogHeader>
            <form onSubmit={saveContentType} className="space-y-3 text-xs">
              <label className="block space-y-1 font-semibold">
                <span>Name *</span>
                <Input required maxLength={150} value={contentTypeEditor.ContentType_Name} onChange={(event) => setContentTypeEditor({ ...contentTypeEditor, ContentType_Name: event.target.value })} />
              </label>
              <label className="block space-y-1 font-semibold">
                <span>Code *</span>
                <Input required maxLength={50} value={contentTypeEditor.ContentType_Code} onChange={(event) => setContentTypeEditor({ ...contentTypeEditor, ContentType_Code: event.target.value })} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 font-semibold">
                  <span>Content kind</span>
                  <select className={SELECT_CLASS} value={contentTypeEditor.Content_Kind} onChange={(event) => setContentTypeEditor({ ...contentTypeEditor, Content_Kind: event.target.value as ContentKind })}>
                    <option value="article">Article</option><option value="faq">FAQ</option>
                  </select>
                </label>
                <label className="block space-y-1 font-semibold">
                  <span>Status</span>
                  <select className={SELECT_CLASS} value={contentTypeEditor.Status} onChange={(event) => setContentTypeEditor({ ...contentTypeEditor, Status: event.target.value as MasterStatus })}>
                    <option>Active</option><option>Inactive</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1 font-semibold">
                <span>Display order</span>
                <Input required type="number" min={0} max={2147483647} value={contentTypeEditor.Display_Order} onChange={(event) => setContentTypeEditor({ ...contentTypeEditor, Display_Order: event.target.valueAsNumber })} />
              </label>
              <label className="block space-y-1 font-semibold">
                <span>Description</span>
                <Input value={contentTypeEditor.Description} onChange={(event) => setContentTypeEditor({ ...contentTypeEditor, Description: event.target.value })} />
              </label>
              {contentTypeError && <p role="alert" className="text-rose-600">{contentTypeError}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setContentTypeEditor(null)}>Cancel</Button>
                <Button type="submit" className="bg-[#6222cc] text-white">Save content type</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={versionPickerOpen} onOpenChange={setVersionPickerOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Create Draft Revision</DialogTitle>
            <DialogDescription>Select an article or FAQ. If it already has a draft, you can continue editing it.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            if (!versionTarget || versionTarget.status === 'Pending Approval') return;
            setVersionPickerOpen(false);
            openEditArticle(versionTarget);
          }}>
            <label className="block space-y-1 text-xs font-semibold">
              <span>Article or FAQ</span>
              <select required className={SELECT_CLASS} value={versionTargetId} onChange={(event) => setVersionTargetId(event.target.value)}>
                <option value="">Select content</option>
                {articles.map((article) => (
                  <option key={article.id} value={article.id} disabled={article.status === 'Pending Approval'}>
                    {article.title} ({article.status})
                  </option>
                ))}
              </select>
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVersionPickerOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!versionTarget} className="bg-[#6222cc] text-white">
                {versionTarget && hasEditableDraft(versionTarget) ? 'Continue Draft' : 'Open Revision Editor'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(comparison)} onOpenChange={(open) => { if (!open) setComparison(null); }}>
        {comparison && (
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Compare versions</DialogTitle>
              <DialogDescription>{comparison.after.title}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2">
              {[comparison.before, comparison.after].map((version) => (
                <section key={version.version} className="space-y-2 rounded-lg border p-3 text-xs">
                  <h3 className="font-semibold">Version {version.version} ? {version.status}</h3>
                  <p className="font-semibold">{version.title}</p>
                  <p>{version.category} ? {version.visibility ?? 'Internal'}</p>
                  {version.intro && <p>{version.intro}</p>}
                  <p className="whitespace-pre-line">{version.steps.join('\n')}</p>
                  {version.tags && <p>{version.tags}</p>}
                </section>
              ))}
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={Boolean(workflowTarget)} onOpenChange={(open) => { if (!open) setWorkflowTarget(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{workflowTarget?.action}</DialogTitle>
            <DialogDescription>{workflowTarget?.item.title} ? Version {workflowTarget?.item.version}</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={applyWorkflow}>
            {(workflowTarget?.action === 'Submit for approval' || workflowTarget?.action === 'Reject') && (
              <label className="block space-y-1 text-xs font-semibold">
                <span>{workflowTarget.action === 'Submit for approval' ? 'Reviewer name' : 'Rejection reason'}</span>
                <Input required value={workflowText} onChange={(event) => setWorkflowText(event.target.value)} />
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setWorkflowTarget(null)}>Cancel</Button>
              <Button type="submit" className="bg-[#6222cc] text-white">{workflowTarget?.action}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview Modal */}
      <Dialog open={Boolean(previewArticle)} onOpenChange={(open) => { if (!open) setPreviewArticle(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{previewArticle?.title}</DialogTitle>
            <DialogDescription className="text-xs">
              {previewArticle?.category} • Version {previewArticle?.version} • Updated {previewArticle?.updatedOn}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <p className="text-slate-700 dark:text-slate-300">{previewArticle?.intro}</p>
            <ol className={cn('space-y-1.5 text-slate-800 dark:text-slate-200', previewArticle?.kind !== 'faq' && 'list-decimal pl-5')}>
              {previewArticle?.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewArticle(null)} className="text-xs h-9">
              Close
            </Button>
          </DialogFooter>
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
              <label htmlFor="kb-category-name" className="block font-semibold mb-1">Category Name *</label>
              <Input
                id="kb-category-name"
                maxLength={250}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. API Integration Guides"
                className="h-9 text-xs"
                required
              />
            </div>
            <label className="block space-y-1 font-semibold">
              <span>Category code *</span>
              <Input required maxLength={50} value={newCategoryCode} onChange={(event) => setNewCategoryCode(event.target.value)} />
            </label>
            <label className="block space-y-1 font-semibold">
              <span>Parent category</span>
              <select className={SELECT_CLASS} value={newCategoryParent} onChange={(event) => setNewCategoryParent(event.target.value)}>
                <option value="">Top-level category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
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
        description={`Remove the local draft "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
