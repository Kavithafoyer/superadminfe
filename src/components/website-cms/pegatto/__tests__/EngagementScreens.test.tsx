import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type PegattoAdminComment,
  type PegattoAssessmentSubmission,
  type PegattoAssessmentTemplate,
  type PegattoCommentOverviewItem,
  type PegattoNewsletterSubscriber,
  useCreatePegattoAssessmentTemplateMutation,
  useCreatePegattoNewsletterSubscriberMutation,
  useDeletePegattoAssessmentSubmissionMutation,
  useDeletePegattoCommentMutation,
  useDeletePegattoNewsletterSubscriberMutation,
  useGetPegattoAssessmentSubmissionsQuery,
  useGetPegattoAssessmentTemplatesQuery,
  useGetPegattoCommentsOverviewQuery,
  useGetPegattoNewsletterSubscribersQuery,
  useGetPegattoPostCommentsThreadQuery,
  useReplyPegattoCommentMutation,
  useUpdatePegattoAssessmentTemplateMutation,
  useUpdatePegattoCommentStatusMutation,
  useUpdatePegattoNewsletterSubscriberMutation,
} from '@/service/api/pegattoCmsApi';
import { EngagementHub } from '../engagement/EngagementHub';
import { CommentsModerationTab } from '../engagement/CommentsModerationTab';
import { NewsletterTab } from '../engagement/NewsletterTab';
import { AssessmentsTab } from '../engagement/AssessmentsTab';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/website-cms/pegatto/engagement',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('@/hooks/use-debounce', () => ({
  useDebounce: <T,>(value: T) => value,
}));

vi.mock('@/service/api/pegattoCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/pegattoCmsApi')>();
  return {
    ...actual,
    useGetPegattoCommentsOverviewQuery: vi.fn(),
    useGetPegattoPostCommentsThreadQuery: vi.fn(),
    useReplyPegattoCommentMutation: vi.fn(),
    useUpdatePegattoCommentStatusMutation: vi.fn(),
    useDeletePegattoCommentMutation: vi.fn(),
    useGetPegattoNewsletterSubscribersQuery: vi.fn(),
    useCreatePegattoNewsletterSubscriberMutation: vi.fn(),
    useUpdatePegattoNewsletterSubscriberMutation: vi.fn(),
    useDeletePegattoNewsletterSubscriberMutation: vi.fn(),
    useGetPegattoAssessmentTemplatesQuery: vi.fn(),
    useCreatePegattoAssessmentTemplateMutation: vi.fn(),
    useUpdatePegattoAssessmentTemplateMutation: vi.fn(),
    useGetPegattoAssessmentSubmissionsQuery: vi.fn(),
    useDeletePegattoAssessmentSubmissionMutation: vi.fn(),
  };
});

const SAMPLE_OVERVIEW: PegattoCommentOverviewItem[] = [
  {
    id: 101,
    title: 'Automating Campus Admissions',
    slug: 'automating-campus-admissions',
    total_comments: 3,
    pending_comments: 2,
    published_comments: 1,
    spam_comments: 0,
    latest_comment_at: '2026-12-09T11:30:00Z',
  },
  {
    id: 102,
    title: 'Retail POS Best Practices',
    slug: 'retail-pos-best-practices',
    total_comments: 1,
    pending_comments: 0,
    published_comments: 1,
    spam_comments: 0,
    latest_comment_at: '2026-12-07T08:15:00Z',
  },
];

const SAMPLE_THREAD: PegattoAdminComment[] = [
  {
    id: 501,
    post: 101,
    parent: null,
    commenter_name: 'Aisha Khan',
    commenter_email: 'aisha.khan@school.edu',
    content: 'Does this support multi-campus fee workflows?',
    status: 'published',
    is_author: false,
    likes_count: 4,
    legacy_payload_id: null,
    created_at: '2026-12-09T09:00:00Z',
    updated_at: '2026-12-09T09:00:00Z',
    replies: [
      {
        id: 502,
        post: 101,
        parent: 501,
        commenter_name: 'Pegatto Editorial',
        commenter_email: 'editorial@pegatto.com',
        content: 'Yes! Multi-campus fee ledgers are built in.',
        status: 'published',
        is_author: true,
        likes_count: 2,
        legacy_payload_id: null,
        created_at: '2026-12-09T10:00:00Z',
        updated_at: '2026-12-09T10:00:00Z',
        replies: [],
      },
    ],
  },
  {
    id: 503,
    post: 101,
    parent: null,
    commenter_name: 'Vikram Patel',
    commenter_email: 'vikram@campus.org',
    content: 'Waiting on moderation approval for our rollout question.',
    status: 'pending',
    is_author: false,
    likes_count: 0,
    legacy_payload_id: null,
    created_at: '2026-12-09T11:30:00Z',
    updated_at: '2026-12-09T11:30:00Z',
    replies: [],
  },
];

