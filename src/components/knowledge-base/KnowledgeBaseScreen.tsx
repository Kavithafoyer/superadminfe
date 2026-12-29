'use client';

import { useState, type ReactNode } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useDispatch } from 'react-redux';
import {
  Archive, BookOpen, Calendar, CheckCircle2, ChevronDown, ChevronRight,
  Eye, FileText, Folder, GitCompare, HelpCircle, History, Layers, Link2, MessageSquareWarning, MoreVertical, Pencil, Plus, Power, RotateCcw, Search, Send, Trash2,
  SlidersHorizontal, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { CategoryIcon } from '@/components/addons/categories/categoryIcons';
import { cn } from '@/lib/utils';
import { ActionTooltip } from '@/components/growth/ActionTooltip';
import {
  KB_PAGE_SIZE, knowledgeBaseApi, useKbCategoryTreeQuery, useKbCompareQuery, useKbDeleteRecordMutation,
  useKbLookupsQuery, useKbSaveRecordMutation, useKbSettingsQuery, useKbWorkflowMutation,
  type CategoryNode, type ContentKind, type KbParams,
} from '@/service/api/knowledgeBaseApi';
import {
  useGetApprovalInboxQuery, useSubmitApprovalActionMutation, type ApprovalRequestItem,
} from '@/service/api/notificationsApi';
import { useGetLeadOwnersDropdownQuery, useGetLeadProductDropdownQuery } from '@/service/api/leadsApi';
import {
  cardClass, errorText, Field, FormButtons, primaryClass, Problem, RecordEditor, selectClass,
  SidePanel, Status, submitForApproval, useRecord, useRecords,
} from './KnowledgeBaseEditors';

const tabs = [
  { name: 'Categories', icon: Folder }, { name: 'Content Types', icon: Layers },
  { name: 'FAQs', icon: HelpCircle }, { name: 'Articles', icon: FileText },
  { name: 'Versions', icon: History }, { name: 'Approvals', icon: CheckCircle2 },
] as const;

type Tab = typeof tabs[number]['name'];
type Editable = 'Article' | 'Category' | 'ContentType';
type Panel =
  | { mode: 'edit'; resource: Editable; id?: number; kind?: ContentKind; parent?: number; sourceVersion?: number }
  | { mode: 'preview'; resource: Editable | 'Version' | 'Approval'; id: number; submissionError?: string }
  | { mode: 'workflow'; article: number; action: 'publish' | 'archive'; version?: number }
  | { mode: 'restore'; article: number; version: number; title: string; versionNumber: string };


function shortDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
}

function flattenCategoryMap(nodes: CategoryNode[], map: Record<number, string> = {}): Record<number, string> {
  for (const node of nodes) {
    map[node.id] = node.Category_Name;
    if (node.Children?.length) flattenCategoryMap(node.Children, map);
  }
  return map;
}

