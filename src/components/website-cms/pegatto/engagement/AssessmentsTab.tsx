'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import {
  PEGATTO_ASSESSMENT_PRODUCTS,
  type PegattoAssessmentBand,
  type PegattoAssessmentDiagnosisItem,
  type PegattoAssessmentProduct,
  type PegattoAssessmentQuestion,
  type PegattoAssessmentSubmission,
  type PegattoAssessmentTemplate,
  type PegattoCrmSyncStatus,
  useCreatePegattoAssessmentTemplateMutation,
  useDeletePegattoAssessmentSubmissionMutation,
  useGetPegattoAssessmentSubmissionsQuery,
  useGetPegattoAssessmentTemplatesQuery,
  useUpdatePegattoAssessmentTemplateMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoCharCounter } from '../PegattoCharCounter';
import {
  extractPegattoFieldErrors,
  formatPegattoDateTime,
  showPegattoRevalidationToast,
} from '../blog/blogHelpers';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

const SUBMISSIONS_PAGE_SIZE = 20;
const ALL_VALUE = '__all__';

const INTRO_HEADING_MAX = 100;
const INTRO_LEAD_MAX = 250;
const QUESTION_TEXT_MAX = 150;
const GAP_DIAGNOSIS_MAX = 400;
const OPTION_TEXT_MAX = 120;
const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 10;
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;

const PRODUCT_LABELS = new Map<PegattoAssessmentProduct, string>(
  PEGATTO_ASSESSMENT_PRODUCTS.map((item) => [item.value, item.label]),
);

const PRODUCT_FILTER_ITEMS = [
  { value: ALL_VALUE, label: 'All Products' },
  ...PEGATTO_ASSESSMENT_PRODUCTS.map((item) => ({
    value: item.value,
    label: item.label,
  })),
];

const BAND_FILTER_ITEMS: ReadonlyArray<{ value: string; label: string }> = [
  { value: ALL_VALUE, label: 'All Bands' },
  { value: 'WELL CONNECTED', label: 'WELL CONNECTED' },
  { value: 'PARTLY CONNECTED', label: 'PARTLY CONNECTED' },
  { value: 'MOSTLY MANUAL', label: 'MOSTLY MANUAL' },
];