const SAMPLE_SUBSCRIBERS: PegattoNewsletterSubscriber[] = [
  {
    id: 1,
    email: 'ops@northstar.edu',
    name: 'Neha Rao',
    status: 'active',
    source: 'blog_cta',
    unsubscribed_at: null,
    legacy_payload_id: null,
    created_at: '2026-12-08T10:00:00Z',
    updated_at: '2026-12-08T10:00:00Z',
  },
  {
    id: 2,
    email: 'buyer@retailcorp.io',
    name: 'Samir Verma',
    status: 'unsubscribed',
    source: 'footer',
    unsubscribed_at: '2026-12-09T08:00:00Z',
    legacy_payload_id: null,
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-09T08:00:00Z',
  },
];

const SAMPLE_SUBMISSIONS: PegattoAssessmentSubmission[] = [
  {
    id: 77,
    submitter_name: 'Riya Sharma',
    submitter_email: 'riya@greenfield.edu',
    submitter_company: 'Greenfield Academy',
    submitter_phone: '9876543210',
    country_code: '+91',
    page_url: 'https://pegatto.com/education/assessment',
    requested_demo: true,
    demo_requested_at: '2026-12-09T07:30:00Z',
    product: 'education',
    score: 9,
    max_score: 12,
    band: 'PARTLY CONNECTED',
    answers: [
      {
        questionId: 'education-q1',
        questionText: 'How do you track admissions inquiries?',
        selectedOptionText: 'Shared spreadsheets with manual follow-ups',
        score: 1,
      },
    ],
    gap_findings: [
      {
        questionText: 'How do you track admissions inquiries?',
        diagnosis: 'Inquiry leakage occurs when counselors update sheets manually.',
      },
      'Fee reminders are still sent manually each term.',
    ],
    strengths: [
      {
        question: 'Attendance tracking',
        diagnosis: 'Digital roll call already standardized across classrooms.',
      },
      'Parent communication cadence is well defined.',
    ],
    crm_sync_status: 'synced',
    crm_lead_id: 'LEAD-4092',
    crm_error: '',
    legacy_payload_id: null,
    created_at: '2026-12-09T07:20:00Z',
    updated_at: '2026-12-09T07:30:00Z',
  },
];

const SAMPLE_TEMPLATES: PegattoAssessmentTemplate[] = [
  {
    id: 11,
    product: 'education',
    intro_heading: 'Education Readiness Check',
    intro_lead: 'Evaluate how connected your admissions, academics, and fee operations are.',
    questions: [
      {
        id: 'education-q1',
        question: 'How do you track admissions inquiries?',
        gap: 'Disconnected spreadsheets slow counselor response times.',
        options: [
          { text: 'Paper registers only', score: 0 },
          { text: 'Shared spreadsheets', score: 1 },
          { text: 'Automated CRM pipeline', score: 2 },
        ],
      },
    ],
    legacy_payload_id: null,
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-08T10:00:00Z',
  },
];