function Table({ headings, children, loading, error, empty, count, page, setPage, embedded }: {
  headings: string[];
  children: ReactNode;
  loading: boolean;
  error?: unknown;
  empty: boolean;
  count?: number;
  page?: number;
  setPage?: (page: number) => void;
  embedded?: boolean;
}) {
  const start = count && page ? (page - 1) * KB_PAGE_SIZE + 1 : 0;
  const end = count && page ? Math.min(page * KB_PAGE_SIZE, count) : 0;
  return <div className={embedded ? 'min-w-0' : cn(cardClass, 'min-w-0 overflow-hidden p-0')}>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-y border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
          <tr>{headings.map((heading) => <th scope="col" key={heading} className="whitespace-nowrap px-3 py-2.5 font-semibold">{heading}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {error || loading || empty ? <tr><td colSpan={headings.length} className="p-6 text-center text-slate-500">
            {error ? <Problem error={errorText(error)} /> : <span role="status">{loading ? 'Loading records…' : 'No matching records.'}</span>}
          </td></tr> : children}
        </tbody>
      </table>
    </div>
    {page !== undefined && setPage && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
      <span>{count ? `Showing ${start} – ${end} of ${count} records` : '0 records'}</span>
      <div className="flex items-center gap-1.5">
        <Button type="button" size="sm" variant="outline" className="h-7 rounded-lg px-2.5 text-xs" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <Button type="button" size="sm" variant="outline" className="h-7 rounded-lg px-2.5 text-xs" disabled={loading || page * KB_PAGE_SIZE >= (count ?? 0)} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>}
  </div>;
}

function CategoryTree({ nodes, selected, choose }: { nodes: CategoryNode[]; selected?: number; choose: (id?: number) => void }) {
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  return <ul className="grid gap-1">
    {nodes.map((node) => {
      const hasChildren = !!node.Children?.length;
      const isCollapsed = !!collapsed[node.id];
      return <li key={node.id}>
        <div className={cn(
          'flex w-full items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition hover:bg-[#f3eafa]/70 dark:hover:bg-purple-950/40',
          selected === node.id && 'bg-[#f3eafa] font-semibold text-[#6222cc] dark:bg-purple-950/50 dark:text-purple-200',
        )}>
          {hasChildren ? (
            <button type="button" aria-label={isCollapsed ? 'Expand category' : 'Collapse category'}
              onClick={() => setCollapsed((prev) => ({ ...prev, [node.id]: !prev[node.id] }))}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700">
              {isCollapsed ? <ChevronRight className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            </button>
          ) : <span className="w-4 shrink-0" />}
          <button type="button" aria-pressed={selected === node.id} onClick={() => choose(selected === node.id ? undefined : node.id)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left">
            {node.Category_Icon
              ? <CategoryIcon value={node.Category_Icon} className="size-3.5 shrink-0 text-[#6222cc] dark:text-purple-300" />
              : <Folder className={cn('size-3.5 shrink-0', selected === node.id ? 'text-[#6222cc]' : 'text-slate-500')} />}
            <span className="min-w-0 flex-1 truncate">{node.Category_Name}</span>
            {hasChildren && (
              <span aria-label={`${node.Children.length} child ${node.Children.length === 1 ? 'category' : 'categories'}`}
                className="text-[11px] text-slate-400">
                ({node.Children.length})
              </span>
            )}
          </button>
        </div>
        {hasChildren && !isCollapsed && (
          <div className="ml-4 mt-0.5 border-l border-slate-200/80 pl-2 dark:border-slate-700">
            <CategoryTree nodes={node.Children} selected={selected} choose={choose} />
          </div>
        )}
      </li>;
    })}
  </ul>;
}

function RowAction({ children, onClick, destructive, disabled }: { children: ReactNode; onClick: () => void; destructive?: boolean; disabled?: boolean }) {
  return <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={onClick}
    className={cn('h-7 px-2 text-xs', destructive ? 'text-rose-700 dark:text-rose-300' : 'text-[#6222cc] dark:text-purple-300')}>{children}</Button>;
}

function ActionIconButton({ label, onClick, disabled, tone = 'slate', children }: {
  label: string; onClick: () => void; disabled?: boolean;
  tone?: 'slate' | 'purple' | 'emerald' | 'amber' | 'rose'; children: ReactNode;
}) {
  const tones = {
    slate: 'text-slate-600 hover:bg-slate-50',
    purple: 'text-[#6222cc] hover:bg-purple-50',
    emerald: 'text-emerald-600 hover:bg-emerald-50',
    amber: 'text-amber-600 hover:bg-amber-50',
    rose: 'text-rose-600 hover:bg-rose-50',
  };
  return (
    <ActionTooltip label={label}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          'inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 cursor-pointer transition-colors disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300',
          tones[tone],
        )}
      >
        {children}
      </button>
    </ActionTooltip>
  );
}

const approvalEventCode = 'knowledge_base.approval_submitted';

function Preview({ panel, close, open, showVersions, categoryNames }: {
  panel: Extract<Panel, { mode: 'preview' }>;
  close: () => void;
  open: (panel: Panel) => void;
  showVersions: (id: number, kind: ContentKind) => void;
  categoryNames: Record<number, string>;
}) {
  const { resource, id } = panel;
  const { currentData: lookups } = useKbLookupsQuery();
  const statuses = resource === 'Article' ? lookups?.articleStatuses
    : resource === 'Version' ? lookups?.versionStatuses
    : resource === 'Approval' ? lookups?.approvalStatuses : lookups?.masterStatuses;
  const [submitWorkflow, submitting] = useKbWorkflowMutation();
  const [submissionError, setSubmissionError] = useState(panel.submissionError ?? '');
  async function requestReview(version: number) {
    setSubmissionError('');
    try {
      await submitForApproval(submitWorkflow, id, version);
    } catch (reason) {
      setSubmissionError(errorText(reason));
    }
  }
  const detail = useRecord(resource, id);
  const approvalVersionId = resource === 'Approval' && detail.record && 'Approval_Id' in detail.record
    ? detail.record.Version
    : undefined;
  const approvalVersion = useRecord('Version', approvalVersionId);

  const productDropdown = useGetLeadProductDropdownQuery(undefined, { skip: resource !== 'Article' && resource !== 'Category' });
  const productMap = Object.fromEntries(
    (productDropdown.currentData ?? []).flatMap((option) =>
      typeof option.id === 'number' ? [[option.id, option.label] as const] : [],
    ),
  );
  const [compareId, setCompareId] = useState<number>();
  const [compare, setCompare] = useState<number>();
  const articleId = detail.record && 'Version_Number' in detail.record ? detail.record.Article : undefined;
  const versionOptions = useRecords('Version', 'all', { Article: articleId }, !!articleId);
  const diff = useKbCompareQuery(compare ? { id, compare_id: compare } : skipToken);
  const visibleDifferences = Object.entries(diff.currentData ?? {}).filter(([field]) =>
    field.replaceAll('_', '').toLowerCase() !== 'displayorder',
  );
  const item = detail.record;
  const article = item && 'Article_Id' in item ? item : undefined;
  const currentVersion = useRecord('Version', article?.Current_Version ?? undefined);
  const contentType = useRecord('ContentType', article?.Content_Type ?? undefined);
  const config = useKbSettingsQuery(undefined, { skip: resource !== 'Article' });
  const canPublishDirectly = contentType.record?.Approval_Required === false || (
    article?.Content_Kind === 'faq'
      ? config.currentData?.FAQ_Approval_Required === false
      : config.currentData?.Article_Approval_Required === false
  );
  const rejection = useRecords('Approval', 'all', { Version: article?.Current_Version ?? undefined },
    article?.Status === 'Rejected' && !!article.Current_Version);
  const reason = rejection.records?.find(row => row.Version === article?.Current_Version && row.Status === 'Rejected')?.Review_Remarks;
  const titleText = resource === 'ContentType' ? 'Content Type Details' : `${resource} Details`;

  const body = detail.isError ? <Problem error={errorText(detail.error)} /> : !item ? <p role="status" className="text-xs text-slate-500">Loading details…</p> : (
    <div className="space-y-4">
      {'Article_Id' in item ? <>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{item.Article_Title}</h3>
          <Status value={item.Status} options={statuses} />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1"><Folder className="size-3.5 text-slate-400" /> {item.Article_Id}{item.Category ? ` · ${categoryNames[item.Category] ?? `Category #${item.Category}`}` : ''}</span>
          {reason && <span className="text-rose-700">Rejection reason: {reason}</span>}
          {currentVersion.record?.Version_Number && <span className="inline-flex items-center gap-1"><Layers className="size-3.5 text-slate-400" /> Version: {currentVersion.record.Version_Number}</span>}
          <span className="inline-flex items-center gap-1"><Calendar className="size-3.5 text-slate-400" /> Updated: {shortDate(item.Updated_Date)}</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
          <div><dt className="text-[11px] text-slate-400">Code</dt><dd className="font-mono font-medium text-slate-700 dark:text-slate-200">{item.Article_Code || item.Article_Id}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Visibility</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{item.Visibility || '—'}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Kind</dt><dd className="font-medium capitalize text-slate-700 dark:text-slate-200">{item.Content_Kind}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Content Type</dt><dd className="font-medium text-slate-700 dark:text-slate-200">
            {contentType.record?.ContentType_Name ?? (contentType.isFetching ? 'Loading…' : '—')}
          </dd></div>
          <div className="col-span-2">
            <dt className="text-[11px] text-slate-400">Products</dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {item.Products?.length
                ? item.Products.map((pid) => <span key={pid} className="rounded-md bg-[#f3eafa] px-2 py-0.5 text-[11px] font-medium text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">{productMap[pid] ?? `Product #${pid}`}</span>)
                : <span className="text-slate-500">—</span>}
            </dd>
          </div>
          {!!item.Tenants?.length && (
            <div className="col-span-2"><dt className="text-[11px] text-slate-400">Tenants</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{item.Tenants.join(', ')}</dd></div>
          )}
        </dl>
        {item.Summary && <p className="text-xs text-slate-500">{item.Summary}</p>}
        <div className="space-y-2.5">
          <div className="rounded-lg bg-[#f3eafa] px-3 py-2 text-xs font-semibold text-[#4c1d95] dark:bg-purple-950/60 dark:text-purple-200">
            {item.Content_Kind === 'faq' ? 'Answer' : 'Article Content'}
          </div>
          <div className="whitespace-pre-wrap break-words px-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">{item.Article_Content}</div>
        </div>
        {!!item.Tags?.length && (
          <div className="flex flex-wrap gap-1.5">
            {item.Tags.map((tag) => <span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{tag}</span>)}
          </div>
        )}
        <div className="space-y-2 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
          <div className="flex items-center gap-1.5 rounded-lg bg-[#f3eafa] px-2.5 py-1.5 text-xs font-semibold text-[#4c1d95] dark:bg-purple-950/60 dark:text-purple-200">
            <Link2 className="size-3.5" /> Quick Actions
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {['Draft', 'Rejected', 'Changes Requested'].includes(item.Status) &&
              <RowAction onClick={() => open({ mode: 'edit', resource: 'Article', id, kind: item.Content_Kind })}>Edit content</RowAction>}
            {item.Current_Version && item.Status !== 'Pending Approval' &&
              <RowAction onClick={() => open({ mode: 'edit', resource: 'Article', id, kind: item.Content_Kind, sourceVersion: item.Current_Version ?? undefined })}>Create Version</RowAction>}
            <RowAction onClick={() => showVersions(id, item.Content_Kind)}>Version History</RowAction>
            {item.Current_Version && ['Draft', 'Rejected', 'Changes Requested'].includes(item.Status) && !canPublishDirectly &&
              <RowAction disabled={submitting.isLoading || detail.isFetching} onClick={() => item.Current_Version && requestReview(item.Current_Version)}>Submit for Approval</RowAction>}
            {item.Current_Version && (item.Status === 'Approved' || (['Draft', 'Rejected', 'Changes Requested'].includes(item.Status) && canPublishDirectly)) &&
              <RowAction onClick={() => open({ mode: 'workflow', article: id, action: 'publish', version: item.Current_Version ?? undefined })}>Publish</RowAction>}
            {item.Status !== 'Archived' && item.Status !== 'Pending Approval' &&
              <RowAction destructive onClick={() => open({ mode: 'workflow', article: id, action: 'archive' })}>Archive</RowAction>}
          </div>
          <Problem error={submissionError} />
        </div>
      </> : 'Version_Number' in item ? <>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">{item.Article_Title} · v{item.Version_Number}</h3>
            {item.Article_Code && <p className="text-[11px] font-mono text-slate-500">{item.Article_Code}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Status value={item.Approval_Status || item.Status} options={statuses} />
            {item.Publication_Status && <Status value={item.Publication_Status} options={statuses} />}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
          <div><dt className="text-[11px] text-slate-400">Category</dt><dd className="font-medium">{item.Category_Name || '—'}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Content Type</dt><dd className="font-medium">{item.Content_Type_Name || '—'}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Created By</dt><dd className="font-medium">{item.Created_By_Name || '—'}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Updated</dt><dd className="font-medium">{shortDate(item.Updated_Date || item.Created_Date)}</dd></div>
        </dl>
        {item.Change_Description && <p className="text-xs text-slate-600 dark:text-slate-300"><span className="font-semibold">Change Summary:</span> {item.Change_Description}</p>}
        {item.Summary && <p className="text-xs text-slate-500">{item.Summary}</p>}
        <div className="flex flex-wrap gap-1.5">
          <RowAction onClick={() => open({ mode: 'restore', article: item.Article, version: item.id, title: item.Article_Title, versionNumber: item.Version_Number })}>
            Restore as New Draft
          </RowAction>
        </div>
        <div className="space-y-2">
          <div className="rounded-lg bg-[#f3eafa] px-3 py-2 text-xs font-semibold text-[#4c1d95] dark:bg-purple-950/60 dark:text-purple-200">Version Content</div>
          <div className="whitespace-pre-wrap break-words text-xs leading-relaxed">{item.Article_Content}</div>
        </div>
        <div className="flex flex-wrap items-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <Field label="Compare with version"><select className={selectClass} value={compareId ?? ''}
            onChange={(event) => { setCompareId(Number(event.target.value) || undefined); setCompare(undefined); }}>
            <option value="">Select version</option>
            {(versionOptions.records ?? []).filter((version) => version.id !== id).map((version) => (
              <option key={version.id} value={version.id}>{version.Version_Number} · {version.Status}</option>
            ))}
          </select></Field>
          <Button type="button" size="sm" variant="outline" className="rounded-xl" disabled={!compareId || diff.isFetching} onClick={() => setCompare(compareId)}>Compare</Button>
        </div>
        <Problem error={versionOptions.isError ? errorText(versionOptions.error) : diff.isError ? errorText(diff.error) : undefined} />
        {diff.isFetching && <p role="status" className="text-xs text-slate-500">Loading differences…</p>}
        {diff.currentData && (visibleDifferences.length ? <div className="grid gap-2">
          {visibleDifferences.map(([field, value]) => <div key={field} className={cardClass}>
            <h4 className="mb-2 text-xs font-semibold">{field.replaceAll('_', ' ')}</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['before', 'after'] as const).map((direction) => <div key={direction} className="rounded-md bg-slate-50 p-2 dark:bg-slate-800">
                <p className="text-xs font-bold">
                  {direction === 'before'
                    ? `Version ${item.Version_Number}`
                    : `Version ${versionOptions.records?.find((version) => version.id === compare)?.Version_Number ?? compare}`}
                </p>
                <pre className="mt-1 whitespace-pre-wrap break-words text-xs">{typeof value[direction] === 'string'
                  ? String(value[direction]) : JSON.stringify(value[direction], null, 2) ?? '—'}</pre>
              </div>)}
            </div>
          </div>)}
        </div> : <p className="text-xs text-slate-500">These versions have identical content.</p>)}
      </> : 'Approval_Id' in item ? <>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">{approvalVersion.record?.Article_Title || item.Approval_Id}</h3>
            <p className="text-[11px] font-mono text-slate-500">{item.Approval_Id}</p>
          </div>
          <Status value={item.Status} options={statuses} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
          <dt className="text-slate-500">Version</dt>
          <dd>
            {approvalVersion.record ? `v${approvalVersion.record.Version_Number} (#${item.Version})` : `#${item.Version}`}
          </dd>
          <dt className="text-slate-500">Reviewer</dt><dd>{item.Reviewer ?? '—'}</dd>
          <dt className="text-slate-500">Submitted on</dt><dd>{shortDate(item.Submitted_Date)}</dd>
          <dt className="text-slate-500">Reviewed on</dt><dd>{shortDate(item.Reviewed_Date)}</dd>
          <dt className="text-slate-500">Submission remarks</dt><dd>{item.Submission_Remarks || '—'}</dd>
          <dt className="text-slate-500">Review remarks</dt><dd>{item.Review_Remarks || '—'}</dd>
        </dl>
      </> : 'Category_Name' in item ? <>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f3eafa] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
              {item.Category_Icon ? <CategoryIcon value={item.Category_Icon} /> : <Folder className="size-4" />}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{item.Category_Name}</h3>
          </div>
          <Status value={item.Status} options={statuses} />
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
          <div><dt className="text-[11px] text-slate-400">Category ID</dt><dd className="font-mono font-medium text-slate-700 dark:text-slate-200">{item.Category_Id}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Code</dt><dd className="font-mono font-medium text-slate-700 dark:text-slate-200">{item.Category_Code}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Parent Category</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{item.Parent_Category ? (categoryNames[item.Parent_Category] ?? `Category #${item.Parent_Category}`) : 'Root Category'}</dd></div>
          <div className="col-span-2">
            <dt className="text-[11px] text-slate-400">Products</dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {item.Products?.length
                ? item.Products.map((pid) => <span key={pid} className="rounded-md bg-[#f3eafa] px-2 py-0.5 text-[11px] font-medium text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">{productMap[pid] ?? `Product #${pid}`}</span>)
                : <span className="text-slate-500">—</span>}
            </dd>
          </div>
        </dl>
        <div className="space-y-2">
          <div className="rounded-lg bg-[#f3eafa] px-3 py-2 text-xs font-semibold text-[#4c1d95] dark:bg-purple-950/60 dark:text-purple-200">Description</div>
          <p className="whitespace-pre-wrap break-words text-xs text-slate-700 dark:text-slate-200">{item.Description || '—'}</p>
        </div>
      </> : <>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f3eafa] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
              {item.ContentType_Icon ? <CategoryIcon value={item.ContentType_Icon} /> : <Layers className="size-4" />}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{item.ContentType_Name}</h3>
          </div>
          <Status value={item.Status} options={statuses} />
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
          <div><dt className="text-[11px] text-slate-400">Content Type ID</dt><dd className="font-mono font-medium text-slate-700 dark:text-slate-200">{item.ContentType_Id}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Code</dt><dd className="font-mono font-medium text-slate-700 dark:text-slate-200">{item.ContentType_Code}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Content Kind</dt><dd className="font-medium capitalize text-slate-700 dark:text-slate-200">{item.Content_Kind}</dd></div>
        </dl>
        <div className="space-y-2">
          <div className="rounded-lg bg-[#f3eafa] px-3 py-2 text-xs font-semibold text-[#4c1d95] dark:bg-purple-950/60 dark:text-purple-200">Description</div>
          <p className="whitespace-pre-wrap break-words text-xs text-slate-700 dark:text-slate-200">{item.Description || '—'}</p>
        </div>
      </>}
    </div>
  );

  const canEdit = item && ('Article_Id' in item ? ['Draft', 'Rejected'].includes(item.Status) : 'Category_Name' in item || 'ContentType_Name' in item);
  const editTarget = () => {
    if (!item) return;
    if ('Article_Id' in item) open({ mode: 'edit', resource: 'Article', id, kind: item.Content_Kind });
    else if ('Category_Name' in item) open({ mode: 'edit', id, resource: 'Category' });
    else if ('ContentType_Name' in item) open({ mode: 'edit', id, resource: 'ContentType' });
  };

  return (
    <section aria-label={titleText} className="order-first min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:order-none">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Pencil className="size-4 text-[#6222cc]" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{titleText}</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {canEdit && (
            <ActionTooltip label="Edit record">
              <Button type="button" size="sm" className={cn(primaryClass, 'h-7 rounded-lg px-2.5 text-xs')} onClick={editTarget}>
                <Pencil className="size-3" /> Edit
              </Button>
            </ActionTooltip>
          )}
          <ActionTooltip label="Close details">
            <button type="button" onClick={close} aria-label="Close details"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800">
              <X className="size-4" />
            </button>
          </ActionTooltip>
        </div>
      </header>
      <div className="p-4">{body}</div>
    </section>
  );
}

