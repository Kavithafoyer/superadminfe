'use client';

import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  MessageSquarePlus,
  RefreshCw,
  Reply,
  Search,
  ShieldCheck,
  ThumbsUp,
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
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  type PegattoAdminComment,
  type PegattoCommentStatus,
  useDeletePegattoCommentMutation,
  useGetPegattoCommentsOverviewQuery,
  useGetPegattoPostCommentsThreadQuery,
  useReplyPegattoCommentMutation,
  useUpdatePegattoCommentStatusMutation,
} from '@/service/api/pegattoCmsApi';
import {
  extractPegattoFieldErrors,
  formatPegattoDateTime,
  showPegattoRevalidationToast,
} from '../blog/blogHelpers';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

function extract400FieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  if ((error as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(error);
}

const STATUS_BADGE_MAP: Record<
  PegattoCommentStatus,
  { label: string; className: string }
> = {
  published: {
    label: 'Published',
    className:
      'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  pending: {
    label: 'Pending',
    className:
      'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  spam: {
    label: 'Spam',
    className:
      'border-destructive/30 bg-destructive/15 text-destructive',
  },
};

const MODERATION_ACTIONS: ReadonlyArray<{
  status: PegattoCommentStatus;
  label: string;
}> = [
  { status: 'published', label: 'Publish' },
  { status: 'pending', label: 'Pending' },
  { status: 'spam', label: 'Spam' },
];

interface CommentNodeProps {
  comment: PegattoAdminComment;
  depth: number;
  replyingToId: number | null;
  replyText: string;
  replyError: string | null;
  isReplying: boolean;
  updatingCommentId: number | null;
  onStartReply: (comment: PegattoAdminComment) => void;
  onCancelReply: () => void;
  onReplyTextChange: (value: string) => void;
  onSubmitReply: (parentId: number) => void;
  onChangeStatus: (commentId: number, status: PegattoCommentStatus) => void;
  onRequestDelete: (comment: PegattoAdminComment) => void;
}

function CommentThreadNode({
  comment,
  depth,
  replyingToId,
  replyText,
  replyError,
  isReplying,
  updatingCommentId,
  onStartReply,
  onCancelReply,
  onReplyTextChange,
  onSubmitReply,
  onChangeStatus,
  onRequestDelete,
}: CommentNodeProps) {
  const statusMeta = STATUS_BADGE_MAP[comment.status] ?? STATUS_BADGE_MAP.pending;
  const isReplyingHere = replyingToId === comment.id;
  const isUpdatingThis = updatingCommentId === comment.id;

  return (
    <div
      className={cn(
        'space-y-3',
        depth > 0 && 'ml-4 border-l-2 border-border pl-4 sm:ml-6',
      )}
    >
      <div className="rounded-xl border border-border bg-background p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground">
                {comment.commenter_name || 'Anonymous'}
              </span>
              {comment.is_author ? (
                <Badge
                  variant="secondary"
                  className="gap-1 border-primary/30 bg-primary/10 text-primary"
                >
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Author
                </Badge>
              ) : null}
              <Badge variant="outline" className={statusMeta.className}>
                {statusMeta.label}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-mono">
                <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                {comment.commenter_email || 'No email'}
              </span>
              <span>{formatPegattoDateTime(comment.created_at)}</span>
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                {comment.likes_count}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MODERATION_ACTIONS.map((action) => {
              const isCurrent = comment.status === action.status;
              return (
                <Button
                  key={action.status}
                  type="button"
                  size="xs"
                  variant={isCurrent ? 'secondary' : 'outline'}
                  disabled={isCurrent || isUpdatingThis}
                  onClick={() => onChangeStatus(comment.id, action.status)}
                  className="border-border"
                >
                  {action.label}
                </Button>
              );
            })}

            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() =>
                isReplyingHere ? onCancelReply() : onStartReply(comment)
              }
              className="border-border text-foreground"
            >
              <Reply className="h-3 w-3" aria-hidden="true" />
              Reply
            </Button>

            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => onRequestDelete(comment)}
              className="border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>

        <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">
          {comment.content}
        </p>

        {isReplyingHere ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmitReply(comment.id);
            }}
            className="mt-4 space-y-2 rounded-lg border border-border bg-card p-3"
          >
            <Textarea
              aria-label={`Reply to ${comment.commenter_name || 'commenter'}`}
              value={replyText}
              onChange={(event) => onReplyTextChange(event.target.value)}
              placeholder={`Write an author reply to ${comment.commenter_name || 'this comment'}...`}
              rows={3}
              className="border-border bg-background text-foreground"
            />
            {replyError ? (
              <p role="alert" className="text-xs text-destructive">
                {replyError}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={onCancelReply}
                disabled={isReplying}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="xs"
                disabled={isReplying}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isReplying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Send Reply as Author
              </Button>
            </div>
          </form>
        ) : null}
      </div>

      {comment.replies && comment.replies.length > 0 ? (
        <div className="space-y-3">
          {comment.replies.map((child) => (
            <CommentThreadNode
              key={child.id}
              comment={child}
              depth={depth + 1}
              replyingToId={replyingToId}
              replyText={replyText}
              replyError={replyError}
              isReplying={isReplying}
              updatingCommentId={updatingCommentId}
              onStartReply={onStartReply}
              onCancelReply={onCancelReply}
              onReplyTextChange={onReplyTextChange}
              onSubmitReply={onSubmitReply}
              onChangeStatus={onChangeStatus}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Master-Detail blog comments moderation workspace with threaded replies and cascade deletion. */
export function CommentsModerationTab() {
  const searchInputId = useId();
  const [postSearch, setPostSearch] = useState('');
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);

  const [topLevelOpen, setTopLevelOpen] = useState(false);
  const [topLevelText, setTopLevelText] = useState('');
  const [topLevelError, setTopLevelError] = useState<string | null>(null);

  const [updatingCommentId, setUpdatingCommentId] = useState<number | null>(null);
  const [commentToDelete, setCommentToDelete] =
    useState<PegattoAdminComment | null>(null);

  const {
    data: overview = [],
    isLoading: isOverviewLoading,
    isError: isOverviewError,
    error: overviewError,
    refetch: refetchOverview,
  } = useGetPegattoCommentsOverviewQuery();

  const filteredPosts = useMemo(() => {
    const query = postSearch.trim().toLowerCase();
    if (!query) return overview;
    return overview.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.slug.toLowerCase().includes(query),
    );
  }, [overview, postSearch]);

  useEffect(() => {
    if (overview.length === 0) {
      setSelectedPostId(null);
      return;
    }
    if (
      selectedPostId === null ||
      !overview.some((item) => item.id === selectedPostId)
    ) {
      setSelectedPostId(overview[0].id);
    }
  }, [overview, selectedPostId]);

  const selectedPost = useMemo(
    () => overview.find((item) => item.id === selectedPostId) ?? null,
    [overview, selectedPostId],
  );

  const {
    data: thread = [],
    isLoading: isThreadLoading,
    isFetching: isThreadFetching,
    isError: isThreadError,
    error: threadError,
    refetch: refetchThread,
  } = useGetPegattoPostCommentsThreadQuery(selectedPostId ?? 0, {
    skip: selectedPostId === null,
  });

  const [replyComment, { isLoading: isReplying }] =
    useReplyPegattoCommentMutation();
  const [updateCommentStatus] = useUpdatePegattoCommentStatusMutation();
  const [deleteComment, { isLoading: isDeleting }] =
    useDeletePegattoCommentMutation();

  function handleSelectPost(postId: number) {
    setSelectedPostId(postId);
    setReplyingToId(null);
    setReplyText('');
    setReplyError(null);
    setTopLevelOpen(false);
    setTopLevelText('');
    setTopLevelError(null);
  }

  function handleStartReply(comment: PegattoAdminComment) {
    setReplyingToId(comment.id);
    setReplyText('');
    setReplyError(null);
  }

  function handleCancelReply() {
    setReplyingToId(null);
    setReplyText('');
    setReplyError(null);
  }

  async function handleSubmitReply(parentId: number | null) {
    if (selectedPostId === null) return;
    const isTopLevel = parentId === null;
    const content = (isTopLevel ? topLevelText : replyText).trim();
    if (!content) {
      const msg = 'Reply content cannot be empty.';
      if (isTopLevel) setTopLevelError(msg);
      else setReplyError(msg);
      return;
    }

    if (isTopLevel) setTopLevelError(null);
    else setReplyError(null);

    try {
      const res = await replyComment({
        post_id: selectedPostId,
        parent_id: parentId,
        content,
      }).unwrap();
      showPegattoRevalidationToast(res, 'Author reply posted.');
      if (isTopLevel) {
        setTopLevelOpen(false);
        setTopLevelText('');
      } else {
        handleCancelReply();
      }
    } catch (err) {
      const fieldErrors = extract400FieldErrors(err);
      const inlineMsg =
        fieldErrors.content ??
        fieldErrors.non_field_errors ??
        fieldErrors.detail ??
        null;
      if (inlineMsg) {
        if (isTopLevel) setTopLevelError(inlineMsg);
        else setReplyError(inlineMsg);
      } else {
        const message = getPegattoApiErrorMessage(err, 'Failed to post reply.');
        if (isTopLevel) setTopLevelError(message);
        else setReplyError(message);
        toast.error(message);
      }
    }
  }

  async function handleChangeStatus(
    commentId: number,
    status: PegattoCommentStatus,
  ) {
    setUpdatingCommentId(commentId);
    try {
      const res = await updateCommentStatus({ id: commentId, status }).unwrap();
      showPegattoRevalidationToast(res, `Comment marked as ${status}.`);
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to update comment status.'),
      );
    } finally {
      setUpdatingCommentId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!commentToDelete) return;
    const target = commentToDelete;
    try {
      await deleteComment(target.id).unwrap();
      showPegattoRevalidationToast(undefined, 'Comment deleted.');
      setCommentToDelete(null);
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete comment.'));
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Pane: Posts Overview */}
      <Card className="border-border bg-card lg:col-span-4">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base text-foreground">
                Posts with Comments
              </CardTitle>
              <CardDescription>
                Sorted by pending moderation queue
              </CardDescription>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Refresh comment overview"
              onClick={() => void refetchOverview()}
              className="border-border"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
          <div className="relative pt-2">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 pt-0.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id={searchInputId}
              value={postSearch}
              onChange={(event) => setPostSearch(event.target.value)}
              placeholder="Filter posts by title or slug..."
              aria-label="Filter posts by title or slug"
              className="mb-0 border-border bg-background pl-8 text-foreground"
            />
          </div>
        </CardHeader>

        <CardContent className="p-3">
          {isOverviewLoading ? (
            <div className="space-y-2.5" aria-busy="true">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-lg border border-border p-3"
                >
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : isOverviewError ? (
            <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
              <div className="flex items-start gap-2 text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {getPegattoApiErrorMessage(
                    overviewError,
                    'Failed to load comment overview.',
                  )}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void refetchOverview()}
              >
                Retry
              </Button>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              {overview.length === 0
                ? 'No blog comments have been submitted yet.'
                : 'No posts match your search.'}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredPosts.map((post) => {
                const isSelected = post.id === selectedPostId;
                return (
                  <button
                    key={post.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPost(post.id)}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition-colors',
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-background hover:bg-muted/50',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {post.title}
                        </p>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          /{post.slug}
                        </p>
                      </div>
                      {post.pending_comments > 0 ? (
                        <Badge
                          variant="outline"
                          className="shrink-0 border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        >
                          {post.pending_comments} Pending
                        </Badge>
                      ) : null}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <Badge variant="secondary" className="text-[11px]">
                        {post.published_comments} Published
                      </Badge>
                      <Badge variant="outline" className="border-border text-[11px]">
                        {post.spam_comments} Spam
                      </Badge>
                      <span className="ml-auto text-[11px] text-muted-foreground">
                        {post.total_comments} total
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Latest: {formatPegattoDateTime(post.latest_comment_at)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Right Pane: Threaded Moderation View */}
      <Card className="border-border bg-card lg:col-span-8">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="text-base text-foreground">
                {selectedPost ? selectedPost.title : 'Select a post to moderate'}
              </CardTitle>
              <CardDescription>
                {selectedPost
                  ? `/${selectedPost.slug} · Admin moderation view includes commenter emails`
                  : 'Choose an article from the left pane to inspect its comment thread.'}
              </CardDescription>
            </div>

            {selectedPost ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTopLevelOpen((prev) => !prev);
                    setTopLevelError(null);
                  }}
                  className="border-border text-foreground"
                >
                  <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  New Author Comment
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  aria-label="Refresh thread"
                  disabled={isThreadFetching}
                  onClick={() => void refetchThread()}
                  className="border-border"
                >
                  <RefreshCw
                    className={cn('h-3.5 w-3.5', isThreadFetching && 'animate-spin')}
                    aria-hidden="true"
                  />
                </Button>
              </div>
            ) : null}
          </div>

          {topLevelOpen && selectedPost ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleSubmitReply(null);
              }}
              className="mt-3 space-y-2 rounded-lg border border-border bg-background p-3"
            >
              <Textarea
                aria-label="New author comment"
                value={topLevelText}
                onChange={(event) => setTopLevelText(event.target.value)}
                placeholder="Write a top-level comment as the article author..."
                rows={3}
                className="border-border bg-card text-foreground"
              />
              {topLevelError ? (
                <p role="alert" className="text-xs text-destructive">
                  {topLevelError}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setTopLevelOpen(false);
                    setTopLevelText('');
                    setTopLevelError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="xs"
                  disabled={isReplying}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {isReplying ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  Post Author Comment
                </Button>
              </div>
            </form>
          ) : null}
        </CardHeader>

        <CardContent className="p-4">
          {selectedPost === null ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-center text-muted-foreground">
              <MessageSquare className="h-8 w-8 opacity-50" aria-hidden="true" />
              <p className="text-sm">Select a post on the left to review comments.</p>
            </div>
          ) : isThreadLoading ? (
            <div className="space-y-3" aria-busy="true">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-border p-4"
                >
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ))}
            </div>
          ) : isThreadError ? (
            <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
              <div className="flex items-start gap-2 text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {getPegattoApiErrorMessage(
                    threadError,
                    'Failed to load comment thread.',
                  )}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void refetchThread()}
              >
                Retry
              </Button>
            </div>
          ) : thread.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-center text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 opacity-50" aria-hidden="true" />
              <p className="text-sm">No comments found for this post yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {thread.map((comment) => (
                <CommentThreadNode
                  key={comment.id}
                  comment={comment}
                  depth={0}
                  replyingToId={replyingToId}
                  replyText={replyText}
                  replyError={replyError}
                  isReplying={isReplying}
                  updatingCommentId={updatingCommentId}
                  onStartReply={handleStartReply}
                  onCancelReply={handleCancelReply}
                  onReplyTextChange={setReplyText}
                  onSubmitReply={(parentId) => void handleSubmitReply(parentId)}
                  onChangeStatus={(id, status) => void handleChangeStatus(id, status)}
                  onRequestDelete={setCommentToDelete}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={commentToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setCommentToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Comment"
        description="Deleting this comment will permanently remove it and all nested replies."
        itemType="comment"
        isDeleting={isDeleting}
      />
    </div>
  );
}
