'use client';

import { Menu, Bell, ClipboardCheck, RefreshCw, Sun, Moon, Monitor, Sparkles, LayoutGrid, HelpCircle, Mail, Table, FileText, Check, Search, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { logoutSuperAdminApi } from '@/service/apiClient';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useRouter, usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Navigation } from './Navigation';
import MailConfigurationModal from './MailConfigurationModal';
import {
  formatNotificationTime,
  getNotificationTargetUrl,
  useGetApprovalInboxQuery,
  useGetNotificationFeedQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type NotificationItem,
} from '@/service/api/notificationsApi';

export function Header() {
  const {
    isSidebarOpen,
    toggleSidebar,
    primaryColor,
    mode,
    setMode,
    setPrimaryColor,
    user,
  } = useStore();

  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname() || '';
  const [fromOverview, setFromOverview] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isMailConfigOpen, setIsMailConfigOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setFromOverview(new URLSearchParams(window.location.search).get('from') === 'overview');
    }
  }, [pathname]);

  const {
    data: notificationFeed,
    isLoading: isLoadingNotifications,
    isFetching: isFetchingNotifications,
    isError: isNotificationsError,
    refetch: refetchNotifications,
  } = useGetNotificationFeedQuery(undefined, {
    pollingInterval: 60000,
    refetchOnFocus: true,
  });
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const [markAllNotificationsRead, { isLoading: isMarkingAllRead }] =
    useMarkAllNotificationsReadMutation();

  const { data: pendingApprovals = [] } = useGetApprovalInboxQuery(
    { status: 'PENDING', scope: 'all' },
    {
      pollingInterval: 60000,
      refetchOnFocus: true,
    }
  );

  const notifications = notificationFeed?.items ?? [];
  const unreadNotifications = notificationFeed?.unreadCount ?? 0;
  const pendingApprovalCount = pendingApprovals.length;

  const currentTheme = mode === 'system'
    ? (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode;

  const toggleThemeMode = () => {
    setMode(currentTheme === 'dark' ? 'light' : 'dark');
  };

  const handleNotificationClick = async (notification: NotificationItem) => {
    if (!notification.is_read) {
      try {
        await markNotificationRead(notification.id).unwrap();
      } catch {
        toast.error('Failed to mark notification as read');
      }
    }
    const targetUrl = getNotificationTargetUrl(notification);
    if (targetUrl) {
      router.push(targetUrl);
    }
  };

  const handleClearNotifications = async () => {
    try {
      await markAllNotificationsRead().unwrap();
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark notifications as read');
    }
  };

  const getBreadcrumbs = (): string[] | null => {
    const withOverview = (trail: string[]) =>
      fromOverview ? ['Platform Configuration', 'Platform Overview', ...trail] : trail;

    if (pathname === '/platform-configuration') {
      return ['Platform Configuration', 'Platform Overview'];
    }
    if (pathname === '/general-settings') {
      return withOverview(fromOverview ? ['General Settings'] : ['Platform Configuration', 'General Settings']);
    }
    if (pathname === '/settings-master/organization-settings') {
      return withOverview(fromOverview ? ['Organization Settings'] : ['Platform Configuration', 'Organization Settings']);
    }
    if (pathname.startsWith('/tenant-management')) {
      const slug = pathname.split('/')[2] || 'all';
      const labels: Record<string, string> = {
        registration: 'Tenant Application',
        onboarding: 'Tenant Onboarding',
        all: 'All Tenants',
        usage: 'Tenant Health & Usage',
        'export-deletion': 'Tenant Data Export & Deletion',
        create: 'Add Tenant',
        edit: 'Edit Tenant',
      };
      const sub = labels[slug] || 'All Tenants';
      return withOverview(fromOverview ? ['Tenant Settings', sub] : ['Platform Configuration', 'Tenant Settings', sub]);
    }
    if (pathname.startsWith('/user-access-setup')) {
      const slug = pathname.split('/')[2] || 'users';
      const labels: Record<string, string> = {
        users: 'Users',
        'roles-access': 'Roles & Access',
        'access-profiles': 'Access Profiles',
        'user-setup': 'User Setup',
      };
      const sub = labels[slug] || 'Users';
      return withOverview(fromOverview ? ['User Access & Setup', sub] : ['Platform Configuration', 'User Access & Setup', sub]);
    }
    if (pathname.startsWith('/branding-ui')) {
      return withOverview(fromOverview ? ['Branding & UI'] : ['Platform Configuration', 'Branding & UI']);
    }
    if (pathname.startsWith('/notification-setting')) {
      return withOverview(fromOverview ? ['Notification Setting'] : ['Platform Configuration', 'Notification Setting']);
    }
    if (pathname.startsWith('/integrations')) {
      return withOverview(fromOverview ? ['Integration Management'] : ['Platform Configuration', 'Integration Management']);
    }
    if (pathname.startsWith('/data-retention-policy')) {
      return withOverview(fromOverview ? ['Data & Retention'] : ['Platform Configuration', 'Data & Retention']);
    }
    if (['/general-security', '/authentication', '/access-control', '/session-access'].includes(pathname)) {
      const label = pathname.replace('/', '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      return withOverview(fromOverview ? ['Security & Compliance', label] : ['Platform Configuration', 'Security & Compliance', label]);
    }
    if (pathname === '/system-parameters') {
      return withOverview(fromOverview ? ['System Parameters'] : ['Platform Configuration', 'System Parameters']);
    }
    if (['/scheduler-jobs', '/background-workers', '/job-queues', '/job-history', '/failed-jobs', '/job-alerts'].includes(pathname)) {
      return withOverview(fromOverview ? ['Scheduler & Jobs'] : ['Platform Configuration', 'Scheduler & Jobs']);
    }
    if (pathname === '/products/modules') {
      return withOverview(['Product Management', 'Module Master']);
    }
    if (pathname === '/products/features') {
      return withOverview(['Product Management', 'Feature Master']);
    }
    if (pathname === '/products/plans-pricing') {
      return withOverview(['Product Management', 'Plans & Pricing']);
    }
    if (pathname === '/subscriptions/plans') {
      return withOverview(['Subscriptions', 'Subscription Plans']);
    }

    if (pathname === '/approvals') {
      return ['Administration', 'Document Approvals'];
    }
    if (pathname.startsWith('/approvals/')) {
      return ['Document Approvals', `#${pathname.split('/')[2] || 'Detail'}`];
    }
    if (pathname === '/notifications') {
      return ['Administration', 'Notifications'];
    }
    if (pathname.includes('/addon-marketplace')) {
      let pageTitle = 'Add-on Master';
      if (pathname.includes('/categories')) pageTitle = 'Add-on Categories';
      else if (pathname.includes('/pricing')) pageTitle = 'Add-on Pricing';
      else if (pathname.includes('/price-templates')) pageTitle = 'Price Templates';
      else if (pathname.includes('/tiered-pricing')) pageTitle = 'Tiered Pricing';
      else if (pathname.includes('/discounts-coupons')) pageTitle = 'Discounts & Coupons';
      else if (pathname.includes('/price-history')) pageTitle = 'Price History';
      else if (pathname.includes('/compatibility')) pageTitle = 'Product Compatibility';
      return ['Add-on Marketplace', pageTitle];
    }
    if (pathname.includes('/extension-marketplace')) {
      let pageTitle = 'Extension Master';
      if (pathname.includes('/pricing')) pageTitle = 'Extension Pricing';
      else if (pathname.includes('/purchases')) pageTitle = 'Extension Purchases';
      return ['Extension Marketplace', pageTitle];
    }
    if (pathname.startsWith('/growth/')) {
      const slug = pathname.split('/')[2] || '';
      const titles: Record<string, string> = {
        'lead-enquiry-management': 'Lead & Enquiry Management',
        'demo-requests': 'Demo Requests',
        'campaign-management': 'Campaign Management',
        'partner-recruitment': 'Partner Recruitment',
        'referral-tracking': 'Referral Tracking',
        'sales-pipeline': 'Sales Pipeline',
        'conversion-analytics': 'Conversion Analytics',
      };
      return [
        'Sales & Marketing',
        titles[slug] || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      ];
    }
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return [
        parts[0].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      ];
    }
    return null;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header
      className={cn(
        "fixed top-0 right-0 z-30 h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur transition-all duration-300 w-full",
        isSidebarOpen ? "md:left-[260px] md:w-[calc(100%-260px)]" : "md:left-[80px] md:w-[calc(100%-80px)]"
      )}
    >
      <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-4 md:px-6">
        {/* Left side: Hamburger button (mobile) / Breadcrumb */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden h-9 w-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                />
              }
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[260px] p-0 bg-[#060b1b] border-r border-[#12192d] text-white">
              <SheetHeader className="p-4 border-b border-[#12192d]">
                <SheetTitle className="flex items-center gap-2.5 cursor-pointer" onClick={() => { router.push('/dashboard'); setIsSheetOpen(false); }}>
                  <img
                    src="/pegatto_logo.png"
                    alt="Pegatto"
                    className="h-8 w-auto object-contain shrink-0"
                  />
                  <div className="flex flex-col text-left">
                    <span className="text-white font-bold text-[15px] tracking-tight leading-tight">Pegatto</span>
                    <span className="text-[11px] text-slate-400 font-medium tracking-normal">Super Admin</span>
                  </div>
                </SheetTitle>
              </SheetHeader>
              <div className="h-[calc(100vh-70px)] p-3 overflow-y-auto overflow-x-hidden sidebar-scroll">
                <Navigation onNavigate={() => setIsSheetOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          {/* Desktop Mini Sidebar Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={isSidebarOpen ? "Collapse sidebar to mini mode" : "Expand sidebar"}
            title={isSidebarOpen ? "Collapse Sidebar (Mini Mode)" : "Expand Sidebar"}
            className="hidden md:inline-flex h-9 w-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {isSidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </Button>

          {/* Desktop Breadcrumbs */}
          {breadcrumbs && breadcrumbs.length > 0 ? (
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2 text-xs">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb}-${idx}`}>
                    {idx > 0 && (
                      <span className="hidden sm:inline text-slate-300 dark:text-slate-600 font-semibold">&gt;</span>
                    )}
                    <span
                      className={
                        isLast
                          ? 'truncate font-semibold text-slate-900 dark:text-slate-100'
                          : 'hidden sm:inline truncate font-medium text-slate-500 dark:text-slate-400'
                      }
                    >
                      {crumb}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200 capitalize">
                {pathname.split('/')[1] || 'Dashboard'}
              </span>
            </div>
          )}
        </div>

        {/* Right side: Search, Notifications, Help, Theme, & User profile */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          {/* Search Button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Search"
          >
            <Search className="h-4 w-4" />
          </Button>

          {/* Document Approvals Button (next to Bell) */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/approvals')}
            className={cn(
              'relative h-9 w-9 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer',
              pathname.startsWith('/approvals') && 'bg-[#f3e8ff] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300'
            )}
            title="Document Approvals"
          >
            <ClipboardCheck className="h-4 w-4" />
            {pendingApprovalCount > 0 && (
              <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-amber-500 text-[10px] font-bold text-white flex items-center justify-center">
                {pendingApprovalCount > 99 ? '99+' : pendingApprovalCount}
              </span>
            )}
          </Button>

          {/* Notifications Dropdown */}
          <DropdownMenu
            onOpenChange={(open) => {
              if (open) refetchNotifications();
            }}
          >
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-9 w-9 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                  )}
                </Button>
              }
            />
            <DropdownMenuContent className="w-[360px] sm:w-[390px] p-0 overflow-hidden rounded-xl shadow-lg" align="end">
              <DropdownMenuGroup>
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#6222cc]" />
                    <DropdownMenuLabel className="p-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                      Notifications
                    </DropdownMenuLabel>
                    {unreadNotifications > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#f3e8ff] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300 text-[10px] font-bold">
                        {unreadNotifications}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadNotifications > 0 && (
                      <button
                        type="button"
                        disabled={isMarkingAllRead}
                        onClick={handleClearNotifications}
                        className="text-[11px] text-[#6222cc] hover:underline font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        {isMarkingAllRead ? 'Marking...' : 'Mark all as read'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => refetchNotifications()}
                      disabled={isFetchingNotifications}
                      title="Refresh notifications"
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RefreshCw className={cn('h-3.5 w-3.5', isFetchingNotifications && 'animate-spin')} />
                    </button>
                  </div>
                </div>

                {/* Scrollable Body */}
                <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {isLoadingNotifications ? (
                    <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                      Loading notifications...
                    </div>
                  ) : isNotificationsError && notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Unable to load notifications.
                      </p>
                      <button
                        type="button"
                        onClick={() => refetchNotifications()}
                        className="text-xs text-[#6222cc] hover:underline font-semibold cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center space-y-1">
                      <Bell className="h-6 w-6 text-slate-300 dark:text-slate-600 mx-auto" />
                      <p className="text-xs text-muted-foreground">
                        No notifications
                      </p>
                    </div>
                  ) : (
                    notifications.map((n) => {
                      const timestamp = formatNotificationTime(n.created_at, n.time_ago);
                      const targetUrl = getNotificationTargetUrl(n);
                      return (
                        <DropdownMenuItem
                          key={n.id}
                          closeOnClick={Boolean(targetUrl)}
                          onClick={() => handleNotificationClick(n)}
                          className={cn(
                            'cursor-pointer gap-1.5 flex flex-col items-start px-4 py-3 rounded-none focus:bg-slate-50 dark:focus:bg-slate-800/60',
                            !n.is_read && 'bg-[#f3e8ff]/40 dark:bg-purple-950/20'
                          )}
                        >
                          <div className="flex w-full items-start justify-between gap-2.5">
                            <p
                              className={cn(
                                'text-[13px] leading-snug',
                                n.is_read
                                  ? 'font-medium text-slate-600 dark:text-slate-400'
                                  : 'font-bold text-slate-900 dark:text-slate-100'
                              )}
                            >
                              {n.title}
                            </p>
                            {!n.is_read && (
                              <span className="mt-1.5 h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                            )}
                          </div>
                          {n.message && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {n.message}
                            </p>
                          )}
                          <div className="flex w-full items-center justify-between pt-0.5 text-[11px] text-slate-400">
                            <span>{timestamp}</span>
                            {targetUrl && (
                              <span className="font-semibold text-[#6222cc] dark:text-purple-300">
                                View &rarr;
                              </span>
                            )}
                          </div>
                        </DropdownMenuItem>
                      );
                    })
                  )}
                </div>

                {/* Sticky Footer */}
                <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                  <DropdownMenuItem
                    onClick={() => router.push('/notifications')}
                    className="justify-center text-xs font-semibold text-[#6222cc] hover:text-[#5219b0] hover:bg-purple-50/70 dark:hover:bg-purple-950/30 cursor-pointer py-2.5 rounded-none"
                  >
                    View all notifications
                  </DropdownMenuItem>
                </div>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Help & Support Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => toast.info('Help system loaded. Screen analysis & scanner ready.')}
            className="h-9 w-9 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            title="Help & Support"
          >
            <HelpCircle className="h-4 w-4" />
          </Button>

          {/* User Profile Avatar SA */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="h-8 w-8 rounded-full bg-[#6222cc] text-white font-bold text-xs flex items-center justify-center shadow-xs cursor-pointer hover:bg-[#521cb0] transition-colors shrink-0 ml-1"
                  title={user.name || 'Super Admin'}
                >
                  SA
                </button>
              }
            />
            <DropdownMenuContent className="w-56" align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => router.push('/profile')}
                  className="cursor-pointer"
                >
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsMailConfigOpen(true)} className="gap-2 cursor-pointer">
                  <Mail className="h-4 w-4 text-slate-500" />
                  <span>Mail Configuration</span>
                </DropdownMenuItem>

                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2 cursor-pointer flex items-center">
                    <Sparkles className="h-4 w-4 text-slate-500" />
                    <span>Theme Options</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-56 p-2 space-y-3 dark:bg-slate-900 border dark:border-slate-800 shadow-md">
                    {/* Mode Selector */}
                    <div className="space-y-1.5 px-2">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Color Mode</span>
                      <div className="grid grid-cols-3 gap-1 pt-1">
                        {[
                          { id: 'light', icon: Sun, label: 'Light' },
                          { id: 'dark', icon: Moon, label: 'Dark' },
                          { id: 'system', icon: Monitor, label: 'Sys' }
                        ].map((m) => {
                          const IconComp = m.icon;
                          const isSel = mode === m.id;
                          return (
                            <button
                              type="button"
                              key={m.id}
                              onClick={() => setMode(m.id as any)}
                              className={`py-1.5 flex flex-col items-center justify-center rounded-lg border text-[10px] font-semibold gap-1 transition-all ${isSel
                                ? 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/20'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500'
                                }`}
                            >
                              <IconComp className="h-3.5 w-3.5" />
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <DropdownMenuSeparator />

                    {/* Primary Color Selector */}
                    <div className="space-y-1.5 px-2 pb-1">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Primary Color</span>
                      <div className="grid grid-cols-4 gap-2 pt-1.5">
                        {[
                          { name: 'Pegatto Purple', value: '#6222cc' },
                          { name: 'Indigo', value: '#6366f1' },
                          { name: 'Violet', value: '#8b5cf6' },
                          { name: 'Blue', value: '#0565FD' },
                          { name: 'Emerald', value: '#10b981' },
                          { name: 'Orange', value: '#f97316' },
                          { name: 'Rose', value: '#f43f5e' },
                          { name: 'Zinc', value: '#71717a' },
                        ].map((color) => (
                          <button
                            type="button"
                            key={color.value}
                            onClick={() => setPrimaryColor(color.value)}
                            className={`h-6 w-6 rounded-full border transition-all hover:scale-110 flex items-center justify-center shrink-0 ${primaryColor === color.value
                              ? 'border-slate-800 dark:border-white ring-1 ring-slate-800 dark:ring-white'
                              : 'border-transparent'
                              }`}
                            style={{ backgroundColor: color.value }}
                            title={color.name}
                          >
                            {primaryColor === color.value && (
                              <Check className="h-3 w-3 text-white" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>

                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    void logoutSuperAdminApi();
                    logout();
                    toast.info('Logged out');
                    router.push('/login');
                  }}
                  className="text-red-600 cursor-pointer"
                >
                  Log out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <MailConfigurationModal isOpen={isMailConfigOpen} onClose={() => setIsMailConfigOpen(false)} />
    </header>
  );
}