describe('Pegatto Engagement Hub Screens', () => {
  const replyCommentMock = vi.fn();
  const updateCommentStatusMock = vi.fn();
  const deleteCommentMock = vi.fn();
  const createSubscriberMock = vi.fn();
  const updateSubscriberMock = vi.fn();
  const deleteSubscriberMock = vi.fn();
  const createTemplateMock = vi.fn();
  const updateTemplateMock = vi.fn();
  const deleteSubmissionMock = vi.fn();

  beforeEach(() => {
    window.history.replaceState({}, '', '/website-cms/pegatto/engagement');

    vi.mocked(useGetPegattoCommentsOverviewQuery).mockReturnValue({
      data: SAMPLE_OVERVIEW,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoCommentsOverviewQuery>);

    vi.mocked(useGetPegattoPostCommentsThreadQuery).mockReturnValue({
      data: SAMPLE_THREAD,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoPostCommentsThreadQuery>);

    vi.mocked(useGetPegattoNewsletterSubscribersQuery).mockReturnValue({
      data: {
        count: SAMPLE_SUBSCRIBERS.length,
        next: null,
        previous: null,
        results: SAMPLE_SUBSCRIBERS,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoNewsletterSubscribersQuery>);

    vi.mocked(useGetPegattoAssessmentSubmissionsQuery).mockReturnValue({
      data: {
        count: SAMPLE_SUBMISSIONS.length,
        next: null,
        previous: null,
        results: SAMPLE_SUBMISSIONS,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoAssessmentSubmissionsQuery>);

    vi.mocked(useGetPegattoAssessmentTemplatesQuery).mockReturnValue({
      data: SAMPLE_TEMPLATES,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoAssessmentTemplatesQuery>);

    replyCommentMock.mockReset();
    updateCommentStatusMock.mockReset();
    deleteCommentMock.mockReset();
    createSubscriberMock.mockReset();
    updateSubscriberMock.mockReset();
    deleteSubscriberMock.mockReset();
    createTemplateMock.mockReset();
    updateTemplateMock.mockReset();
    deleteSubmissionMock.mockReset();

    vi.mocked(useReplyPegattoCommentMutation).mockReturnValue([
      replyCommentMock,
      { isLoading: false } as unknown as ReturnType<typeof useReplyPegattoCommentMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoCommentStatusMutation).mockReturnValue([
      updateCommentStatusMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoCommentStatusMutation>[1],
    ]);
    vi.mocked(useDeletePegattoCommentMutation).mockReturnValue([
      deleteCommentMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoCommentMutation>[1],
    ]);
    vi.mocked(useCreatePegattoNewsletterSubscriberMutation).mockReturnValue([
      createSubscriberMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useCreatePegattoNewsletterSubscriberMutation
      >[1],
    ]);
    vi.mocked(useUpdatePegattoNewsletterSubscriberMutation).mockReturnValue([
      updateSubscriberMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useUpdatePegattoNewsletterSubscriberMutation
      >[1],
    ]);
    vi.mocked(useDeletePegattoNewsletterSubscriberMutation).mockReturnValue([
      deleteSubscriberMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useDeletePegattoNewsletterSubscriberMutation
      >[1],
    ]);
    vi.mocked(useCreatePegattoAssessmentTemplateMutation).mockReturnValue([
      createTemplateMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useCreatePegattoAssessmentTemplateMutation
      >[1],
    ]);
    vi.mocked(useUpdatePegattoAssessmentTemplateMutation).mockReturnValue([
      updateTemplateMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useUpdatePegattoAssessmentTemplateMutation
      >[1],
    ]);
    vi.mocked(useDeletePegattoAssessmentSubmissionMutation).mockReturnValue([
      deleteSubmissionMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useDeletePegattoAssessmentSubmissionMutation
      >[1],
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('EngagementHub renders header, breadcrumbs, and deep-link initialTab states', () => {
    const { rerender } = render(<EngagementHub initialTab="comments" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Engagement' })).toBeTruthy();
    expect(screen.getByText('Website CMS')).toBeTruthy();
    expect(screen.getByText('Pegatto Website')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Comments' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getAllByText('Automating Campus Admissions').length).toBeGreaterThanOrEqual(1);

    rerender(<EngagementHub initialTab="newsletter" />);
    expect(screen.getByRole('tab', { name: 'Newsletter' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('ops@northstar.edu')).toBeTruthy();

    cleanup();
    render(<EngagementHub initialTab="assessments" />);
    expect(screen.getByRole('tab', { name: 'Assessments' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('Greenfield Academy')).toBeTruthy();

    cleanup();
    window.history.replaceState({}, '', '/website-cms/pegatto/engagement?tab=newsletter');
    render(<EngagementHub />);
    expect(screen.getByRole('tab', { name: 'Newsletter' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('CommentsModerationTab displays real commenter_email, Author badge, inline reply, status moderation with revalidation toast, and cascade delete', async () => {
    replyCommentMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_THREAD[0],
          id: 504,
          parent: 503,
          is_author: true,
          content: 'Thanks Vikram, happy to help!',
          revalidation: { triggered: true, tags: ['blog'], error: null },
        }),
    });
    updateCommentStatusMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_THREAD[0],
          status: 'spam',
          revalidation: { triggered: true, tags: ['blog'], error: null },
        }),
    });
    deleteCommentMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<CommentsModerationTab />);

    // Overview sorted list + pending badge + auto-selected first post thread
    expect(screen.getAllByText('Automating Campus Admissions').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('2 Pending')).toBeTruthy();
    expect(useGetPegattoPostCommentsThreadQuery).toHaveBeenLastCalledWith(101, {
      skip: false,
    });

    // Real commenter emails & Author verified badge
    expect(screen.getByText('aisha.khan@school.edu')).toBeTruthy();
    expect(screen.getByText('editorial@pegatto.com')).toBeTruthy();
    expect(screen.getByText('vikram@campus.org')).toBeTruthy();
    expect(screen.getByText('Author')).toBeTruthy();

    // Reply as Author inline to Vikram's comment (id 503)
    const replyButtons = screen.getAllByRole('button', { name: /^reply$/i });
    fireEvent.click(replyButtons[replyButtons.length - 1]);

    const replyBox = screen.getByLabelText(/reply to vikram patel/i);
    fireEvent.change(replyBox, { target: { value: 'Thanks Vikram, happy to help!' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send reply as author/i }));
    });

    expect(replyCommentMock).toHaveBeenCalledWith({
      post_id: 101,
      parent_id: 503,
      content: 'Thanks Vikram, happy to help!',
    });
    expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/revalidated/i));

    // Change status of Aisha's published comment (id 501) -> Spam
    const spamButtons = screen.getAllByRole('button', { name: /^spam$/i });
    await act(async () => {
      fireEvent.click(spamButtons[0]);
    });

    expect(updateCommentStatusMock).toHaveBeenCalledWith({
      id: 501,
      status: 'spam',
    });
    expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/revalidated/i));

    // Cascade delete confirmation
    const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);

    expect(
      await screen.findByText(/permanently remove it and all nested replies/i),
    ).toBeTruthy();

    const confirmDialog = screen.getByRole('alertdialog');
    const confirmDeleteBtn = within(confirmDialog).getByRole('button', {
      name: /^delete$/i,
    });
    await act(async () => {
      fireEvent.click(confirmDeleteBtn);
    });

    expect(deleteCommentMock).toHaveBeenCalledWith(501);
  });

  it('NewsletterTab filters subscribers, maps 400 errors in Add Subscriber dialog, toggles status, and deletes with confirmation', async () => {
    createSubscriberMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: { email: ['A newsletter subscriber with this email already exists.'] },
        }),
    });
    updateSubscriberMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_SUBSCRIBERS[0],
          status: 'unsubscribed',
        }),
    });
    deleteSubscriberMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<NewsletterTab />);

    expect(screen.getByText('ops@northstar.edu')).toBeTruthy();
    expect(screen.getByText('buyer@retailcorp.io')).toBeTruthy();

    // Filter status pill & search
    fireEvent.click(screen.getByRole('button', { name: 'Active' }));
    fireEvent.change(screen.getByLabelText(/search subscribers/i), {
      target: { value: 'northstar' },
    });

    expect(useGetPegattoNewsletterSubscribersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 20,
        status: 'active',
        search: 'northstar',
      }),
    );

    // Add Subscriber dialog -> 400 inline email error
    fireEvent.click(screen.getByRole('button', { name: /add subscriber/i }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^email/i), {
      target: { value: 'ops@northstar.edu' },
    });
    fireEvent.change(within(dialog).getByLabelText(/^name/i), {
      target: { value: 'Neha Rao' },
    });

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /save subscriber/i }));
    });

    expect(createSubscriberMock).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'ops@northstar.edu',
        name: 'Neha Rao',
        status: 'active',
      }),
    );
    expect(
      await within(dialog).findByText(
        'A newsletter subscriber with this email already exists.',
      ),
    ).toBeTruthy();

    // Close dialog via Cancel
    fireEvent.click(within(dialog).getByRole('button', { name: /cancel/i }));

    // Toggle active -> unsubscribed
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^unsubscribe$/i }));
    });

    expect(updateSubscriberMock).toHaveBeenCalledWith({
      id: 1,
      body: { status: 'unsubscribed' },
    });

    // Delete with confirmation
    const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);
    const alertDialog = await screen.findByRole('alertdialog');
    await act(async () => {
      fireEvent.click(within(alertDialog).getByRole('button', { name: /^delete$/i }));
    });

    expect(deleteSubscriberMock).toHaveBeenCalledWith(1);
  });

  it('NewsletterTab steps back to page 1 after deleting the sole subscriber on page 2', async () => {
    vi.mocked(useGetPegattoNewsletterSubscribersQuery).mockImplementation((params) => {
      const currentPage = params && typeof params === 'object' ? params.page ?? 1 : 1;
      return {
        data: {
          count: 21,
          next: currentPage === 1 ? '?page=2' : null,
          previous: currentPage === 2 ? '?page=1' : null,
          results:
            currentPage === 2 ? [SAMPLE_SUBSCRIBERS[1]] : [SAMPLE_SUBSCRIBERS[0]],
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useGetPegattoNewsletterSubscribersQuery>;
    });
    deleteSubscriberMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<NewsletterTab />);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(useGetPegattoNewsletterSubscribersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );

    const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);
    const alertDialog = await screen.findByRole('alertdialog');
    await act(async () => {
      fireEvent.click(within(alertDialog).getByRole('button', { name: /^delete$/i }));
    });

    expect(useGetPegattoNewsletterSubscribersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it('AssessmentsTab renders submissions with dynamic score & detail Sheet, and preserves existing question IDs while generating new IDs in Templates editor', async () => {
    updateTemplateMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_TEMPLATES[0],
          revalidation: { triggered: true, tags: ['assessment'], error: null },
        }),
    });

    render(<AssessmentsTab />);

    // Submissions view assertions
    expect(screen.getByText('Riya Sharma')).toBeTruthy();
    expect(screen.getByText('Greenfield Academy')).toBeTruthy();
    expect(screen.getByText('9 / 12')).toBeTruthy();
    expect(screen.getByText('PARTLY CONNECTED')).toBeTruthy();
    expect(screen.getByText(/LEAD-4092/)).toBeTruthy();

    // Open Submission Detail Sheet
    fireEvent.click(screen.getByRole('button', { name: /view details/i }));
    const detailSheet = await screen.findByRole('dialog');
    expect(within(detailSheet).getByText(/riya@greenfield\.edu/i)).toBeTruthy();
    expect(
      within(detailSheet).getByText('Shared spreadsheets with manual follow-ups'),
    ).toBeTruthy();
    expect(
      within(detailSheet).getByText(
        'Inquiry leakage occurs when counselors update sheets manually.',
      ),
    ).toBeTruthy();
    expect(
      within(detailSheet).getByText('Fee reminders are still sent manually each term.'),
    ).toBeTruthy();
    expect(
      within(detailSheet).getByText(
        'Digital roll call already standardized across classrooms.',
      ),
    ).toBeTruthy();

    // Close Sheet and switch to Templates view
    fireEvent.click(within(detailSheet).getByRole('button', { name: /^close$/i }));
    fireEvent.click(screen.getByRole('tab', { name: /templates/i }));

    expect(
      (screen.getByLabelText(/intro heading/i) as HTMLInputElement).value,
    ).toBe('Education Readiness Check');

    // Add a new question while keeping existing question ID 'education-q1' untouched
    fireEvent.click(screen.getByRole('button', { name: /add question/i }));

    const questionInputs = screen.getAllByLabelText(/^question text/i);
    expect(questionInputs).toHaveLength(2);
    fireEvent.change(questionInputs[1], {
      target: { value: 'How are parent fee receipts generated?' },
    });

    const gapInputs = screen.getAllByLabelText(/^gap diagnosis/i);
    fireEvent.change(gapInputs[1], {
      target: { value: 'Manual receipts create reconciliation bottlenecks.' },
    });

    const optionTextInputs = screen.getAllByLabelText(/^option text/i);
    // Question 1 had 3 options, Question 2 starts with 2 options (indices 3 and 4)
    fireEvent.change(optionTextInputs[3], { target: { value: 'Handwritten slips' } });
    fireEvent.change(optionTextInputs[4], { target: { value: 'Automated PDF receipts' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save template/i }));
    });

    expect(updateTemplateMock).toHaveBeenCalledTimes(1);
    const callArg = updateTemplateMock.mock.calls[0][0] as {
      id: number;
      body: {
        product: string;
        intro_heading: string;
        intro_lead: string;
        questions: Array<{ id?: string; question: string; gap: string }>;
      };
    };
    expect(callArg.id).toBe(11);
    expect(callArg.body.product).toBe('education');
    expect(callArg.body.questions).toHaveLength(2);
    expect(callArg.body.questions[0].id).toBe('education-q1');
    expect(callArg.body.questions[1].id).toMatch(/^education-q\d+$/);
    expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/revalidated/i));
  });

  it('AssessmentsTab creates new product template when missing and guards inline field errors to status === 400', async () => {
    createTemplateMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 500,
            data: {
              detail: 'Unexpected server error',
              intro_heading: ['Should not render as field error on 500'],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            id: 22,
            product: 'it',
            intro_heading: 'IT Ops Readiness',
            intro_lead: 'Assess ITSM automation across teams.',
            questions: [
              {
                id: 'it-q1',
                question: 'How are incidents triaged?',
                gap: 'Manual triage delays SLA resolution.',
                options: [
                  { text: 'Email inbox', score: 0 },
                  { text: 'Automated routing', score: 2 },
                ],
              },
            ],
            legacy_payload_id: null,
            created_by: 1,
            updated_by: 1,
            created_at: '2026-12-09T12:00:00Z',
            updated_at: '2026-12-09T12:00:00Z',
          }),
      });

    render(<AssessmentsTab />);
    fireEvent.click(screen.getByRole('tab', { name: /templates/i }));
    fireEvent.click(screen.getByRole('button', { name: /it/i }));

    fireEvent.change(screen.getByLabelText(/intro heading/i), {
      target: { value: 'IT Ops Readiness' },
    });
    fireEvent.change(screen.getByLabelText(/intro lead/i), {
      target: { value: 'Assess ITSM automation across teams.' },
    });
    fireEvent.change(screen.getByLabelText(/^question text/i), {
      target: { value: 'How are incidents triaged?' },
    });
    fireEvent.change(screen.getByLabelText(/^gap diagnosis/i), {
      target: { value: 'Manual triage delays SLA resolution.' },
    });
    const optInputs = screen.getAllByLabelText(/^option text/i);
    fireEvent.change(optInputs[0], { target: { value: 'Email inbox' } });
    fireEvent.change(optInputs[1], { target: { value: 'Automated routing' } });

    // First save returns 500: must NOT map data.intro_heading into inline field alert
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save template/i }));
    });
    expect(screen.queryByText('Should not render as field error on 500')).toBeNull();
    expect(toast.error).toHaveBeenCalled();

    // Second save succeeds via createTemplate
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save template/i }));
    });
    expect(createTemplateMock).toHaveBeenCalledTimes(2);
    expect(createTemplateMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        product: 'it',
        intro_heading: 'IT Ops Readiness',
        intro_lead: 'Assess ITSM automation across teams.',
      }),
    );
  });

  it('AssessmentsTab safely renders submission detail sheet when answers, gap_findings, or strengths are null/undefined', async () => {
    vi.mocked(useGetPegattoAssessmentSubmissionsQuery).mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            ...SAMPLE_SUBMISSIONS[0],
            answers: undefined as never,
            gap_findings: null as never,
            strengths: undefined as never,
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoAssessmentSubmissionsQuery>);

    render(<AssessmentsTab />);

    fireEvent.click(screen.getByRole('button', { name: /view details/i }));
    const detailSheet = await screen.findByRole('dialog');
    expect(within(detailSheet).getByText('Answers (0)')).toBeTruthy();
    expect(within(detailSheet).getByText('Gap Findings (0)')).toBeTruthy();
    expect(within(detailSheet).getByText('Strengths (0)')).toBeTruthy();
  });
});