const workflowNames = { publish: 'Publish', archive: 'Archive' };

function WorkflowPanel({ panel, close, done }: { panel: Extract<Panel, { mode: 'workflow' }>; close: () => void; done: () => void }) {
  const [workflow, busy] = useKbWorkflowMutation();
  const [error, setError] = useState('');
  const title = workflowNames[panel.action];
  return <SidePanel title={title} close={busy.isLoading ? () => {} : close}>
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      const remarks = String(new FormData(event.currentTarget).get('remarks') ?? '').trim();
      setError('');
      try {
        const updated = await workflow({ id: panel.article, Action: panel.action, Version: panel.version, Remarks: remarks }).unwrap();
        if (panel.action === 'publish' && (updated?.id !== panel.article || updated.Status !== 'Published' || updated.Current_Version !== panel.version)) {
          throw new Error('The server did not confirm publication of this version. Check the current status before retrying.');
        }
        toast.success('Workflow updated');
        done();
      } catch (reason) { setError(errorText(reason)); }
    }}>
      <Problem error={error} />
      {panel.action === 'archive' && <p className="text-sm text-slate-600 dark:text-slate-300">Archiving removes this content from the customer Knowledge Base.</p>}
      <Field label="Remarks"><textarea name="remarks" rows={3} maxLength={4000} className={selectClass} /></Field>
      <FormButtons close={close} saving={busy.isLoading} label={title} />
    </form>
  </SidePanel>;
}

function RestoreVersionPanel({ panel, close, done }: { panel: Extract<Panel, { mode: 'restore' }>; close: () => void; done: (articleId: number) => void }) {
  const [workflow, busy] = useKbWorkflowMutation();
  const [error, setError] = useState('');
  return <SidePanel title={`Restore v${panel.versionNumber}`} close={busy.isLoading ? () => {} : close}>
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const versionNumber = String(form.get('versionNumber') ?? '').trim();
      const remarks = String(form.get('remarks') ?? '').trim();
      if (!versionNumber || !/^\d+(?:\.\d+)+$/.test(versionNumber)) {
        setError('Enter a valid version number (e.g. 1.0, 1.1, 2.0).');
        return;
      }
      if (!remarks) {
        setError('Enter a change summary.');
        return;
      }
      setError('');
      try {
        await workflow({ id: panel.article, Action: 'restore', Version: panel.version, Version_Number: versionNumber, Remarks: remarks }).unwrap();
        toast.success(`Restored v${panel.versionNumber} as draft v${versionNumber}`);
        done(panel.article);
      } catch (reason) { setError(errorText(reason)); }
    }}>
      <Problem error={error} />
      <p className="text-xs text-slate-600 dark:text-slate-300">
        Create a new draft version for <span className="font-semibold">{panel.title}</span> copied from <span className="font-mono">v{panel.versionNumber}</span>.
      </p>
      <Field label="New Version Number" required>
        <Input name="versionNumber" required placeholder="e.g. 2.0" className="rounded-xl" />
      </Field>
      <Field label="Change Summary" required>
        <textarea name="remarks" rows={3} required maxLength={500} placeholder="Describe why this version is being restored..." className={selectClass} />
      </Field>
      <FormButtons close={close} saving={busy.isLoading} label="Create Draft Version" />
    </form>
  </SidePanel>;
}

