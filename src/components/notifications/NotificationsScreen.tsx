'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Search,
  RefreshCw,
  CheckCheck,
  Check,
  ExternalLink,
  Loader2,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  formatNotificationTime,
  getNotificationTargetUrl,
  useGetNotificationFeedQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type NotificationItem,
} from '@/service/api/notificationsApi';

type ReadFilterTab = 'ALL' | 'UNREAD' | 'READ';

function formatExactDateTime(raw?: string): string {
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationsScreen() {
  const router = useRouter();
  const [filterTab, setFilterTab] = useState<ReadFilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: feed,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetNotificationFeedQuery(undefined, {
    pollingInterval: 60000,
    refetchOnMountOrArgChange: true,
  });

  const [markRead, { isLoading: isMarkingOne }] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();

  const items = feed?.items ?? [];
  const unreadCount = feed?.unreadCount ?? 0;
  const readCount = Math.max(0, items.length - unreadCount);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterTab === 'UNREAD' && item.is_read) return false;
      if (filterTab === 'READ' && !item.is_read) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [items, filterTab, searchQuery]);

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.is_read) return;
    try {
      await markRead(item.id).unwrap();
      toast.success('Notification marked as read');
    } catch {
      toast.error('Failed to mark notification as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead().unwrap();
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all notifications as read');
    }
  };

  const handleOpenTarget = async (item: NotificationItem) => {
    if (!item.is_read) {
      try {
        await markRead(item.id).unwrap();
      } catch {
        // Proceed with navigation even if mark-read fails
      }
    }
    const targetUrl = getNotificationTargetUrl(item);
    if (targetUrl) {
      router.push(targetUrl);
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto w-full pb-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Administration</span>
        <span className="text-slate-400">&rsaquo;</span>
        <span className="text-slate-800 dark:text-slate-200 font-semibold">Notifications</span>
      </div>

      {/* Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 flex items-center justify-center text-[#6222cc] dark:text-purple-300 shrink-0">
            <Bell className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Notifications
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#f3e8ff] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800">
                Notification Center
              </span>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800">
                  {unreadCount} Unread
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time SuperAdmin alerts, workflow notifications, and approval updates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <Button
              type="button"
              disabled={isMarkingAll}
              onClick={handleMarkAllRead}
              className="h-9 px-3.5 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold gap-1.5 shadow-xs cursor-pointer"
            >
              {isMarkingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" />
              )}
              <span>Mark All as Read</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3.5 text-xs font-semibold border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl w-fit">
          {(
            [
              { key: 'ALL', label: `All (${items.length})` },
              { key: 'UNREAD', label: `Unread (${unreadCount})` },
              { key: 'READ', label: `Read (${readCount})` },
            ] as const
          ).map((tab) => {
            const isActive = filterTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterTab(tab.key)}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-[#6222cc] dark:text-purple-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notifications by title or message..."
            className="pl-9 h-9 text-xs bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 focus-visible:ring-[#6222cc]"
          />
        </div>
      </div>

      {/* Notifications List Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <div className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
              <span>Loading notifications...</span>
            </div>
          </div>
        ) : isError && items.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <p className="text-xs text-slate-500">Unable to load notifications.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="text-xs cursor-pointer"
            >
              Retry
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-16 text-center space-y-1.5">
            <Bell className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-xs font-medium text-slate-500">
              No notifications found.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredItems.map((item) => {
              const relTime = formatNotificationTime(item.created_at, item.time_ago);
              const fullTime = formatExactDateTime(item.created_at);
              const targetUrl = getNotificationTargetUrl(item);
              const hasTarget = Boolean(targetUrl);

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (hasTarget) handleOpenTarget(item);
                  }}
                  className={cn(
                    'p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors',
                    hasTarget && 'cursor-pointer',
                    !item.is_read
                      ? 'bg-[#f3e8ff]/35 dark:bg-purple-950/15 hover:bg-[#f3e8ff]/50'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30',
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-1.5 shrink-0">
                      <span
                        className={cn(
                          'block h-2.5 w-2.5 rounded-full',
                          item.is_read
                            ? 'bg-slate-300 dark:bg-slate-700'
                            : 'bg-rose-500 ring-4 ring-rose-500/15',
                        )}
                      />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={cn(
                            'text-sm leading-snug',
                            item.is_read
                              ? 'font-medium text-slate-700 dark:text-slate-300'
                              : 'font-bold text-slate-900 dark:text-slate-100',
                          )}
                        >
                          {item.title}
                        </h3>
                        {!item.is_read && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800">
                            New
                          </span>
                        )}
                      </div>
                      {item.message && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.message}
                        </p>
                      )}
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        <span>{relTime}</span>
                        {fullTime && fullTime !== relTime && (
                          <>
                            <span>&bull;</span>
                            <span>{fullTime}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0 pl-5 sm:pl-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!item.is_read && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isMarkingOne}
                        onClick={() => handleMarkRead(item)}
                        className="h-8 px-3 text-xs font-semibold border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5 text-[#6222cc]" />
                        <span>Mark Read</span>
                      </Button>
                    )}
                    {hasTarget && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenTarget(item)}
                        className="h-8 px-3 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                      >
                        <span>{item.approval_request ? 'Review Approval' : 'Open'}</span>
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default NotificationsScreen;