const CRM_SYNC_FILTER_ITEMS: ReadonlyArray<{ value: string; label: string }> = [
  { value: ALL_VALUE, label: 'All CRM States' },
  { value: 'synced', label: 'Synced' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Pending' },
];

const OPTION_SCORE_ITEMS = [
  { value: '0', label: '0 — Manual / Ad-hoc' },
  { value: '1', label: '1 — Partial' },
  { value: '2', label: '2 — Connected' },
];

function extract400FieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  if ((error as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(error);
}

function getBandBadgeClass(band: PegattoAssessmentBand | string): string {
  if (band === 'WELL CONNECTED') {
    return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  }
  if (band === 'PARTLY CONNECTED') {
    return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300';
  }
  return 'border-destructive/30 bg-destructive/15 text-destructive';
}

function getCrmSyncBadgeClass(status: PegattoCrmSyncStatus): string {
  if (status === 'synced') {
    return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  }
  if (status === 'failed') {
    return 'border-destructive/30 bg-destructive/15 text-destructive';
  }
  return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300';
}

function renderDiagnosisItem(
  item: PegattoAssessmentDiagnosisItem,
  index: number,
): React.ReactNode {
  if (typeof item === 'string') {
    return (
      <li
        key={index}
        className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
      >
        {item}
      </li>
    );
  }
  const heading = item.questionText ?? item.question ?? '';
  const diagnosis = item.diagnosis ?? '';
  return (
    <li
      key={index}
      className="space-y-1 rounded-lg border border-border bg-background px-3 py-2 text-xs"
    >
      {heading ? (
        <p className="font-medium text-foreground">{heading}</p>
      ) : null}
      {diagnosis ? (
        <p className="text-muted-foreground">{diagnosis}</p>
      ) : null}
    </li>
  );
}

interface EditableQuestion extends PegattoAssessmentQuestion {
  clientKey: string;
}

interface TemplateDraft {
  id: number | null;
  product: PegattoAssessmentProduct;
  introHeading: string;
  introLead: string;
  questions: EditableQuestion[];
}

function makeNewQuestion(
  product: PegattoAssessmentProduct,
  uniqueId: string,
): EditableQuestion {
  return {
    clientKey: uniqueId,
    id: uniqueId,
    question: '',
    gap: '',
    options: [
      { text: '', score: 0 },
      { text: '', score: 2 },
    ],
  };
}

function templateToDraft(
  product: PegattoAssessmentProduct,
  template: PegattoAssessmentTemplate | undefined,
  fallbackId: string,
): TemplateDraft {
  if (!template) {
    return {
      id: null,
      product,
      introHeading: '',
      introLead: '',
      questions: [makeNewQuestion(product, fallbackId)],
    };
  }
  return {
    id: template.id,
    product,
    introHeading: template.intro_heading ?? '',
    introLead: template.intro_lead ?? '',
    questions:
      template.questions.length > 0
        ? template.questions.map((q, idx) => ({
            clientKey: q.id || `${product}-existing-${idx}`,
            id: q.id,
            question: q.question ?? '',
            gap: q.gap ?? '',
            options:
              q.options && q.options.length > 0
                ? q.options.map((opt) => ({
                    text: opt.text ?? '',
                    score: opt.score ?? 0,
                  }))
                : [
                    { text: '', score: 0 },
                    { text: '', score: 2 },
                  ],
          }))
        : [makeNewQuestion(product, fallbackId)],
  };
}

/** Assessments tab with Submissions inspector (flat CRM sync & detail drawer) and 5-product Templates editor. */
export function AssessmentsTab() {
  const [subTab, setSubTab] = useState<'submissions' | 'templates'>('submissions');

  // Submissions state
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState<PegattoAssessmentProduct | ''>('');
  const [bandFilter, setBandFilter] = useState<string>('');
  const [demoOnly, setDemoOnly] = useState(false);
  const [crmSyncFilter, setCrmSyncFilter] = useState<PegattoCrmSyncStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selectedSubmission, setSelectedSubmission] =
    useState<PegattoAssessmentSubmission | null>(null);
  const [submissionToDelete, setSubmissionToDelete] =
    useState<PegattoAssessmentSubmission | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const {
    data: submissionsData,
    isLoading: isSubmissionsLoading,
    isFetching: isSubmissionsFetching,
    isError: isSubmissionsError,
    error: submissionsError,
    refetch: refetchSubmissions,
  } = useGetPegattoAssessmentSubmissionsQuery({
    page,
    page_size: SUBMISSIONS_PAGE_SIZE,
    product: productFilter || undefined,
    band: bandFilter || undefined,
    requested_demo: demoOnly ? true : undefined,
    crm_sync_status: crmSyncFilter || undefined,
    search: debouncedSearch.trim() || undefined,
  });

  const [deleteSubmission, { isLoading: isDeletingSubmission }] =
    useDeletePegattoAssessmentSubmissionMutation();

  const submissions = submissionsData?.results ?? [];
  const totalSubmissions = submissionsData?.count ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil(totalSubmissions / SUBMISSIONS_PAGE_SIZE),
  );
  const hasPrevious = Boolean(submissionsData?.previous) || page > 1;
  const hasNext = Boolean(submissionsData?.next) || page < totalPages;

  // Templates state
  const introHeadingId = useId();
  const introLeadId = useId();
  const [selectedProduct, setSelectedProduct] =
    useState<PegattoAssessmentProduct>('education');
  const nextSuffixRef = useRef(1);

  const {
    data: templates = [],
    isLoading: isTemplatesLoading,
    isError: isTemplatesError,
    error: templatesError,
    refetch: refetchTemplates,
  } = useGetPegattoAssessmentTemplatesQuery();

  const [createTemplate, { isLoading: isCreatingTemplate }] =
    useCreatePegattoAssessmentTemplateMutation();
  const [updateTemplate, { isLoading: isUpdatingTemplate }] =
    useUpdatePegattoAssessmentTemplateMutation();

  const isSavingTemplate = isCreatingTemplate || isUpdatingTemplate;

  const currentProductTemplate = useMemo(
    () => templates.find((item) => item.product === selectedProduct),
    [templates, selectedProduct],
  );

  function generateQuestionId(product: PegattoAssessmentProduct): string {
    const seq = nextSuffixRef.current;
    nextSuffixRef.current += 1;
    return `${product}-q${Date.now()}${seq}`;
  }

  const [draft, setDraft] = useState<TemplateDraft>(() =>
    templateToDraft('education', undefined, `education-q${Date.now()}`),
  );
  const [templateFieldErrors, setTemplateFieldErrors] = useState<
    Record<string, string>
  >({});
  const [templateFormError, setTemplateFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (dirty) return;
    setDraft(
      templateToDraft(
        selectedProduct,
        currentProductTemplate,
        `${selectedProduct}-q${Date.now()}`,
      ),
    );
    setTemplateFieldErrors({});
    setTemplateFormError(null);
  }, [selectedProduct, currentProductTemplate, dirty]);

  function handleSelectTemplateProduct(product: PegattoAssessmentProduct) {
    const matching = templates.find((item) => item.product === product);
    setSelectedProduct(product);
    setDirty(false);
    setDraft(
      templateToDraft(product, matching, `${product}-q${Date.now()}`),
    );
    setTemplateFieldErrors({});
    setTemplateFormError(null);
  }

  function updateDraft(updater: (prev: TemplateDraft) => TemplateDraft) {
    setDirty(true);
    setDraft((prev) => updater(prev));
  }

  function handleAddQuestion() {
    if (draft.questions.length >= MAX_QUESTIONS) return;
    const newId = generateQuestionId(draft.product);
    updateDraft((prev) => ({
      ...prev,
      questions: [...prev.questions, makeNewQuestion(prev.product, newId)],
    }));
  }

  function handleRemoveQuestion(index: number) {
    if (draft.questions.length <= MIN_QUESTIONS) return;
    updateDraft((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  }

  function handleMoveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.questions.length) return;
    updateDraft((prev) => {
      const next = [...prev.questions];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, questions: next };
    });
  }

  function handleQuestionFieldChange(
    index: number,
    field: 'question' | 'gap',
    value: string,
  ) {
    updateDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === index ? { ...q, [field]: value } : q,
      ),
    }));
  }

  function handleAddOption(questionIndex: number) {
    updateDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== questionIndex || q.options.length >= MAX_OPTIONS) return q;
        return {
          ...q,
          options: [...q.options, { text: '', score: 1 }],
        };
      }),
    }));
  }

  function handleRemoveOption(questionIndex: number, optionIndex: number) {
    updateDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== questionIndex || q.options.length <= MIN_OPTIONS) return q;
        return {
          ...q,
          options: q.options.filter((_, oi) => oi !== optionIndex),
        };
      }),
    }));
  }

  function handleOptionChange(
    questionIndex: number,
    optionIndex: number,
    field: 'text' | 'score',
    value: string | number,
  ) {
    updateDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== questionIndex) return q;
        return {
          ...q,
          options: q.options.map((opt, oi) =>
            oi === optionIndex ? { ...opt, [field]: value } : opt,
          ),
        };
      }),
    }));
  }

  async function handleSaveTemplate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTemplateFieldErrors({});
    setTemplateFormError(null);

    const payload = {
      product: draft.product,
      intro_heading: draft.introHeading.trim(),
      intro_lead: draft.introLead.trim(),
      questions: draft.questions.map((q) => ({
        ...(q.id ? { id: q.id } : {}),
        question: q.question.trim(),
        gap: q.gap.trim(),
        options: q.options.map((opt) => ({
          text: opt.text.trim(),
          score: Number(opt.score),
        })),
      })),
    };

    try {
      const response =
        draft.id !== null
          ? await updateTemplate({ id: draft.id, body: payload }).unwrap()
          : await createTemplate(payload).unwrap();
      setDirty(false);
      setDraft(
        templateToDraft(
          response.product,
          response,
          `${response.product}-q${Date.now()}`,
        ),
      );
      showPegattoRevalidationToast(
        response,
        `Saved ${PRODUCT_LABELS.get(response.product) ?? response.product} template.`,
      );
    } catch (err) {
      const extracted = extract400FieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setTemplateFieldErrors(extracted);
        const topError =
          extracted.questions ??
          extracted.non_field_errors ??
          extracted.detail ??
          null;
        if (topError) {
          setTemplateFormError(topError);
        }
      } else {
        const message = getPegattoApiErrorMessage(
          err,
          'Failed to save assessment template.',
        );
        setTemplateFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleConfirmDeleteSubmission() {
    if (!submissionToDelete) return;
    const target = submissionToDelete;
    try {
      await deleteSubmission(target.id).unwrap();
      toast.success(`Deleted assessment submission from "${target.submitter_name}".`);
      if (selectedSubmission?.id === target.id) {
        setSelectedSubmission(null);
      }
      setSubmissionToDelete(null);
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to delete assessment submission.'),
      );
    }
  }

  return (
    <Tabs
      value={subTab}
      onValueChange={(value) => {
        if (value === 'submissions' || value === 'templates') {
          setSubTab(value);
        }
      }}
      className="space-y-4"
    >
      <TabsList className="w-fit">
        <TabsTrigger value="submissions">Submissions</TabsTrigger>
        <TabsTrigger value="templates">Templates</TabsTrigger>
      </TabsList>

      {/* Submissions View */}
      <TabsContent value="submissions" className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search submitter name, email, or company..."
                aria-label="Search assessment submissions"
                className="mb-0 border-border bg-background pl-8 text-foreground"
              />
            </div>

            <div className="w-40">
              <Select
                value={productFilter || ALL_VALUE}
                items={PRODUCT_FILTER_ITEMS}
                onValueChange={(value) => {
                  setProductFilter(
                    !value || value === ALL_VALUE
                      ? ''
                      : (value as PegattoAssessmentProduct),
                  );
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Filter by product"
                  className="border-border bg-background text-foreground"
                >
                  <SelectValue placeholder="All Products" />
                </SelectTrigger>
                <SelectContent>
                  {PRODUCT_FILTER_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-44">
              <Select
                value={bandFilter || ALL_VALUE}
                items={[...BAND_FILTER_ITEMS]}
                onValueChange={(value) => {
                  setBandFilter(!value || value === ALL_VALUE ? '' : value);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Filter by maturity band"
                  className="border-border bg-background text-foreground"
                >
                  <SelectValue placeholder="All Bands" />
                </SelectTrigger>
                <SelectContent>
                  {BAND_FILTER_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-40">
              <Select
                value={crmSyncFilter || ALL_VALUE}
                items={[...CRM_SYNC_FILTER_ITEMS]}
                onValueChange={(value) => {
                  setCrmSyncFilter(
                    !value || value === ALL_VALUE
                      ? ''
                      : (value as PegattoCrmSyncStatus),
                  );
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Filter by CRM sync status"
                  className="border-border bg-background text-foreground"
                >
                  <SelectValue placeholder="All CRM States" />
                </SelectTrigger>
                <SelectContent>
                  {CRM_SYNC_FILTER_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div
              role="group"
              aria-label="Filter by demo request"
              className="flex items-center gap-1 rounded-lg border border-border bg-background p-1"
            >
              <Button
                type="button"
                size="xs"
                variant={!demoOnly ? 'default' : 'ghost'}
                aria-pressed={!demoOnly}
                onClick={() => {
                  setDemoOnly(false);
                  setPage(1);
                }}
                className={
                  !demoOnly
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground'
                }
              >
                All
              </Button>
              <Button
                type="button"
                size="xs"
                variant={demoOnly ? 'default' : 'ghost'}
                aria-pressed={demoOnly}
                onClick={() => {
                  setDemoOnly(true);
                  setPage(1);
                }}
                className={
                  demoOnly
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground'
                }
              >
                Demo Requested
              </Button>
            </div>
          </div>
        </div>

        {isSubmissionsLoading ? (
          <Card
            aria-busy="true"
            aria-label="Loading assessment submissions"
            className="border-border bg-card"
          >
            <CardContent className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between gap-4">
                  <Skeleton className="h-4 w-52" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-28" />
                </div>
              ))}
            </CardContent>
          </Card>
        ) : isSubmissionsError ? (
          <Card className="border-destructive/40 bg-card">
            <CardContent className="flex flex-col items-start gap-3 p-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                <p className="font-medium">Failed to load submissions</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {getPegattoApiErrorMessage(
                  submissionsError,
                  'Could not load assessment submissions.',
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void refetchSubmissions()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : submissions.length === 0 ? (
          <Card className="border-border bg-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <ClipboardCheck
                className="h-10 w-10 text-muted-foreground/60"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-base font-medium text-foreground">
                  No assessment submissions found
                </p>
                <p className="text-sm text-muted-foreground">
                  Adjust filters or wait for new product maturity evaluations.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead>Submitter</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Band</TableHead>
                  <TableHead>Demo</TableHead>
                  <TableHead>CRM Sync</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((item) => (
                  <TableRow key={item.id} className="border-border">
                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="font-medium text-foreground">
                          {item.submitter_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.submitter_company || '—'}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {item.submitter_email}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {PRODUCT_LABELS.get(item.product) ?? item.product}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-medium text-foreground">
                      {item.score} / {item.max_score}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getBandBadgeClass(item.band)}>
                        {item.band}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {item.requested_demo ? (
                        <Badge
                          variant="outline"
                          className="border-primary/30 bg-primary/10 text-primary"
                        >
                          Demo Requested
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">No</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={getCrmSyncBadgeClass(item.crm_sync_status)}
                        >
                          {item.crm_sync_status}
                        </Badge>
                        {item.crm_lead_id ? (
                          <span className="font-mono text-xs text-muted-foreground">
                            #{item.crm_lead_id}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => setSelectedSubmission(item)}
                          className="border-border text-foreground"
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          View Details
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => setSubmissionToDelete(item)}
                          className="border-destructive/30 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}

        {!isSubmissionsLoading && !isSubmissionsError ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>
              Page {page} of {totalPages} · {totalSubmissions}{' '}
              {totalSubmissions === 1 ? 'submission' : 'submissions'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasPrevious || isSubmissionsFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="border-border text-foreground"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasNext || isSubmissionsFetching}
                onClick={() => setPage((current) => current + 1)}
                className="border-border text-foreground"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null}
      </TabsContent>

      {/* Templates View */}
      <TabsContent value="templates" className="space-y-4">
        <div
          role="group"
          aria-label="Select assessment product template"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3"
        >
          {PEGATTO_ASSESSMENT_PRODUCTS.map((product) => {
            const isSelected = selectedProduct === product.value;
            const exists = templates.some((item) => item.product === product.value);
            return (
              <Button
                key={product.value}
                type="button"
                size="sm"
                variant={isSelected ? 'default' : 'outline'}
                aria-pressed={isSelected}
                onClick={() => handleSelectTemplateProduct(product.value)}
                className={cn(
                  isSelected
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border text-foreground',
                )}
              >
                <span>{product.label}</span>
                {!exists ? (
                  <span className="text-[10px] opacity-80">(New)</span>
                ) : null}
              </Button>
            );
          })}
        </div>

        {isTemplatesLoading ? (
          <Card aria-busy="true" className="border-border bg-card">
            <CardContent className="space-y-3 p-6">
              <Skeleton className="h-6 w-64" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-40 w-full" />
            </CardContent>
          </Card>
        ) : isTemplatesError ? (
          <Card className="border-destructive/40 bg-card">
            <CardContent className="flex flex-col items-start gap-3 p-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                <p className="font-medium">Failed to load assessment templates</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {getPegattoApiErrorMessage(
                  templatesError,
                  'Could not fetch assessment templates.',
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void refetchTemplates()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={(event) => void handleSaveTemplate(event)} className="space-y-4">
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base text-foreground">
                      {PRODUCT_LABELS.get(draft.product) ?? draft.product} Template
                    </CardTitle>
                    <CardDescription>
                      Configure intro copy and 1–10 scored maturity questions. Existing question IDs remain locked to preserve historical analytics.
                    </CardDescription>
                  </div>
                  <Button
                    type="submit"
                    disabled={isSavingTemplate}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    {isSavingTemplate ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden="true" />
                    )}
                    Save Template
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                {templateFormError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  >
                    {templateFormError}
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={introHeadingId}>Intro Heading *</Label>
                    <PegattoCharCounter
                      current={draft.introHeading.length}
                      max={INTRO_HEADING_MAX}
                    />
                  </div>
                  <Input
                    id={introHeadingId}
                    required
                    maxLength={INTRO_HEADING_MAX}
                    value={draft.introHeading}
                    onChange={(event) =>
                      updateDraft((prev) => ({
                        ...prev,
                        introHeading: event.target.value,
                      }))
                    }
                    placeholder="e.g. Education Digital Maturity Check"
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {templateFieldErrors.intro_heading ? (
                    <p role="alert" className="text-xs text-destructive">
                      {templateFieldErrors.intro_heading}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={introLeadId}>Intro Lead *</Label>
                    <PegattoCharCounter
                      current={draft.introLead.length}
                      max={INTRO_LEAD_MAX}
                    />
                  </div>
                  <Textarea
                    id={introLeadId}
                    required
                    maxLength={INTRO_LEAD_MAX}
                    rows={2}
                    value={draft.introLead}
                    onChange={(event) =>
                      updateDraft((prev) => ({
                        ...prev,
                        introLead: event.target.value,
                      }))
                    }
                    placeholder="Short lead description shown at the start of the assessment..."
                    className="border-border bg-background text-foreground"
                  />
                  {templateFieldErrors.intro_lead ? (
                    <p role="alert" className="text-xs text-destructive">
                      {templateFieldErrors.intro_lead}
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Questions ({draft.questions.length} / {MAX_QUESTIONS})
                </h3>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={draft.questions.length >= MAX_QUESTIONS}
                  onClick={handleAddQuestion}
                  className="border-border text-foreground"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Question
                </Button>
              </div>

              {draft.questions.map((question, qIndex) => {
                const questionInputId = `assessment-q-text-${question.clientKey}`;
                const gapInputId = `assessment-q-gap-${question.clientKey}`;
                return (
                  <Card key={question.clientKey} className="border-border bg-card">
                    <CardHeader className="border-b border-border pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            Question {qIndex + 1}
                          </span>
                          {question.id ? (
                            <Badge variant="outline" className="font-mono text-[11px]">
                              {question.id}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="outline"
                            aria-label={`Move question ${qIndex + 1} up`}
                            disabled={qIndex === 0}
                            onClick={() => handleMoveQuestion(qIndex, -1)}
                            className="border-border"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="outline"
                            aria-label={`Move question ${qIndex + 1} down`}
                            disabled={qIndex === draft.questions.length - 1}
                            onClick={() => handleMoveQuestion(qIndex, 1)}
                            className="border-border"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={draft.questions.length <= MIN_QUESTIONS}
                            onClick={() => handleRemoveQuestion(qIndex)}
                            className="border-destructive/30 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4 pt-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={questionInputId}>Question Text *</Label>
                          <PegattoCharCounter
                            current={question.question.length}
                            max={QUESTION_TEXT_MAX}
                          />
                        </div>
                        <Input
                          id={questionInputId}
                          required
                          maxLength={QUESTION_TEXT_MAX}
                          value={question.question}
                          onChange={(event) =>
                            handleQuestionFieldChange(
                              qIndex,
                              'question',
                              event.target.value,
                            )
                          }
                          placeholder="Ask how the team handles this workflow..."
                          className="mb-0 border-border bg-background text-foreground"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={gapInputId}>Gap Diagnosis *</Label>
                          <PegattoCharCounter
                            current={question.gap.length}
                            max={GAP_DIAGNOSIS_MAX}
                          />
                        </div>
                        <Textarea
                          id={gapInputId}
                          required
                          maxLength={GAP_DIAGNOSIS_MAX}
                          rows={2}
                          value={question.gap}
                          onChange={(event) =>
                            handleQuestionFieldChange(
                              qIndex,
                              'gap',
                              event.target.value,
                            )
                          }
                          placeholder="Diagnosis displayed when score is below full maturity..."
                          className="border-border bg-background text-foreground"
                        />
                      </div>

                      <div className="space-y-2.5 rounded-lg border border-border bg-background p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-foreground">
                            Scored Options ({question.options.length} / {MAX_OPTIONS})
                          </span>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={question.options.length >= MAX_OPTIONS}
                            onClick={() => handleAddOption(qIndex)}
                            className="border-border text-foreground"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Add Option
                          </Button>
                        </div>

                        <div className="space-y-2">
                          {question.options.map((option, optIndex) => {
                            const optTextId = `assessment-q-${question.clientKey}-opt-${optIndex}`;
                            const optScoreId = `assessment-q-${question.clientKey}-score-${optIndex}`;
                            return (
                              <div
                                key={optIndex}
                                className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-12 sm:items-end"
                              >
                                <div className="space-y-1 sm:col-span-7">
                                  <div className="flex items-center justify-between">
                                    <Label htmlFor={optTextId} className="text-xs">
                                      Option Text *
                                    </Label>
                                    <PegattoCharCounter
                                      current={option.text.length}
                                      max={OPTION_TEXT_MAX}
                                    />
                                  </div>
                                  <Input
                                    id={optTextId}
                                    required
                                    maxLength={OPTION_TEXT_MAX}
                                    value={option.text}
                                    onChange={(event) =>
                                      handleOptionChange(
                                        qIndex,
                                        optIndex,
                                        'text',
                                        event.target.value,
                                      )
                                    }
                                    placeholder={`Option ${optIndex + 1} label`}
                                    className="mb-0 border-border bg-background text-foreground"
                                  />
                                </div>

                                <div className="space-y-1 sm:col-span-4">
                                  <Label htmlFor={optScoreId} className="text-xs">
                                    Score
                                  </Label>
                                  <Select
                                    value={String(option.score)}
                                    items={OPTION_SCORE_ITEMS}
                                    onValueChange={(value) => {
                                      if (value !== null) {
                                        handleOptionChange(
                                          qIndex,
                                          optIndex,
                                          'score',
                                          Number(value),
                                        );
                                      }
                                    }}
                                  >
                                    <SelectTrigger
                                      id={optScoreId}
                                      className="border-border bg-background text-foreground"
                                    >
                                      <SelectValue placeholder="Score" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {OPTION_SCORE_ITEMS.map((scoreOpt) => (
                                        <SelectItem
                                          key={scoreOpt.value}
                                          value={scoreOpt.value}
                                        >
                                          {scoreOpt.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="flex justify-end sm:col-span-1">
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={`Remove option ${optIndex + 1}`}
                                    disabled={question.options.length <= MIN_OPTIONS}
                                    onClick={() => handleRemoveOption(qIndex, optIndex)}
                                    className="text-destructive hover:bg-destructive/10"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </form>
        )}
      </TabsContent>

      {/* Submission Detail Sheet */}
      <Sheet
        open={selectedSubmission !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSubmission(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto border-border bg-card text-foreground sm:max-w-2xl"
        >
          {selectedSubmission ? (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle>{selectedSubmission.submitter_name}</SheetTitle>
                <SheetDescription>
                  {PRODUCT_LABELS.get(selectedSubmission.product) ??
                    selectedSubmission.product}{' '}
                  assessment submitted{' '}
                  {formatPegattoDateTime(selectedSubmission.created_at)}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 p-4 text-sm">
                {/* Score & Band Summary */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background p-3">
                  <span className="font-mono text-base font-semibold text-foreground">
                    {selectedSubmission.score} / {selectedSubmission.max_score}
                  </span>
                  <Badge
                    variant="outline"
                    className={getBandBadgeClass(selectedSubmission.band)}
                  >
                    {selectedSubmission.band}
                  </Badge>
                  {selectedSubmission.requested_demo ? (
                    <Badge
                      variant="outline"
                      className="border-primary/30 bg-primary/10 text-primary"
                    >
                      Demo Requested
                      {selectedSubmission.demo_requested_at
                        ? ` · ${formatPegattoDateTime(selectedSubmission.demo_requested_at)}`
                        : ''}
                    </Badge>
                  ) : null}
                </div>

                {/* Submitter Contact Snapshot */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Submitter Snapshot
                  </h4>
                  <dl className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-background p-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Email</dt>
                      <dd className="font-mono text-foreground">
                        {selectedSubmission.submitter_email || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Company</dt>
                      <dd className="text-foreground">
                        {selectedSubmission.submitter_company || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Phone</dt>
                      <dd className="font-mono text-foreground">
                        {[
                          selectedSubmission.country_code,
                          selectedSubmission.submitter_phone,
                        ]
                          .filter(Boolean)
                          .join(' ') || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Page URL</dt>
                      <dd className="truncate font-mono text-foreground">
                        {selectedSubmission.page_url || '—'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* CRM Sync Status */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    CRM Lead Sync
                  </h4>
                  <div className="space-y-2 rounded-xl border border-border bg-background p-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={getCrmSyncBadgeClass(
                          selectedSubmission.crm_sync_status,
                        )}
                      >
                        {selectedSubmission.crm_sync_status}
                      </Badge>
                      {selectedSubmission.crm_lead_id ? (
                        <span className="font-mono text-foreground">
                          CRM Lead #{selectedSubmission.crm_lead_id}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          No CRM lead ID recorded
                        </span>
                      )}
                    </div>
                    {selectedSubmission.crm_error ? (
                      <p role="alert" className="text-destructive">
                        {selectedSubmission.crm_error}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Answers */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Answers ({(selectedSubmission.answers ?? []).length})
                  </h4>
                  {(selectedSubmission.answers ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No answer breakdown captured.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {(selectedSubmission.answers ?? []).map((ans, index) => (
                        <li
                          key={ans.questionId ?? index}
                          className="space-y-1 rounded-lg border border-border bg-background p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-foreground">
                              {ans.questionText || `Question ${index + 1}`}
                            </p>
                            {ans.score !== undefined ? (
                              <Badge variant="secondary" className="font-mono text-[11px]">
                                Score: {ans.score}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-muted-foreground">
                            {ans.selectedOptionText || '—'}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Gap Findings */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Gap Findings ({(selectedSubmission.gap_findings ?? []).length})
                  </h4>
                  {(selectedSubmission.gap_findings ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No gap findings recorded.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {(selectedSubmission.gap_findings ?? []).map((item, index) =>
                        renderDiagnosisItem(item, index),
                      )}
                    </ul>
                  )}
                </div>

                {/* Strengths */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Strengths ({(selectedSubmission.strengths ?? []).length})
                  </h4>
                  {(selectedSubmission.strengths ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No strengths recorded.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {(selectedSubmission.strengths ?? []).map((item, index) =>
                        renderDiagnosisItem(item, index),
                      )}
                    </ul>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={submissionToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setSubmissionToDelete(null);
        }}
        onConfirm={() => void handleConfirmDeleteSubmission()}
        title="Delete Assessment Submission"
        description={
          submissionToDelete
            ? `Are you sure you want to permanently delete the submission from "${submissionToDelete.submitter_name}"?`
            : undefined
        }
        itemType="assessment submission"
        isDeleting={isDeletingSubmission}
      />
    </Tabs>
  );
}