function ApprovalInbox({ open }: { open: (panel: Panel) => void }) {
  const [scope, setScope] = useState('mine');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const all = scope !== 'mine';
  const [decision, setDecision] = useState<{ request: ApprovalRequestItem; action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES' }>();
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const query = useGetApprovalInboxQuery({
    event_code: approvalEventCode, status: all ? 'ALL' : 'PENDING', scope: all ? 'all' : 'mine',
  });
  const [submit, saving] = useSubmitApprovalActionMutation();
  const [workflowAction, workflowBusy] = useKbWorkflowMutation();
  const settings = useKbSettingsQuery();
  const requests = query.currentData ?? [];
  const authorId = Number(localStorage.getItem('UserId') || localStorage.getItem('userId'));
  const scopedRows = scope === 'submitted' ? requests.filter(request => request.requested_by === authorId) : requests;
  const rows = all && statusFilter !== 'ALL' ? scopedRows.filter((row) => row.status === statusFilter) : scopedRows;

  return <div className={cn(cardClass, 'overflow-hidden p-0')}>
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-3">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="size-4 text-[#6222cc]" />
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Review Inbox ({rows.length})</h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {all && (
          <div className="w-48">
            <select aria-label="Approval status filter" className={selectClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CHANGES_REQUESTED">Changes Requested</option>
            </select>
          </div>
        )}
        <div className="w-56">
          <select aria-label="Approval scope" className={selectClass} value={scope} onChange={(event) => { setScope(event.target.value); setStatusFilter('ALL'); }}>
            <option value="mine">My pending reviews</option>
            <option value="submitted">My submissions</option>
            <option value="all">All Knowledge Base requests</option>
          </select>
        </div>
      </div>
    </div>
    {all && !query.isFetching && !query.error && (
      <div className="flex flex-wrap gap-3 px-4 pb-3 text-xs text-slate-600 dark:text-slate-300">
        {[
          ['Pending Approval', 'PENDING'],
          ['Approved', 'APPROVED'],
          ['Rejected', 'REJECTED'],
          ['Changes Requested', 'CHANGES_REQUESTED'],
        ].map(([label, key]) => (
          <button key={key} type="button" onClick={() => setStatusFilter(statusFilter === key ? 'ALL' : key)}
            className={cn('rounded-full px-2.5 py-0.5 transition', statusFilter === key ? 'bg-[#6222cc] text-white' : 'bg-slate-100 hover:bg-purple-50 dark:bg-slate-800')}>
            {label} ({scopedRows.filter(row => row.status === key).length})
          </button>
        ))}
      </div>
    )}
    <Table embedded headings={['Request', 'Status', 'Step', 'Created', 'Actions']} loading={query.isFetching} error={query.error} empty={!rows.length}>
      {rows.map((request) => {
        const articleId = Number(request.extra_data?.article_id);
        const versionId = Number(request.extra_data?.version_id);
        const recordId = Number(request.object_id);
        return <tr key={request.id} className="transition-colors hover:bg-purple-50/40 dark:hover:bg-purple-950/20">
          <th scope="row" className="px-3.5 py-2.5 text-left font-semibold text-[#4338ca] dark:text-purple-300">
            {articleId > 0 ? (
              <button type="button" onClick={() => open({ mode: 'preview', resource: 'Article', id: articleId })} className="text-left hover:underline">
                {String(request.extra_data?.article_title || request.workflow_name || `Request #${request.id}`)}
              </button>
            ) : String(request.extra_data?.article_title || request.workflow_name || `Request #${request.id}`)}
          </th>
          <td className="px-3.5 py-2.5"><Status value={request.status} /></td><td className="px-3.5 py-2.5">{request.current_step}</td>
          <td className="px-3.5 py-2.5 text-slate-500">{shortDate(request.created_at)}</td>
          <td className="whitespace-nowrap px-3.5 py-2.5">
            <div className="inline-flex items-center gap-1">
              {articleId > 0 && (
                <ActionIconButton label="View Article" tone="purple" onClick={() => open({ mode: 'preview', resource: 'Article', id: articleId })}>
                  <FileText className="h-3.5 w-3.5" />
                </ActionIconButton>
              )}
              {versionId > 0 && (
                <ActionIconButton label="Compare Versions" tone="amber" onClick={() => open({ mode: 'preview', resource: 'Version', id: versionId })}>
                  <GitCompare className="h-3.5 w-3.5" />
                </ActionIconButton>
              )}
              {recordId > 0 && (
                <ActionIconButton label="Details" tone="slate" onClick={() => open({ mode: 'preview', resource: 'Approval', id: recordId })}>
                  <Eye className="h-3.5 w-3.5" />
                </ActionIconButton>
              )}
              {!all && request.status === 'PENDING' && <>
                <ActionIconButton label="Approve" tone="emerald" onClick={() => { setError(''); setDecision({ request, action: 'APPROVE' }); }}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </ActionIconButton>
                <ActionIconButton label="Request Changes" tone="amber" onClick={() => { setError(''); setDecision({ request, action: 'REQUEST_CHANGES' }); }}>
                  <MessageSquareWarning className="h-3.5 w-3.5" />
                </ActionIconButton>
                <ActionIconButton label="Reject" tone="rose" onClick={() => { setError(''); setDecision({ request, action: 'REJECT' }); }}>
                  <X className="h-3.5 w-3.5" />
                </ActionIconButton>
              </>}
            </div>
          </td>
        </tr>;
      })}
    </Table>
    {decision && <SidePanel title={decision.action === 'APPROVE' ? 'Approve Request' : decision.action === 'REQUEST_CHANGES' ? 'Request Changes' : 'Reject Request'} close={() => setDecision(undefined)}>
      <form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        const comments = String(new FormData(event.currentTarget).get('comments') ?? '').trim();
        const remarksRequired = decision.action === 'REJECT' || decision.action === 'REQUEST_CHANGES';
        if (remarksRequired && !comments) {
          setError(decision.action === 'REJECT' ? 'Enter a rejection reason.' : 'Enter requested changes.');
          return;
        }
        setError('');
        try {
          if (decision.action === 'REQUEST_CHANGES') {
            const metadata = decision.request.extra_data;
            const articleId = Number(metadata?.article_id);
            const versionId = Number(metadata?.version_id);
            if (!articleId || !versionId) throw new Error('Missing article or version ID.');
            await workflowAction({ id: articleId, Action: 'request_changes', Version: versionId, Remarks: comments }).unwrap();
            dispatch(knowledgeBaseApi.util.invalidateTags(['KnowledgeBase']));
            setDecision(undefined);
            toast.success('Changes requested');
            return;
          }
          const result = await submit({ request_id: decision.request.id, action: decision.action, comments }).unwrap();
          dispatch(knowledgeBaseApi.util.invalidateTags(['KnowledgeBase']));
          setDecision(undefined);
          if (decision.action === 'APPROVE' && result.data?.status === 'APPROVED' && !settings.currentData?.Auto_Publish_After_Approval) {
            const metadata = result.data.extra_data ?? decision.request.extra_data;
            const id = Number(metadata?.article_id);
            const version = Number(metadata?.version_id);
            try {
              if (!id || !version) throw new Error('Missing article or version ID.');
              const updated = await workflowAction({ id, Action: 'publish', Version: version }).unwrap();
              if (updated.Status !== 'Published') throw new Error('Publication was not confirmed.');
            } catch (reason) {
              toast.error(`Approved. Open Details to retry publishing. ${errorText(reason)}`);
              return;
            }
          }
          toast.success('Review saved');
        } catch (reason) { setError(errorText(reason)); }
      }}>
        <Problem error={error} />
        <Field label={decision.action === 'REJECT' ? 'Rejection reason' : decision.action === 'REQUEST_CHANGES' ? 'Requested changes' : 'Comments'} required={decision.action !== 'APPROVE'}>
          <textarea name="comments" rows={3} required={decision.action !== 'APPROVE'} className={selectClass} />
        </Field>
        <FormButtons close={() => setDecision(undefined)} saving={saving.isLoading || workflowBusy.isLoading}
          label={decision.action === 'APPROVE' ? 'Approve' : decision.action === 'REQUEST_CHANGES' ? 'Request Changes' : 'Reject'} />
      </form>
    </SidePanel>}
  </div>;
}

export function KnowledgeBaseScreen() {
  const [tab, setTab] = useState<Tab>(tabs[0].name);
  const [panel, setPanel] = useState<Panel>();
  const [dismissed, setDismissed] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [category, setCategory] = useState<number>();
  const [article, setArticle] = useState<number>();
  const [selectedVersion, setSelectedVersion] = useState<number>();
  const [versionKind, setVersionKind] = useState<ContentKind>('article');
  const [advanced, setAdvanced] = useState(false);
  const [product, setProduct] = useState<number>();
  const [contentType, setContentType] = useState<number>();
  const [createdBy, setCreatedBy] = useState<number>();
  const [reviewer, setReviewer] = useState<number>();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [approvalMode, setApprovalMode] = useState<'inbox' | 'history'>('inbox');
  const [deleteTarget, setDeleteTarget] = useState<{ resource: Editable; id: number; name: string }>();
  const [remove, deleting] = useKbDeleteRecordMutation();
  const [updateType, updatingType] = useKbSaveRecordMutation();
  const [rowWorkflow, rowWorkflowBusy] = useKbWorkflowMutation();

  const isArticle = tab === 'Articles' || tab === 'FAQs';
  const kind: ContentKind = tab === 'FAQs' ? 'faq' : 'article';
  const isHistory = tab === 'Approvals' && approvalMode === 'history';
  const showTree = tab === 'Categories';
  const showFilters = tab !== 'Approvals' || isHistory;
  const term = search.trim();
  const badDateRange = !!(fromDate && toDate && fromDate > toDate);
  const dates = fromDate && toDate && !badDateRange ? { fromdate: fromDate, todate: toDate } : {};
  const hasAdvanced = Boolean(status || kindFilter || category || product || contentType || reviewer || createdBy || (isHistory && article) || (fromDate && toDate && !badDateRange));
  const mode = hasAdvanced ? 'filter' : term ? 'search' : 'list';
  const listParams: KbParams = { page, search: term || undefined };
  const activityParams = { Created_By: createdBy, ...dates };

  const tree = useKbCategoryTreeQuery(undefined, { skip: !(isArticle || tab === 'Categories') });
  const articles = useRecords('Article', mode, {
    ...listParams, ...activityParams, Content_Kind: kind, Status: status || undefined,
    Category: category, Products: product, Content_Type: contentType,
  }, isArticle);
  const categories = useRecords('Category', mode, {
    ...listParams, ...activityParams, Status: status || undefined, Parent_Category: category, Products: product,
  }, tab === 'Categories');
  const types = useRecords('ContentType', mode, {
    ...listParams, ...activityParams, Status: status || undefined, Content_Kind: kindFilter || undefined,
  }, tab === 'Content Types');
  const versions = useRecords('Version', mode, {
    ...listParams,
    ...activityParams,
    Article: article,
    Content_Kind: versionKind,
    Status: status || undefined,
  }, tab === 'Versions');
  const approvals = useRecords('Approval', mode, {
    ...listParams, ...activityParams, Version__Article: article, Reviewer: reviewer, Status: status || undefined,
  }, isHistory);
  const articleOptions = useRecords('Article', 'all',
    tab === 'Versions' ? { Content_Kind: versionKind } : undefined, tab === 'Versions' || isHistory);
  const visibleArticleOptions = (articleOptions.records ?? []).filter((item) =>
    tab !== 'Versions' || item.Content_Kind === versionKind,
  );
  const allowedArticleIds = new Set(visibleArticleOptions.map((item) => item.id));
  const versionOptions = useRecords('Version', 'all', { Article: article, Content_Kind: versionKind }, tab === 'Versions');
  const visibleVersionOptions = (versionOptions.records ?? []).filter((version) =>
    (!article || version.Article === article) &&
    (!articleOptions.records || allowedArticleIds.has(version.Article)),
  );
  const visibleVersions = (versions.records ?? []).filter((version) =>
    (!article || version.Article === article) &&
    (!articleOptions.records || allowedArticleIds.has(version.Article)) &&
    (!selectedVersion || version.id === selectedVersion),
  );
  const typeOptions = useRecords('ContentType', 'all', { Status: 'Active', Content_Kind: kind }, isArticle && advanced);
  const productOptions = useGetLeadProductDropdownQuery(undefined, { skip: !advanced || !(isArticle || tab === 'Categories') });
  const userOptions = useGetLeadOwnersDropdownQuery(undefined, { skip: !advanced || !showFilters });
  const kbLookups = useKbLookupsQuery();
  const users = (userOptions.currentData ?? []).filter((option) => Number.isSafeInteger(Number(option.id)) && Number(option.id) > 0);

  function changeTab(next: Tab) {
    if (tab === next) return;
    setTab(next);
    setPanel(undefined);
    setDismissed(false);
    setPage(1);
    setSearch('');
    setStatus('');
    setKindFilter('');
    setCategory(undefined);
    setArticle(undefined);
    setSelectedVersion(undefined);
    setProduct(undefined);
    setContentType(undefined);
    setReviewer(undefined);
    setCreatedBy(undefined);
    setFromDate('');
    setToDate('');
    setAdvanced(false);
  }

  function showVersions(id: number, contentKind: ContentKind) {
    changeTab('Versions');
    setVersionKind(contentKind);
    setArticle(id);
    setSelectedVersion(undefined);
    setPage(1);
    setPanel(undefined);
  }

  const paging = { page, setPage };
  const read = (resource: Editable | 'Version' | 'Approval', id: number) => {
    setDismissed(false);
    setPanel({ mode: 'preview', resource, id });
  };
  const closePanel = () => {
    setPanel(undefined);
    setDismissed(true);
  };
  const currentStatuses = (isArticle ? kbLookups.currentData?.articleStatuses
    : tab === 'Versions' ? kbLookups.currentData?.versionStatuses
    : isHistory ? kbLookups.currentData?.approvalStatuses : kbLookups.currentData?.masterStatuses) ?? [];

  const versionCount = (selectedVersion || (articleOptions.records && visibleVersions.length !== (versions.records?.length ?? 0)))
    ? visibleVersions.length
    : versions.currentData?.count;

  const activeCount = isArticle
    ? articles.currentData?.count
    : tab === 'Categories'
      ? categories.currentData?.count
      : tab === 'Content Types'
        ? types.currentData?.count
        : tab === 'Versions'
          ? versionCount
          : isHistory
            ? approvals.currentData?.count
            : undefined;
  const createLabel = isArticle ? (kind === 'faq' ? 'Create FAQ' : 'Create Article')
    : tab === 'Categories' ? 'Create Category'
      : tab === 'Content Types' ? 'Create Content Type'
        : null;
  const openCreate = () => {
    setDismissed(false);
    if (isArticle) setPanel({ mode: 'edit', resource: 'Article', kind, parent: category });
    else if (tab === 'Categories') setPanel({ mode: 'edit', resource: 'Category', parent: category });
    else if (tab === 'Content Types') setPanel({ mode: 'edit', resource: 'ContentType' });
  };

  const categoryNames = flattenCategoryMap(tree.currentData ?? []);
  const activePanel = panel;
  const hasRightPanel = activePanel?.mode === 'edit' || activePanel?.mode === 'preview';
  const showCategoriesTree = showTree && !hasRightPanel;
  const ActiveTabIcon = tabs.find((item) => item.name === tab)?.icon ?? FileText;

  return <div className="min-h-screen w-full space-y-4 bg-[#f8f9fc] p-4 pb-10 md:p-6 dark:bg-slate-950">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <BookOpen className="size-7 shrink-0 text-[#6222cc]" />
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Knowledge Base</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Create, organize and manage help articles, guides, FAQs and how-to documents.</p>
        </div>
      </div>
    </header>

    <nav aria-label="Knowledge Base sections" className="flex flex-wrap items-center gap-2">
      {tabs.map(({ name, icon: Icon }) => <button key={name} type="button" aria-current={tab === name ? 'page' : undefined}
        onClick={() => changeTab(name)} className={cn('flex items-center gap-2 rounded-lg border px-4 py-2 text-xs transition',
          tab === name
            ? 'border-slate-200/90 border-b-2 border-b-[#6222cc] bg-white font-semibold text-[#6222cc] shadow-xs dark:border-slate-700 dark:border-b-purple-400 dark:bg-slate-900 dark:text-purple-300'
            : 'border-slate-200/80 bg-white/80 font-medium text-slate-600 shadow-2xs hover:bg-white hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300')}>
        <Icon className="size-3.5" />{name}
      </button>)}
    </nav>

    <div className={cn('grid items-start gap-4', hasRightPanel && 'lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]')}>
      <div className={cn('grid min-w-0 items-start gap-4', showCategoriesTree && 'lg:grid-cols-[240px_minmax(0,1fr)]')}>
        {showCategoriesTree && <aside className={cn(cardClass, 'space-y-3')}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-[#6222cc]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Categories</h2>
            </div>
            <ActionTooltip label="Add Category">
              <Button type="button" variant="outline" size="sm"
                className="h-7 rounded-lg border-[#6222cc]/40 px-2.5 text-[11px] font-medium text-[#6222cc] hover:bg-purple-50"
                onClick={() => setPanel({ mode: 'edit', resource: 'Category', parent: category })}>
                <Plus className="size-3" /> Add Category
              </Button>
            </ActionTooltip>
          </div>
          <button type="button" onClick={() => { setCategory(undefined); setPage(1); }}
            className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition',
              category === undefined ? 'bg-[#f3eafa] font-semibold text-[#6222cc]' : 'text-slate-600 hover:bg-slate-50')}>
            <Folder className="size-3.5" /> All Categories
          </button>
          {tree.isError ? <Problem error={errorText(tree.error)} /> : tree.isFetching && !tree.currentData ? <p role="status" className="text-xs text-slate-500">Loading categories…</p> :
            <CategoryTree nodes={tree.currentData ?? []} selected={category}
              choose={(id) => { setCategory(id); setPage(1); }} />}
        </aside>}
        <main className="min-w-0 space-y-3">
          {tab === 'Approvals' && <div className="flex gap-2">
            <Button type="button" size="sm" className={approvalMode === 'inbox' ? primaryClass : 'rounded-lg bg-white'} variant={approvalMode === 'inbox' ? 'default' : 'outline'} onClick={() => setApprovalMode('inbox')}>Review Inbox</Button>
            <Button type="button" size="sm" className={approvalMode === 'history' ? primaryClass : 'rounded-lg bg-white'} variant={approvalMode === 'history' ? 'default' : 'outline'} onClick={() => { setApprovalMode('history'); setPage(1); }}>Approval History</Button>
          </div>}

          {(tab === 'Versions' || isHistory) && <div className={cn(cardClass, 'grid gap-3', tab === 'Versions' ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
            {tab === 'Versions' && (
              <Field label="Content kind">
                <select className={selectClass} value={versionKind} onChange={(event) => {
                  setVersionKind(event.target.value === 'faq' ? 'faq' : 'article');
                  setArticle(undefined);
                  setSelectedVersion(undefined);
                  setPage(1);
                  setPanel(undefined);
                }}>
                  <option value="article">Articles</option>
                  <option value="faq">FAQs</option>
                </select>
              </Field>
            )}
            <Field label={isHistory ? 'Article or FAQ' : versionKind === 'faq' ? 'FAQ' : 'Article'}>
              <select value={article ?? ''} className={selectClass} onChange={(event) => { setArticle(Number(event.target.value) || undefined); setSelectedVersion(undefined); setPage(1); }}>
                <option value="">{isHistory ? 'All content' : articleOptions.isFetching ? 'Loading content…'
                  : versionKind === 'faq' ? 'All FAQs' : 'All articles'}</option>
                {visibleArticleOptions.map((item) => <option key={item.id} value={item.id}>{item.Article_Title} ({item.Article_Id})</option>)}
              </select>
            </Field>
            {tab === 'Versions' && <Field label="Version">
              <select className={selectClass} value={selectedVersion ?? ''} onChange={(event) => { setSelectedVersion(Number(event.target.value) || undefined); setPage(1); }}>
                <option value="">{versionOptions.isFetching ? 'Loading versions…' : 'All versions'}</option>
                {visibleVersionOptions.map((version) => <option key={version.id} value={version.id}>{version.Version_Number} · {version.Article_Title} ({version.Status})</option>)}
              </select>
            </Field>}
            <Problem error={articleOptions.isError ? errorText(articleOptions.error) : versionOptions.isError ? errorText(versionOptions.error) : undefined} />
          </div>}

          {showFilters && (
            <div className={cn(cardClass, 'overflow-hidden p-0')}>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <ActiveTabIcon className="size-4 text-[#6222cc]" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {tab}{activeCount !== undefined ? ` (${activeCount})` : ''}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {createLabel && (
                    <ActionTooltip label={createLabel}>
                      <Button type="button" size="sm" className={cn(primaryClass, 'h-8 rounded-lg px-3 text-xs')} onClick={openCreate}>
                        <Plus className="size-3.5" /> {createLabel}
                      </Button>
                    </ActionTooltip>
                  )}
                </div>
              </div>

              {showFilters && <div className="space-y-3 px-4 pb-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
                    <Input aria-label={`Search ${tab}`} placeholder={tab === 'Versions' ? 'Search version number...' : isHistory ? 'Search approval status...' : `Search ${tab.toLowerCase()}...`}
                      value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-9 rounded-lg pl-9 text-xs" />
                  </div>
                  <ActionTooltip label="Toggle advanced filters">
                    <Button type="button" size="sm" variant="outline" aria-expanded={advanced} aria-label="Toggle advanced filters"
                      onClick={() => setAdvanced(!advanced)}
                      className={cn('h-9 rounded-lg border-purple-200 px-2.5 text-[#6222cc] hover:bg-purple-100', advanced ? 'bg-[#6222cc] text-white hover:bg-[#521cb0]' : 'bg-[#f3eafa]')}>
                      <SlidersHorizontal className="size-4" />
                    </Button>
                  </ActionTooltip>
                </div>
                {advanced && <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-2 xl:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/40">
                  <Field label="Status"><select value={status} className={selectClass} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                    <option value="">{kbLookups.isFetching ? 'Loading statuses...' : currentStatuses.length ? 'All statuses' : 'Statuses unavailable'}</option>
                    {currentStatuses.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select></Field>
                  {tab === 'Content Types' && <Field label="Content kind"><select value={kindFilter} className={selectClass} onChange={(event) => { setKindFilter(event.target.value); setPage(1); }}>
                    <option value="">All kinds</option><option value="article">Article</option><option value="faq">FAQ</option>
                  </select></Field>}
                  {isArticle && <Field label="Category"><select value={category ?? ''} className={selectClass}
                    onChange={(event) => { setCategory(Number(event.target.value) || undefined); setPage(1); }}>
                    <option value="">All categories</option>
                    {Object.entries(categoryNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                  </select></Field>}
                  {isArticle && <Field label="Content type"><select value={contentType ?? ''} className={selectClass}
                    onChange={(event) => { setContentType(Number(event.target.value) || undefined); setPage(1); }}>
                    <option value="">All content types</option>{(typeOptions.records ?? []).map((option) => <option key={option.id} value={option.id}>{option.ContentType_Name}</option>)}
                  </select></Field>}
                  {(isArticle || showTree) && <Field label="Product">
                    <select className={selectClass} value={product ?? ''} onChange={(event) => { setProduct(Number(event.target.value) || undefined); setPage(1); }}>
                      <option value="">{productOptions.isFetching ? 'Loading products…' : 'All products'}</option>
                      {(productOptions.currentData ?? []).filter((option) => Number.isSafeInteger(Number(option.id)) && Number(option.id) > 0)
                        .map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                    </select>
                  </Field>}
                  {isHistory && <Field label="Reviewer">
                    <select className={selectClass} value={reviewer ?? ''} onChange={(event) => { setReviewer(Number(event.target.value) || undefined); setPage(1); }}>
                      <option value="">{userOptions.isFetching ? 'Loading users…' : 'All reviewers'}</option>
                      {users.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                    </select>
                  </Field>}
                  <Field label="Created by">
                    <select className={selectClass} value={createdBy ?? ''} onChange={(event) => { setCreatedBy(Number(event.target.value) || undefined); setPage(1); }}>
                      <option value="">{userOptions.isFetching ? 'Loading users…' : 'All creators'}</option>
                      {users.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Created from"><Input type="date" className="rounded-xl bg-white" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></Field>
                  <Field label="Created to"><Input type="date" className="rounded-xl bg-white" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} /></Field>
                  <div className="flex items-end"><Button type="button" size="sm" variant="outline" className="rounded-lg bg-white" onClick={() => {
                    setStatus(''); setKindFilter(''); setCategory(undefined); setProduct(undefined); setContentType(undefined);
                    setReviewer(undefined); setCreatedBy(undefined); setFromDate(''); setToDate(''); setPage(1);
                  }}>Clear Filters</Button></div>
                </div>}
                {advanced && <Problem error={productOptions.isError ? 'Could not load products.' : userOptions.isError ? 'Could not load users.' : typeOptions.isError ? 'Could not load content types.' : undefined} />}
                {advanced && Boolean(fromDate) !== Boolean(toDate) &&
                  <p role="status" className="text-xs text-slate-500">Select both dates to apply the date range.</p>}
                <Problem error={badDateRange ? 'Use an end date on or after the start date.' : undefined} />
              </div>}

              {isArticle && <Table embedded headings={['Code', kind === 'faq' ? 'Question' : 'Article Title', 'Category', 'Status', 'Updated On', 'Actions']}
                loading={articles.isFetching} error={articles.error} empty={!articles.records?.length} count={articles.currentData?.count} {...paging}>
                {articles.records?.map((item) => {
                  const isActiveRow = activePanel?.mode === 'preview' && activePanel.resource === 'Article' && activePanel.id === item.id;
                  const catName = item.Category ? (categoryNames[item.Category] ?? `Category #${item.Category}`) : '—';
                  return <tr key={item.id} className={cn('transition-colors hover:bg-purple-50/40 dark:hover:bg-purple-950/20', isActiveRow && 'bg-[#f3eafa]/40 dark:bg-purple-950/30')}>
                    <td className="whitespace-nowrap px-3.5 py-2.5">
                      <button type="button" onClick={() => read('Article', item.id)} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-[#6222cc] hover:underline dark:bg-slate-800 dark:text-purple-300">
                        {item.Article_Id}
                      </button>
                    </td>
                    <th scope="row" className="px-3.5 py-2.5 text-left">
                      <button type="button" onClick={() => read('Article', item.id)} className="flex items-center gap-2.5 text-left">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f3eafa] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
                          {item.Content_Kind === 'faq' ? <HelpCircle className="size-3.5" /> : <FileText className="size-3.5" />}
                        </span>
                        <span className="font-medium text-[#4338ca] hover:underline dark:text-purple-300">
                          {item.Article_Title || item.Article_Id}
                        </span>
                      </button>
                    </th>
                    <td className="px-3.5 py-2.5">
                      <span className="inline-block whitespace-nowrap rounded-full bg-[#f3eafa] px-2.5 py-0.5 text-[11px] font-medium text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
                        {catName}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5"><Status value={item.Status} options={currentStatuses} /></td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500">{shortDate(item.Updated_Date)}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <ActionIconButton label="Details" tone="slate" onClick={() => read('Article', item.id)}>
                          <Eye className="h-3.5 w-3.5" />
                        </ActionIconButton>
                        <ActionIconButton label="Edit" tone="purple" disabled={!['Draft', 'Rejected', 'Changes Requested'].includes(item.Status)} onClick={() => setPanel({ mode: 'edit', resource: 'Article', id: item.id, kind })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </ActionIconButton>
                        <DropdownMenu>
                          <ActionTooltip label="More actions">
                            <DropdownMenuTrigger
                              type="button"
                              aria-label="More actions"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200/80 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </DropdownMenuTrigger>
                          </ActionTooltip>
                          <DropdownMenuContent align="end" className="w-48">
                            {item.Current_Version && ['Draft', 'Rejected', 'Changes Requested'].includes(item.Status) && (
                              <DropdownMenuItem
                                disabled={rowWorkflowBusy.isLoading}
                                onClick={async () => {
                                  try { await submitForApproval(rowWorkflow, item.id, item.Current_Version!); }
                                  catch (error) { toast.error(errorText(error)); }
                                }}
                              >
                                <Send className="mr-2 h-3.5 w-3.5 text-[#6222cc]" /> Submit for Approval
                              </DropdownMenuItem>
                            )}
                            {item.Current_Version && item.Status === 'Approved' && (
                              <DropdownMenuItem onClick={() => setPanel({ mode: 'workflow', article: item.id, action: 'publish', version: item.Current_Version ?? undefined })}>
                                <CheckCircle2 className="mr-2 h-3.5 w-3.5 text-emerald-600" /> Publish
                              </DropdownMenuItem>
                            )}
                            {item.Current_Version && item.Status !== 'Pending Approval' && (
                              <DropdownMenuItem onClick={() => setPanel({ mode: 'edit', resource: 'Article', id: item.id, kind, sourceVersion: item.Current_Version ?? undefined })}>
                                <Plus className="mr-2 h-3.5 w-3.5 text-emerald-600" /> Create Version
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => showVersions(item.id, item.Content_Kind)}>
                              <History className="mr-2 h-3.5 w-3.5 text-amber-600" /> Version History
                            </DropdownMenuItem>
                            {item.Status !== 'Archived' && item.Status !== 'Pending Approval' && (
                              <DropdownMenuItem onClick={() => setPanel({ mode: 'workflow', article: item.id, action: 'archive' })}>
                                <Archive className="mr-2 h-3.5 w-3.5 text-slate-600" /> Archive
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              disabled={deleting.isLoading}
                              className="text-rose-600 focus:text-rose-600"
                              onClick={() => setDeleteTarget({ resource: 'Article', id: item.id, name: item.Article_Title || item.Article_Id })}
                            >
                              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>;
                })}
              </Table>}

              {tab === 'Categories' && <Table embedded headings={['Code', 'Category', 'Status', 'Actions']}
                loading={categories.isFetching} error={categories.error} empty={!categories.records?.length} count={categories.currentData?.count} {...paging}>
                {categories.records?.map((item) => <tr key={item.id} className="transition-colors hover:bg-purple-50/40 dark:hover:bg-purple-950/20">
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <button type="button" onClick={() => read('Category', item.id)} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-[#6222cc] hover:underline dark:bg-slate-800 dark:text-purple-300">
                      {item.Category_Code}
                    </button>
                  </td>
                  <th scope="row" className="px-3.5 py-2.5 text-left">
                    <button type="button" onClick={() => read('Category', item.id)} className="inline-flex items-center gap-2 font-semibold text-[#4338ca] hover:underline dark:text-purple-300">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f3eafa] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
                        {item.Category_Icon ? <CategoryIcon value={item.Category_Icon} /> : <Folder className="size-3.5" />}
                      </span>
                      <span>{item.Category_Name}</span>
                    </button>
                  </th>
                  <td className="px-3.5 py-2.5"><Status value={item.Status} options={currentStatuses} /></td>
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <div className="inline-flex items-center gap-1">
                      <ActionIconButton label="Details" tone="slate" onClick={() => read('Category', item.id)}>
                        <Eye className="h-3.5 w-3.5" />
                      </ActionIconButton>
                      <ActionIconButton label="Edit" tone="purple" onClick={() => setPanel({ mode: 'edit', resource: 'Category', id: item.id })}>
                        <Pencil className="h-3.5 w-3.5" />
                      </ActionIconButton>
                      <ActionIconButton label="Delete" tone="rose" disabled={deleting.isLoading}
                        onClick={() => setDeleteTarget({ resource: 'Category', id: item.id, name: item.Category_Name })}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionIconButton>
                    </div>
                  </td>
                </tr>)}
              </Table>}

              {tab === 'Content Types' && <Table embedded headings={['Code', 'Content Type', 'Kind', 'Status', 'Actions']}
                loading={types.isFetching} error={types.error} empty={!types.records?.length} count={types.currentData?.count} {...paging}>
                {types.records?.map((item) => <tr key={item.id} className="transition-colors hover:bg-purple-50/40 dark:hover:bg-purple-950/20">
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <button type="button" onClick={() => read('ContentType', item.id)} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-[#6222cc] hover:underline dark:bg-slate-800 dark:text-purple-300">
                      {item.ContentType_Code}
                    </button>
                  </td>
                  <th scope="row" className="px-3.5 py-2.5 text-left">
                    <button type="button" onClick={() => read('ContentType', item.id)} className="inline-flex items-center gap-2 font-semibold text-[#4338ca] hover:underline dark:text-purple-300">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f3eafa] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
                        {item.ContentType_Icon ? <CategoryIcon value={item.ContentType_Icon} /> : <Layers className="size-3.5" />}
                      </span>
                      <span>{item.ContentType_Name}</span>
                    </button>
                  </th>
                  <td className="px-3.5 py-2.5 capitalize text-slate-600">{item.Content_Kind}</td>
                  <td className="px-3.5 py-2.5"><Status value={item.Status} options={currentStatuses} /></td>
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <div className="inline-flex items-center gap-1">
                      <ActionIconButton label="Details" tone="slate" onClick={() => read('ContentType', item.id)}>
                        <Eye className="h-3.5 w-3.5" />
                      </ActionIconButton>
                      <ActionIconButton label="Edit" tone="purple" onClick={() => setPanel({ mode: 'edit', resource: 'ContentType', id: item.id })}>
                        <Pencil className="h-3.5 w-3.5" />
                      </ActionIconButton>
                      <ActionIconButton label={item.Status === 'Active' ? 'Deactivate' : 'Activate'} tone="amber" disabled={updatingType.isLoading}
                        onClick={async () => {
                          const next = item.Status === 'Active' ? 'Inactive' : 'Active';
                          try { await updateType({ resource: 'ContentType', id: item.id, body: { Status: next } }).unwrap(); toast.success('Status updated'); }
                          catch (error) { toast.error(errorText(error)); }
                        }}>
                        <Power className="h-3.5 w-3.5" />
                      </ActionIconButton>
                      <ActionIconButton label="Delete" tone="rose" disabled={deleting.isLoading}
                        onClick={() => setDeleteTarget({ resource: 'ContentType', id: item.id, name: item.ContentType_Name })}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionIconButton>
                    </div>
                  </td>
                </tr>)}
              </Table>}

              {tab === 'Versions' && <Table embedded headings={['KB Code', 'Title / Question', 'Content Type', 'Category', 'Version', 'Change Summary', 'Created By', 'Created', 'Updated', 'Approval Status', 'Publication Status', 'Actions']}
                loading={versions.isFetching || articleOptions.isFetching} error={versions.error} empty={!visibleVersions.length} count={versionCount} {...paging}>
                {visibleVersions.map((item) => {
                  const approvalStatus = item.Approval_Status || item.Status;
                  const publicationStatus = item.Publication_Status || (item.Status === 'Published' ? 'Published' : item.Status === 'Archived' ? 'Archived' : 'Unpublished');
                  const editableDraft = ['Draft', 'Rejected', 'Changes Requested'].includes(approvalStatus);
                  const kindValue: ContentKind = item.Content_Kind === 'faq' ? 'faq' : 'article';
                  return <tr key={item.id} className={cn('transition-colors hover:bg-purple-50/40 dark:hover:bg-purple-950/20', item.Is_Published_Version && 'bg-emerald-50/30 dark:bg-emerald-950/10')}>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11px] font-medium text-[#6222cc] dark:text-purple-300">
                      {item.Article_Code || `#${item.Article}`}
                    </td>
                    <td className="px-3.5 py-2.5 font-medium text-slate-700 dark:text-slate-200">{item.Article_Title}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600 dark:text-slate-300">{item.Content_Type_Name || '—'}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600 dark:text-slate-300">{item.Category_Name || '—'}</td>
                    <th scope="row" className="whitespace-nowrap px-3.5 py-2.5 text-left">
                      <button type="button" onClick={() => read('Version', item.id)} className="inline-flex items-center gap-1.5 font-semibold text-[#4338ca] hover:underline dark:text-purple-300">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#f3eafa] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
                          <History className="size-3.5" />
                        </span>
                        <span>{item.Version_Number}</span>
                        {item.Is_Published_Version && (
                          <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Live</span>
                        )}
                      </button>
                    </th>
                    <td className="max-w-[200px] truncate px-3.5 py-2.5 text-xs text-slate-500" title={item.Change_Description ?? ''}>{item.Change_Description || '—'}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600 dark:text-slate-300">{item.Created_By_Name || '—'}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500">{shortDate(item.Created_Date)}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500">{shortDate(item.Updated_Date || item.Created_Date)}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5"><Status value={approvalStatus} options={currentStatuses} /></td>
                    <td className="whitespace-nowrap px-3.5 py-2.5"><Status value={publicationStatus} options={currentStatuses} /></td>
                    <td className="whitespace-nowrap px-3.5 py-2.5">
                      <div className="inline-flex items-center gap-1">
                        <ActionIconButton label="View / Compare" tone="purple" onClick={() => read('Version', item.id)}>
                          <Eye className="h-3.5 w-3.5" />
                        </ActionIconButton>
                        <ActionIconButton label="Edit Draft" tone="slate" disabled={!editableDraft}
                          onClick={() => setPanel({ mode: 'edit', resource: 'Article', id: item.Article, kind: kindValue })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </ActionIconButton>
                        <ActionIconButton label="Submit for Approval" tone="emerald" disabled={!editableDraft || rowWorkflowBusy.isLoading}
                          onClick={async () => {
                            try { await submitForApproval(rowWorkflow, item.Article, item.id); }
                            catch (error) { toast.error(errorText(error)); }
                          }}>
                          <Send className="h-3.5 w-3.5" />
                        </ActionIconButton>
                        <ActionIconButton label="Restore Version" tone="amber"
                          onClick={() => setPanel({ mode: 'restore', article: item.Article, version: item.id, title: item.Article_Title, versionNumber: item.Version_Number })}>
                          <RotateCcw className="h-3.5 w-3.5" />
                        </ActionIconButton>
                        <ActionIconButton label="Approval History" tone="slate"
                          onClick={() => { changeTab('Approvals'); setApprovalMode('history'); setArticle(item.Article); }}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </ActionIconButton>
                      </div>
                    </td>
                  </tr>;
                })}
              </Table>}

              {isHistory && <Table embedded headings={['Approval', 'Version', 'Reviewer', 'Status', 'Submitted', 'Actions']}
                loading={approvals.isFetching} error={approvals.error} empty={!approvals.records?.length} count={approvals.currentData?.count} {...paging}>
                {approvals.records?.map((item) => <tr key={item.id} className="transition-colors hover:bg-purple-50/40 dark:hover:bg-purple-950/20">
                  <th scope="row" className="px-3.5 py-2.5 text-left">
                    <button type="button" onClick={() => read('Approval', item.id)} className="font-semibold text-[#4338ca] hover:underline dark:text-purple-300">
                      {item.Approval_Id}
                    </button>
                  </th>
                  <td className="px-3.5 py-2.5">#{item.Version}</td>
                  <td className="px-3.5 py-2.5">{item.Reviewer ?? '—'}</td>
                  <td className="px-3.5 py-2.5"><Status value={item.Status} options={currentStatuses} /></td>
                  <td className="px-3.5 py-2.5 text-slate-500">{shortDate(item.Submitted_Date)}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <div className="inline-flex items-center gap-1">
                      <ActionIconButton label="Details" tone="slate" onClick={() => read('Approval', item.id)}>
                        <Eye className="h-3.5 w-3.5" />
                      </ActionIconButton>
                      <ActionIconButton label="Version" tone="purple" onClick={() => read('Version', item.Version)}>
                        <History className="h-3.5 w-3.5" />
                      </ActionIconButton>
                    </div>
                  </td>
                </tr>)}
              </Table>}
            </div>
          )}

          {tab === 'Approvals' && approvalMode === 'inbox' && <ApprovalInbox open={setPanel} />}
        </main>
      </div>
      {activePanel?.mode === 'edit' && <RecordEditor key={`${activePanel.resource}:${activePanel.id ?? activePanel.parent ?? 'new'}:${activePanel.sourceVersion ?? (activePanel.id ? 'edit' : 'create')}`}
        resource={activePanel.resource} id={activePanel.id} kind={activePanel.kind} parent={activePanel.parent} sourceVersion={activePanel.sourceVersion} close={closePanel}
        saved={(id, options) => {
          setPage(1);
          setDismissed(false);
          setPanel(activePanel.resource === 'Article' ? { mode: 'preview', resource: 'Article', id, submissionError: options?.submissionError } : undefined);
        }} />}
      {activePanel?.mode === 'preview' && <Preview key={`${activePanel.resource}:${activePanel.id}`} panel={activePanel}
        close={closePanel} open={(next) => { setDismissed(false); setPanel(next); }} showVersions={showVersions} categoryNames={categoryNames} />}
    </div>

    {panel?.mode === 'workflow' && <WorkflowPanel panel={panel} close={() => setPanel(undefined)}
      done={() => read('Article', panel.article)} />}
    {panel?.mode === 'restore' && <RestoreVersionPanel panel={panel} close={() => setPanel(undefined)}
      done={(articleId) => read('Article', articleId)} />}
    <ConfirmDeleteDialog isOpen={!!deleteTarget} title="Delete Record" loading={deleting.isLoading}
      description={deleteTarget ? `Delete “${deleteTarget.name}”? This action cannot be undone.` : undefined}
      onClose={() => setDeleteTarget(undefined)}
      onConfirm={async () => {
        if (!deleteTarget) return;
        try {
          setPanel((current) => current && 'resource' in current &&
            current.resource === deleteTarget.resource && current.id === deleteTarget.id ? undefined : current);
          await remove({ resource: deleteTarget.resource, id: deleteTarget.id }).unwrap();
          if (deleteTarget.resource === 'Category') {
            setCategory((selected) => selected === deleteTarget.id ? undefined : selected);
          }
          setPage(1);
          toast.success('Record deleted');
        } catch (error) { toast.error(errorText(error)); }
      }} />
  </div>;
}
