'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { NavLink } from './NavLink';
import { USAGE_TABS } from '@/components/usage/usageNavigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  LayoutDashboard,
  Table,
  FileText,
  BookOpen,
  User,
  Settings,
  Shield,
  Layers,
  ChevronDown,
  BarChart3,
  CreditCard,
  Building2,
  Receipt,
  DollarSign,
  Server,
  Cpu,
  UserPlus,
  Package,
  PackagePlus,
  HardDrive,
  CalendarClock,
  UserMinus,
  Users,
  CheckSquare,
  Kanban,
  BarChart2,
  Calendar,
  Ticket,
  ClipboardList,
  Menu,
  UserCheck,
  Sliders,
  Activity,
  TrendingUp,
  Rocket,
  Trash2,
  ArrowRight,
  ShoppingCart,
  Bell,
  ShieldCheck,
  Lock,
  Monitor,
  Database,
  Palette,
  Settings2,
  Megaphone,
  Plug,
  Puzzle,
  Mail,
  MessageSquare,
  KeyRound,
  Headphones,
  Globe,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useGetUserEffectiveAccessQuery } from '@/service/api/productAdminAccessApi';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export interface MenuItem {
  icon?: React.ElementType;
  label: string;
  path: string;
  subItems?: MenuItem[];
}

export interface MenuSection {
  title?: string;
  items: MenuItem[];
}

export const getMenuGroups = (): MenuSection[] => [
  {
    title: 'Dashboard',
    items: [
      {
        icon: LayoutDashboard,
        label: 'Business Overview',
        path: '/dashboard',
      },
      {
        icon: BarChart2,
        label: 'Product-wise Performance',
        path: '/dashboard/product-wise-performance',
      },
      {
        icon: Users,
        label: 'Customer & Partner KPIs',
        path: '/dashboard/customer-partner-kpis',
      },
      {
        icon: Layers,
        label: 'Revenue & Subscription Analytics',
        path: '/dashboard/revenue-subscription-analytics',
      },
      {
        icon: Activity,
        label: 'System Health & Alerts',
        path: '/dashboard/system-health',
      },
      {
        icon: Server,
        label: 'Tenant & Fleet Telemetry',
        path: '/dashboard/tenant-fleet-telemetry',
      },
      {
        icon: TrendingUp,
        label: 'Financial & Operations Analytics',
        path: '/dashboard/financial-operations-analytics',
      },
      {
        icon: Headphones,
        label: 'Customer Support Dashboard',
        path: '/dashboard/customer-support',
      },
      {
        icon: Users,
        label: 'Partner Support Dashboard',
        path: '/dashboard/partner-support',
      },
      {
        icon: BarChart3,
        label: 'Revenue Reports',
        path: '/dashboard/revenue-reports',
      },
      {
        icon: Activity,
        label: 'Support Performance',
        path: '/dashboard/support-performance',
      },
    ],
  },
  {
    title: 'Product Management',
    items: [
      {
        icon: Package,
        label: 'Product Management',
        path: '/products/category',
        subItems: [
          {
            label: 'Product Category',
            path: '/products/category',
          },
          {
            label: 'Product Master',
            path: '/products/master',
          },
          {
            label: 'Product Editions',
            path: '/products/editions',
          },
          {
            label: 'Module Master',
            path: '/products/modules',
          },
          {
            label: 'Feature Master',
            path: '/products/features',
          },
          {
            label: 'Plans & Pricing',
            path: '/products/plans-pricing',
          },
          {
            label: 'Free Core Configuration',
            path: '/products/configuration',
          },
          {
            label: 'Trial Configuration',
            path: '/products/trial-configuration',
          },
          // {
          //   label: 'Product Releases',
          //   path: '/products/releases',
          // },
          // {
          //   label: 'Feature Mapping',
          //   path: '/products/feature-mapping',
          // },
          {
            label: 'Product Pricing',
            path: '/products/pricing',
          },
          {
            label: 'Free & Paid Plans',
            path: '/products/free-paid-plans',
          },
          {
            label: 'License & Entitlements',
            path: '/products/license-entitlements',
          },
        ],
      },
    ],
  },
  {
    title: 'Subscriptions',
    items: [
      {
        icon: Layers,
        label: 'Subscriptions',
        path: '/subscriptions/plans',
        subItems: [
          {
            label: 'Subscription Plans',
            path: '/subscriptions/plans',
          },
          {
            label: 'Subscription Lifecycle',
            path: '/subscriptions/lifecycle',
          },
          {
            label: 'Renewals & Expiry',
            path: '/subscriptions/renewals',
          },
          {
            label: 'Discounts & Coupons',
            path: '/subscriptions/discounts-coupons',
          },
          // Temporarily hidden from Subscriptions sidebar
          // {
          //   label: 'Tenant Trials',
          //   path: '/subscriptions/trials',
          // },
        ],
      },
    ],
  },
  {
    title: 'Customer Management',
    items: [
      {
        icon: Users,
        label: 'Customer Management',
        path: '/customer/master',
        subItems: [
          {
            label: 'Customer Master',
            path: '/customer/master',
          },
          {
            label: 'Customer Overview',
            path: '/customer/overview',
          },
          // {
          //   label: 'Subscription Management',
          //   path: '/customer/subscription-management',
          // },
          // {
          //   label: 'Customer Usage',
          //   path: '/customer/usage',
          // },
          // {
          //   label: 'Renewals & Expiry',
          //   path: '/customer/renewals-expiry',
          // },
        ],
      },
    ],
  },
  {
    title: 'Add-on Marketplace',
    items: [
      {
        icon: PackagePlus,
        label: 'Add-on Marketplace',
        path: '/addon-marketplace/categories',
        subItems: [
          {
            label: 'Add-on Categories',
            path: '/addon-marketplace/categories',
          },
          {
            label: 'Add-on Master',
            path: '/addon-marketplace/master',
          },
          {
            label: 'Product Compatibility',
            path: '/addon-marketplace/compatibility',
          },
          {
            label: 'Price Templates',
            path: '/addon-marketplace/price-templates',
          },
          {
            label: 'Add-on Pricing',
            path: '/addon-marketplace/pricing',
          },
          {
            label: 'Tiered Pricing',
            path: '/addon-marketplace/tiered-pricing',
          },
          {
            label: 'Discounts & Coupons',
            path: '/addon-marketplace/discounts-coupons',
          },
          {
            label: 'Price History',
            path: '/addon-marketplace/price-history',
          },
        ],
      },
      {
        icon: Puzzle,
        label: 'Extension Marketplace',
        path: '/extension-marketplace/master',
        subItems: [
          {
            label: 'Extension Master',
            path: '/extension-marketplace/master',
          },
          {
            label: 'Extension Pricing',
            path: '/extension-marketplace/pricing',
          },
          {
            label: 'Extension Purchases',
            path: '/extension-marketplace/purchases',
          },
        ],
      },
    ],
  },
  /* Tenant Management (moved under Platform Configuration -> Tenant Settings)
  {
    title: 'Tenant Management',
    items: [
      {
        icon: FileText,
        label: 'Tenant Application',
        path: '/tenant-management/registration',
      },
      {
        icon: Rocket,
        label: 'Tenant Onboarding',
        path: '/tenant-management/onboarding',
      },
      {
        icon: Building2,
        label: 'All Tenants',
        path: '/tenant-management/all',
      },
      {
        icon: Activity,
        label: 'Tenant Health & Usage',
        path: '/tenant-management/usage',
      },
      {
        icon: Trash2,
        label: 'Tenant Data Export & Deletion',
        path: '/tenant-management/export-deletion',
      },
    ],
  },
  */

  /* Moved under Platform Configuration -> Integration Management
  {
    title: 'Integration Management',
    items: [
      {
        icon: Plug,
        label: 'Integration Management',
        path: '/integrations/registry',
        subItems: [
          {
            label: 'Integration Registry',
            path: '/integrations/registry',
          },
          {
            label: 'WhatsApp & Email Dashboard',
            path: '/integrations/whatsapp-email',
          },
          {
            label: 'WhatsApp & Email Messaging Interface',
            path: '/integrations/whatsapp-email/messaging',
          },
          {
            label: 'Payment Gateway Configuration',
            path: '/integrations/payment-gateways',
          },
          {
            label: 'SMS Providers Configuration',
            path: '/integrations/sms-providers',
          },
          {
            label: 'Connector Management',
            path: '/integrations/third-party-connectors',
          },
          {
            label: 'API Keys & Webhooks',
            path: '/integrations/api-keys-webhooks',
          },
          {
            label: 'API Key Creation Panel',
            path: '/integrations/api-keys-webhooks/create',
          },
          {
            label: 'Integration Logs',
            path: '/integrations/logs',
          },
        ],
      },
    ],
  },
  */

  {
    title: 'Sales Module',
    items: [
      {
        icon: ShoppingCart,
        label: 'Purchase & Activation',
        path: '/purchase-activation/purchases',
        subItems: [
          {
            label: 'Purchases',
            path: '/purchase-activation/purchases',
          },
          {
            label: 'Invoices',
            path: '/purchase-activation/invoices',
          },
          {
            label: 'Payment Transactions',
            path: '/purchase-activation/payment-transactions',
          },
          {
            label: 'Activation Queue',
            path: '/purchase-activation/activation-queue',
          },
          {
            label: 'Activations',
            path: '/purchase-activation/activations',
          },
        ],
      },
      {
        icon: Activity,
        label: 'Usage',
        path: '/usage',
        subItems: [...USAGE_TABS],
      },
      {
        icon: BarChart3,
        label: 'Reports & Analytics',
        path: '/usage/executive-dashboard',
        subItems: [
          { label: 'Executive Dashboard', path: '/usage/executive-dashboard' },
          { label: 'Product-wise Reports', path: '/usage/product-wise-reports' },
          { label: 'Subscription & Revenue', path: '/usage/subscription-revenue' },
          { label: 'Partner Performance', path: '/usage/partner-performance' },
          { label: 'Customer Growth & Retention', path: '/usage/customer-growth-retention' },
          { label: 'Add-on Sales', path: '/usage/addon-sales' },
        ],
      },
      {
        icon: Users,
        label: 'User & Access Management',
        path: '/user-access/internal-users',
        subItems: [
          { label: 'Internal Users', path: '/user-access/internal-users' },
          { label: 'Roles & Permissions', path: '/user-access/roles-permissions' },
          { label: 'Product Admin Access', path: '/user-access/product-admin-access' },
          { label: 'Partner Admin Access', path: '/user-access/partner-admin-access' },
          { label: 'Access Groups', path: '/user-access/access-groups' },
          // { label: 'Approval Workflows', path: '/user-access/approval-workflows' },
          { label: 'Login & Security', path: '/user-access/login-security' },
          // { label: 'MFA & SSO Policies', path: '/user-access/mfa-sso-policies' },
          { label: 'Access Reviews', path: '/user-access/access-reviews' },
          { label: 'Admin Activity Logs', path: '/user-access/admin-activity-logs' },
        ],
      },
      {
        icon: Megaphone,
        label: 'Sales & Marketing',
        path: '/growth/lead-enquiry-management',
        subItems: [
          { label: 'Lead & Enquiry Management', path: '/growth/lead-enquiry-management' },
          { label: 'Demo Requests', path: '/growth/demo-requests' },
          { label: 'Campaign Management', path: '/growth/campaign-management' },
          { label: 'Partner Recruitment', path: '/growth/partner-recruitment' },
          { label: 'Referral Tracking', path: '/growth/referral-tracking' },
          { label: 'Sales Pipeline', path: '/growth/sales-pipeline' },
          { label: 'Conversion Analytics', path: '/growth/conversion-analytics' },
        ],
      },
      {
        icon: CreditCard,
        label: 'Billing & Finance',
        path: '/finance/orders-payments',
        subItems: [
          { label: 'Orders & Payments', path: '/finance/orders-payments' },
          { label: 'Invoices & Credit Notes', path: '/finance/invoices-credit-notes' },
          { label: 'Tax & GST Configuration', path: '/finance/tax-gst-configuration' },
          { label: 'Refunds', path: '/finance/refunds' },
          { label: 'Refund Settings', path: '/finance/refund-settings' },
          { label: 'Partner Commissions', path: '/finance/partner-commissions' },
          { label: 'Commission Settlements', path: '/finance/commission-settlements' },
          { label: 'Revenue Reports', path: '/finance/revenue-reports' },
        ],
      },
      {
        icon: Settings,
        label: 'System Administration',
        path: '/system-admin/tenant-management',
        subItems: [
          { label: 'Tenant Management', path: '/system-admin/tenant-management' },
          { label: 'Create Tenant', path: '/system-admin/create-tenant' },
          { label: 'Audit & Logs', path: '/system-admin/audit-logs' },
          { label: 'Deployment & Release Control', path: '/system-admin/deployment-release-control' },
          { label: 'Database & Storage Monitoring', path: '/system-admin/database-storage-monitoring' },
          { label: 'Backup & Restore', path: '/system-admin/backup-restore' },
          { label: 'Incident Management', path: '/system-admin/incident-management' },
          { label: 'Security & Compliance', path: '/system-admin/security-compliance' },
        ],
      },
    ],
  },
  /* Operations & Forms (commented out)
  {
    title: 'Operations & Forms',
    items: [
      {
        icon: FileText,
        label: 'SuperAdmin Forms',
        path: '/forms',
      },
      {
        icon: Table,
        label: 'Data Tables',
        path: '/tables',
      },
    ],
  },
  */
  {
    title: 'Administration',
    items: [
      {
        icon: Bell,
        label: 'Notifications',
        path: '/notifications',
      },
      {
        icon: ShieldCheck,
        label: 'Approvals',
        path: '/approvals',
      },
      {
        icon: Settings,
        label: 'Platform Configuration',
        path: '/platform-configuration',
        subItems: [
          {
            icon: LayoutDashboard,
            label: 'Platform Overview',
            path: '/platform-configuration',
          },
          {
            icon: Settings,
            label: 'General Settings',
            path: '/general-settings',
          },
          {
            icon: Building2,
            label: 'Tenant Settings',
            path: '/tenant-management/all',
            subItems: [
              {
                label: 'Tenant Application',
                path: '/tenant-management/registration',
              },
              {
                label: 'Tenant Onboarding',
                path: '/tenant-management/onboarding',
              },
              {
                label: 'All Tenants',
                path: '/tenant-management/all',
              },
              {
                label: 'Tenant Health & Usage',
                path: '/tenant-management/usage',
              },
              {
                label: 'Tenant Data Export & Deletion',
                path: '/tenant-management/export-deletion',
              },
            ],
          },
          {
            icon: Building2,
            label: 'Organization Settings',
            path: '/settings-master/organization-settings',
          },
          // Hidden from Platform Configuration (kept under Product Management)
          // {
          //   icon: Layers,
          //   label: 'Module Configuration',
          //   path: '/module-configuration',
          //   subItems: [
          //     {
          //       label: 'Module List',
          //       path: '/module-configuration',
          //     },
          //     {
          //       label: 'Create Module',
          //       path: '/module-configuration/create',
          //     },
          //   ],
          // },
          // {
          //   icon: Sliders,
          //   label: 'Feature Configuration',
          //   path: '/feature-configuration',
          // },
          // Hidden from Platform Configuration (restored under top-level Subscriptions)
          // {
          //   icon: CreditCard,
          //   label: 'Plan Configuration',
          //   path: '/subscription-plans',
          //   subItems: [
          //     {
          //       label: 'Plan List',
          //       path: '/subscription-plans',
          //     },
          //     {
          //       label: 'Create Plan',
          //       path: '/subscription-plans/create',
          //     },
          //   ],
          // },
          {
            icon: UserCheck,
            label: 'User Access & Setup',
            path: '/user-access-setup/users',
            subItems: [
              {
                label: 'Users',
                path: '/user-access-setup/users',
              },
              {
                label: 'Roles & Access',
                path: '/user-access-setup/roles-access',
              },
              {
                label: 'Access Profiles',
                path: '/user-access-setup/access-profiles',
              },
              {
                label: 'User Setup',
                path: '/user-access-setup/user-setup',
              },
            ],
          },
          {
            icon: Palette,
            label: 'Branding & UI',
            path: '/branding-ui',
            subItems: [
              {
                label: 'Branding & Appearance',
                path: '/branding-ui/branding-appearance',
              },
              {
                label: 'Email Branding',
                path: '/branding-ui/email-branding',
              },
              {
                label: 'Login & Portal',
                path: '/branding-ui/login-portal',
              },
              {
                label: 'White Labeling',
                path: '/branding-ui/white-labeling',
              },
              {
                label: 'Custom Assets',
                path: '/branding-ui/custom-assets',
              },
            ],
          },
          {
            icon: Bell,
            label: 'Notification Setting',
            path: '/notification-setting',
            subItems: [
              {
                label: 'General Settings',
                path: '/notification-setting?tab=general',
              },
              {
                label: 'Templates',
                path: '/notification-setting?tab=templates',
              },
              {
                label: 'Events & Triggers',
                path: '/notification-setting?tab=events',
              },
              {
                label: 'Create Event',
                path: '/notification-setting/create-event',
              },
              {
                label: 'Channel Configuration',
                path: '/notification-setting?tab=channels',
              },
              {
                label: 'Delivery Rules',
                path: '/notification-setting?tab=delivery',
              },
              {
                label: 'Logs & History',
                path: '/notification-setting?tab=logs',
              },
            ],
          },
          {
            icon: Plug,
            label: 'Integration Management',
            path: '/integrations/registry',
            subItems: [
              {
                label: 'Integration Registry',
                path: '/integrations/registry',
              },
              {
                label: 'WhatsApp & Email Dashboard',
                path: '/integrations/whatsapp-email',
              },
              {
                label: 'WhatsApp & Email Messaging Interface',
                path: '/integrations/whatsapp-email/messaging',
              },
              {
                label: 'WhatsApp & Email Templates',
                path: '/integrations/whatsapp-email/templates',
              },
              {
                label: 'Payment Gateway Configuration',
                path: '/integrations/payment-gateways',
              },
              {
                label: 'SMS Providers Configuration',
                path: '/integrations/sms-providers',
              },
              {
                label: 'Connector Management',
                path: '/integrations/third-party-connectors',
              },
              {
                label: 'API Keys & Webhooks',
                path: '/integrations/api-keys-webhooks',
              },
              {
                label: 'API Key Creation Panel',
                path: '/integrations/api-keys-webhooks/create',
              },
              {
                label: 'Integration Logs',
                path: '/integrations/logs',
              },
            ],
          },
          {
            icon: Database,
            label: 'Data & Retention',
            path: '/data-retention-policy',
            subItems: [
              {
                label: 'Policy & Rules',
                path: '/data-retention-policy',
              },
              {
                label: 'Create Retention Rule',
                path: '/data-retention-policy/create-rule',
              },
            ],
          },
          {
            icon: Shield,
            label: 'Security & Compliance',
            path: '/general-security',
            subItems: [
              {
                label: 'General Security',
                path: '/general-security',
              },
              {
                label: 'Authentication',
                path: '/authentication',
              },
              {
                label: 'Access Control',
                path: '/access-control',
              },
              {
                label: 'Session & Access',
                path: '/session-access',
              },
              {
                label: 'Data Protection',
                path: '/data-protection',
              },
              {
                label: 'Compliance',
                path: '/compliance',
              },
              {
                label: 'Audit & Monitoring',
                path: '/audit-monitoring',
              },
            ],
          },
          {
            icon: Settings2,
            label: 'System Parameters',
            path: '/system-parameters',
          },
          {
            icon: CalendarClock,
            label: 'Scheduler & Jobs',
            path: '/scheduler-jobs',
            subItems: [
              {
                label: 'Scheduler and Jobs',
                path: '/scheduler-jobs',
              },
              {
                label: 'Background Workers',
                path: '/background-workers',
              },
              {
                label: 'Job Queues',
                path: '/job-queues',
              },
              {
                label: 'Job History',
                path: '/job-history',
              },
              {
                label: 'Failed Jobs',
                path: '/failed-jobs',
              },
              {
                label: 'Job Alerts',
                path: '/job-alerts',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Settings & Master',
    items: [
      {
        icon: Settings,
        label: 'Settings & Master',
        path: '/settings-master/country-currency',
        subItems: [
          // Hidden from Settings & Master (moved under Platform Configuration)
          // {
          //   label: 'Organization Settings',
          //   path: '/settings-master/organization-settings',
          // },
          {
            label: 'Country & Currency',
            path: '/settings-master/country-currency',
          },
          {
            label: 'Tax Masters',
            path: '/settings-master/tax-masters',
          },
          {
            label: 'Workflow Defaults',
            path: '/settings-master/workflow-defaults',
          },
          {
            label: 'Approval Rules',
            path: '/settings-master/approval-rules',
          },
          {
            label: 'Task Defaults',
            path: '/settings-master/task-defaults',
          },
          {
            label: 'Assignment Rules',
            path: '/settings-master/assignment-rules',
          },
          {
            label: 'Notifications',
            path: '/settings-master/notifications',
          },
          {
            label: 'SLAs & Escalations',
            path: '/settings-master/slas-escalations',
          },
          {
            label: 'Workflow Templates',
            path: '/settings-master/workflow-templates',
          },
          {
            label: 'Data Retention Policies',
            path: '/settings-master/data-retention',
          },
          {
            label: 'Global Feature Flags',
            path: '/settings-master/feature-flags',
          },
          {
            label: 'Create Feature Flag',
            path: '/settings-master/feature-flags/create',
          },
        ],
      },
    ],
  },
  {
    title: 'Request Module',
    items: [
      {
        icon: ClipboardList,
        label: 'Request Module',
        path: '/request-module',
        subItems: [
          {
            label: 'Additional Licence',
            path: '/request-module/additional-licence',
          },
          {
            label: 'Additional Subscription',
            path: '/request-module/addon-subscription',
          },
          {
            label: 'Additional Storage',
            path: '/request-module/additional-storage',
          },
          {
            label: 'Renewal',
            path: '/request-module/renewal',
          },
          {
            label: 'Tenant Subscription Logs',
            path: '/request-module/tenant-subscription-logs',
          },
        ],
      },
    ],
  },
  {
    title: 'SLA Configuration',
    items: [
      {
        icon: Settings,
        label: 'SLA Configuration',
        path: '/sla-configuration',
      },
    ],
  },
  {
    title: 'Knowledge Base',
    items: [
      {
        icon: BookOpen,
        label: 'Knowledge Base',
        path: '/knowledge-base',
      },
    ],
  },
  {
    title: 'Ticket Management',
    items: [
      {
        icon: Headphones,
        label: 'Central Ticket Management',
        path: '/ticket-management/central',
      },
      {
        icon: UserCheck,
        label: 'Customer Support',
        path: '/ticket-management/customer-support',
      },
      {
        icon: Users,
        label: 'Partner Support',
        path: '/ticket-management/partner-support',
      },
      {
        icon: Sliders,
        label: 'Ticket Assignment & Escalation',
        path: '/ticket-management/assignment-escalation',
      },
      {
        icon: Settings,
        label: 'Team Configuration',
        path: '/ticket-management/settings/team-configuration',
      },
    ],
  },
  {
    title: 'Website CMS',
    items: [
      {
        icon: Globe,
        label: 'Foyertech Website',
        path: '/website-cms/foyertech/pages',
        subItems: [
          { label: 'Content & Pages', path: '/website-cms/foyertech/pages' },
          { label: 'Blog & Articles', path: '/website-cms/foyertech/blog' },
          { label: 'Media Library', path: '/website-cms/foyertech/media' },
          { label: 'Site Settings', path: '/website-cms/foyertech/site-settings' },
          { label: 'Email & SMTP', path: '/website-cms/foyertech/email-configs' },
        ],
      },
      {
        icon: Layers,
        label: 'Pegatto Website',
        path: '/website-cms/pegatto/pages',
        subItems: [
          { label: 'Pages & Overviews', path: '/website-cms/pegatto/pages' },
          { label: 'Blog & Content', path: '/website-cms/pegatto/blog' },
          { label: 'Landing Pages & Demos', path: '/website-cms/pegatto/landing-pages' },
          { label: 'Media Library', path: '/website-cms/pegatto/media' },
          { label: 'Site Settings', path: '/website-cms/pegatto/site-settings' },
          { label: 'Engagement', path: '/website-cms/pegatto/engagement' },
          { label: 'Email & SMTP', path: '/website-cms/pegatto/email' },
        ],
      },
    ],
  },
];

export function isRouteActive(targetPath: string, currentPath: string | null): boolean {
  if (!currentPath) return false;

  // Direct exact match
  if (currentPath === targetPath) return true;

  // Dashboard root & aliases
  if (targetPath === '/dashboard') {
    return (
      currentPath === '/' ||
      currentPath === '/dashboard' ||
      currentPath === '/dashboard/business-overview'
    );
  }
  if (targetPath === '/dashboard/tenant-fleet-telemetry') {
    return currentPath === '/superadmin-dashboard';
  }
  if (targetPath === '/dashboard/financial-operations-analytics') {
    return currentPath === '/analytics-dashboard';
  }

  // Product Management aliases & deep routes
  if (targetPath === '/products/category') {
    return currentPath === '/products' || currentPath.startsWith('/products/category');
  }
  if (targetPath === '/products/master') {
    return currentPath.startsWith('/products/master');
  }

  if (targetPath === '/products/features-modules') {
    return [targetPath, '/products/modules', '/products/features'].includes(currentPath);
  }

  // Tenant Management routes
  if (targetPath === '/tenant-management/onboarding') {
    return (
      currentPath === '/tenant-management' ||
      currentPath === '/tenant-management/onboarding'
    );
  }
  if (targetPath === '/tenant-management/registration') {
    return currentPath === '/tenant-management/registration';
  }
  if (targetPath === '/tenant-management/all') {
    return currentPath === '/tenant-management/all';
  }
  if (targetPath === '/tenant-management/usage') {
    return currentPath === '/tenant-management/usage';
  }
  if (targetPath === '/tenant-management/export-deletion') {
    return currentPath === '/tenant-management/export-deletion';
  }

  // Customer Management aliases & deep routes
  if (targetPath === '/customer/master') {
    return currentPath === '/customer' || currentPath.startsWith('/customer/master');
  }

  // Subscriptions deep routes & aliases
  if (targetPath === '/subscriptions/plans') {
    return (
      currentPath === '/subscriptions' ||
      currentPath === '/subscriptions/plans' ||
      currentPath === '/subscriptions/subscription-plans'
    );
  }

  // Purchase & Activation aliases & deep routes
  if (targetPath.startsWith('/purchase-activation')) {
    if (targetPath === '/purchase-activation/purchases') {
      return (
        currentPath === '/purchase-activation' ||
        currentPath === '/purchase-activation/purchases' ||
        currentPath === '/subscriptions/purchase-activation'
      );
    }
    return currentPath === targetPath || currentPath.startsWith(targetPath + '/');
  }

  // Usage module aliases
  if (targetPath === '/usage') {
    return currentPath === '/usage' || currentPath === '/subscriptions/usage';
  }

  // Exact match for /settings so sub-routes don't also highlight General Settings
  if (targetPath === '/settings') {
    return currentPath === '/settings';
  }

  // Integration Management exact sub-routes
  if (
    targetPath === '/integrations/whatsapp-email' ||
    targetPath === '/integrations/api-keys-webhooks'
  ) {
    return currentPath === targetPath;
  }

  // Website CMS: Foyertech Content & Pages groups pages, services, and industries
  if (targetPath === '/website-cms/foyertech/pages') {
    return (
      currentPath === '/website-cms/foyertech/pages' ||
      currentPath.startsWith('/website-cms/foyertech/pages/') ||
      currentPath === '/website-cms/foyertech/services' ||
      currentPath.startsWith('/website-cms/foyertech/services/') ||
      currentPath === '/website-cms/foyertech/industries' ||
      currentPath.startsWith('/website-cms/foyertech/industries/')
    );
  }

  // Website CMS: Pegatto Pages & Overviews groups pages and product-pages
  if (targetPath === '/website-cms/pegatto/pages') {
    return (
      currentPath === '/website-cms/pegatto/pages' ||
      currentPath.startsWith('/website-cms/pegatto/pages/') ||
      currentPath === '/website-cms/pegatto/product-pages' ||
      currentPath.startsWith('/website-cms/pegatto/product-pages/')
    );
  }

  // Website CMS: Pegatto Engagement groups engagement tab hub + direct alert deep-links
  if (targetPath === '/website-cms/pegatto/engagement') {
    return (
      currentPath === '/website-cms/pegatto/engagement' ||
      currentPath.startsWith('/website-cms/pegatto/engagement/') ||
      currentPath === '/website-cms/pegatto/comments' ||
      currentPath.startsWith('/website-cms/pegatto/comments/') ||
      currentPath === '/website-cms/pegatto/newsletter' ||
      currentPath.startsWith('/website-cms/pegatto/newsletter/') ||
      currentPath === '/website-cms/pegatto/assessments' ||
      currentPath.startsWith('/website-cms/pegatto/assessments/')
    );
  }

  // Nested paths (e.g., /products/configuration/branding matches /products/configuration)
  if (targetPath !== '/' && targetPath !== '/dashboard' && currentPath.startsWith(targetPath + '/')) {
    return true;
  }

  return false;
}

const productWorkspaceRoutes = new Set([
  '/products/editions', '/products/features-modules', '/products/modules', '/products/features', '/products/feature-mapping',
]);

type SidebarLinkProps = React.ComponentProps<typeof NavLink> & { href: string };

function workspaceSidebarHref(path: string, product?: string | null) {
  const params = new URLSearchParams();
  if (product) params.set('product', product);
  if (path === '/products/features-modules') params.set('mode', 'create');
  return params.size ? path + '?' + params.toString() : path;
}

function ProductScopedNavLink(props: SidebarLinkProps) {
  const pathname = usePathname();
  const product = useSearchParams().get('product');
  const preserveProduct = productWorkspaceRoutes.has(pathname) || pathname === '/products/master';
  return <NavLink {...props} href={workspaceSidebarHref(props.href, preserveProduct ? product : null)} />;
}

function SidebarLink(props: SidebarLinkProps) {
  if (!productWorkspaceRoutes.has(props.href)) return <NavLink {...props} />;
  return <React.Suspense fallback={<NavLink {...props} href={workspaceSidebarHref(props.href)} />}>
    <ProductScopedNavLink {...props} />
  </React.Suspense>;
}

export function Navigation({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { primaryColor } = useStore();
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [hasAuthToken, setHasAuthToken] = useState(false);

  React.useEffect(() => {
    try {
      const token =
        localStorage.getItem('access_token') ||
        localStorage.getItem('token') ||
        localStorage.getItem('access');
      setHasAuthToken(Boolean(token));
    } catch {
      setHasAuthToken(false);
    }
  }, []);

  const { data: effectiveAccess } = useGetUserEffectiveAccessQuery(undefined, {
    skip: !hasAuthToken,
  });

  const menuSections = React.useMemo(() => {
    const allGroups = getMenuGroups();
    if (!effectiveAccess) {
      return allGroups.filter((sec) => sec.title === 'Dashboard');
    }
    if (effectiveAccess.Is_Super_Admin) {
      return allGroups;
    }

    const allowedRoutes = new Set(
      (effectiveAccess.Allowed_Routes ?? []).map((r) => r.replace(/\/+$/, '').toLowerCase() || '/')
    );
    const allowedNames = new Set(
      (effectiveAccess.Allowed_Menu_Names ?? []).map((n) => n.trim().toLowerCase())
    );

    const isPermittedByRole = (path?: string, label?: string): boolean => {
      if (label && allowedNames.has(label.trim().toLowerCase())) return true;
      if (!path) return false;
      const norm = path.replace(/\/+$/, '').toLowerCase() || '/';
      if (allowedRoutes.has(norm)) return true;
      for (const route of allowedRoutes) {
        if (route !== '/' && norm.startsWith(`${route}/`)) return true;
      }
      return false;
    };

    const productAdminSectionTitles = new Set([
      'Dashboard',
      'Subscriptions',
      'Customer Management',
      'Ticket Management',
      'Knowledge Base',
    ]);
    const productAdminSalesItems = new Set(['Usage', 'Reports & Analytics']);

    type NavSubItem = NonNullable<MenuItem['subItems']>[number];
    const filterSubItems = (items: NavSubItem[]): NavSubItem[] =>
      items
        .map((sub) => {
          const nested = sub.subItems ? filterSubItems(sub.subItems) : undefined;
          const selfAllowed = isPermittedByRole(sub.path, sub.label);
          if (selfAllowed) return sub;
          if (nested && nested.length > 0) return { ...sub, subItems: nested };
          return null;
        })
        .filter((x): x is NavSubItem => x !== null);

    return allGroups
      .map((sec) => {
        const secAllowedByRole = isPermittedByRole(undefined, sec.title);
        const secAllowedByProductAdmin =
          effectiveAccess.Is_Product_Admin && productAdminSectionTitles.has(sec.title || '');

        if (secAllowedByRole || secAllowedByProductAdmin) {
          return sec;
        }

        const filteredItems = sec.items
          .map((item) => {
            const itemAllowedByProductAdmin =
              effectiveAccess.Is_Product_Admin &&
              sec.title === 'Sales Module' &&
              productAdminSalesItems.has(item.label);

            if (itemAllowedByProductAdmin || isPermittedByRole(item.path, item.label)) {
              return item;
            }

            if (item.subItems) {
              const allowedSubs = filterSubItems(item.subItems);
              if (allowedSubs.length > 0) {
                return { ...item, subItems: allowedSubs };
              }
            }
            return null;
          })
          .filter((x): x is MenuItem => x !== null);

        return { ...sec, items: filteredItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [effectiveAccess]);

  // Universal auto-expand: expand any menu whose child (or nested child) is currently active
  React.useEffect(() => {
    if (!pathname) return;
    menuSections.forEach((section) => {
      section.items.forEach((item) => {
        if (!item.subItems) return;
        const hasDirectMatch = item.subItems.some((sub) => isRouteActive(sub.path, pathname));
        const nestedMatch = item.subItems.find((sub) =>
          sub.subItems?.some((nested) => isRouteActive(nested.path, pathname))
        );
        if (hasDirectMatch || nestedMatch) {
          setExpandedMenus((prev) => {
            const next = prev.includes(item.label) ? prev : [...prev, item.label];
            if (nestedMatch) {
              const nestedKey = `${item.label}::${nestedMatch.label}`;
              return next.includes(nestedKey) ? next : [...next, nestedKey];
            }
            return next;
          });
        }
      });
    });
  }, [pathname, menuSections]);

  const toggleSubmenu = (label: string) => {
    setExpandedMenus((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  return (
    <nav className="flex flex-col gap-5 py-2">
      {menuSections.map((section, idx) => (
        <div key={idx} className="flex flex-col gap-1.5">
          {section.title && !collapsed && (
            <span className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              {section.title}
            </span>
          )}
          {collapsed && idx > 0 && (
            <div className="mx-3 my-1 border-t border-white/10" />
          )}

          <div className="flex flex-col gap-1">
            {section.items.map((item) => {
              const Icon = item.icon || Layers;
              const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
              const isExpanded = expandedMenus.includes(item.label);
              const isItemActive = isRouteActive(item.path, pathname);
              const isChildActive = Boolean(
                hasSubItems &&
                item.subItems?.some(
                  (sub) =>
                    isRouteActive(sub.path, pathname) ||
                    Boolean(sub.subItems?.some((nested) => isRouteActive(nested.path, pathname)))
                )
              );
              const isLinkActive = isItemActive || (item.path === '/usage' && isChildActive);

              if (hasSubItems && collapsed) {
                const isGroupActive = isChildActive || isItemActive;
                return (
                  <DropdownMenu key={item.label}>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <DropdownMenuTrigger
                            type="button"
                            aria-label={item.label}
                            className={cn(
                              "flex items-center justify-center w-10 h-10 mx-auto rounded-xl transition-all duration-150 cursor-pointer",
                              isGroupActive
                                ? "bg-[#6222cc] text-white font-semibold shadow-xs"
                                : "text-slate-300 hover:text-white hover:bg-white/5"
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0 transition-colors",
                                isGroupActive ? "text-white" : "text-slate-300"
                              )}
                            />
                          </DropdownMenuTrigger>
                        }
                      />
                      <TooltipContent
                        side="right"
                        className="font-semibold text-xs bg-slate-900 text-white border-slate-800"
                      >
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent
                      side="right"
                      align="start"
                      sideOffset={10}
                      className="w-56 bg-[#0b1228] border border-[#1d2747] text-slate-200 shadow-xl rounded-xl p-1.5"
                    >
                      <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {item.label}
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="bg-white/10 my-1" />
                      <div className="max-h-72 overflow-y-auto space-y-0.5 sidebar-scroll">
                        {item.subItems?.map((sub, subIdx) => {
                          const isSubActive = isRouteActive(sub.path, pathname);
                          return (
                            <DropdownMenuItem
                              key={`${item.label}-mini-${sub.label}-${subIdx}`}
                              className="p-0 focus:bg-transparent"
                            >
                              <SidebarLink
                                href={sub.path}
                                onClick={onNavigate}
                                active={isSubActive}
                                className={cn(
                                  "w-full text-xs py-2 px-2.5 rounded-lg transition-all duration-150 cursor-pointer font-medium flex items-center gap-2",
                                  isSubActive
                                    ? "bg-[#6222cc] text-white font-semibold"
                                    : "text-slate-300 hover:text-white hover:bg-white/10"
                                )}
                              >
                                <span
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full shrink-0",
                                    isSubActive ? "bg-white" : "bg-slate-500"
                                  )}
                                />
                                <span className="truncate">{sub.label}</span>
                              </SidebarLink>
                            </DropdownMenuItem>
                          );
                        })}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                );
              }

              if (hasSubItems && !collapsed) {
                const isGroupActive = isChildActive || isItemActive;

                return (
                  <div key={item.label} className="flex flex-col">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleSubmenu(item.label)}
                      className={cn(
                        "flex items-center justify-between w-full px-3 py-2.5 text-xs font-medium rounded-xl transition-all duration-150 cursor-pointer",
                        isGroupActive
                          ? "bg-[#6222cc] text-white font-semibold shadow-xs"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            isGroupActive ? "text-white" : "text-slate-300"
                          )}
                        />
                        <span>{item.label}</span>
                      </div>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200 shrink-0",
                          isExpanded ? "transform rotate-180" : "",
                          isGroupActive ? "text-white" : "text-slate-400"
                        )}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden pl-5 pt-1.5 flex flex-col gap-1"
                        >
                          {item.subItems?.map((sub, subIdx) => {
                            const hasNested = Boolean(sub.subItems && sub.subItems.length > 0);
                            if (hasNested) {
                              const nestedKey = `${item.label}::${sub.label}`;
                              const isNestedExpanded = expandedMenus.includes(nestedKey);
                              const isNestedActive = Boolean(
                                sub.subItems?.some((nested) => isRouteActive(nested.path, pathname))
                              );
                              return (
                                <div key={`${item.label}-${sub.label}-${subIdx}`} className="flex flex-col">
                                  <button
                                    type="button"
                                    aria-expanded={isNestedExpanded}
                                    onClick={() => toggleSubmenu(nestedKey)}
                                    className={cn(
                                      "flex items-center justify-between w-full text-xs py-2 px-3 rounded-lg transition-all duration-150 cursor-pointer font-medium",
                                      isNestedActive
                                        ? "bg-[#24126a] text-white font-semibold"
                                        : "text-slate-300 hover:text-white hover:bg-white/5"
                                    )}
                                  >
                                    <span className="flex items-center gap-2">
                                      {isNestedActive && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#a855f7] shrink-0" />
                                      )}
                                      <span>{sub.label}</span>
                                    </span>
                                    <ChevronDown
                                      className={cn(
                                        "h-3 w-3 transition-transform duration-200 shrink-0",
                                        isNestedExpanded ? "rotate-180" : "",
                                        isNestedActive ? "text-white" : "text-slate-400"
                                      )}
                                    />
                                  </button>
                                  <AnimatePresence initial={false}>
                                    {isNestedExpanded && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="overflow-hidden pl-4 pt-1 flex flex-col gap-1"
                                      >
                                        {sub.subItems?.map((nested, nestedIdx) => {
                                          const isLeafActive = isRouteActive(nested.path, pathname);
                                          return (
                                            <SidebarLink
                                              key={`${nestedKey}-${nested.label}-${nestedIdx}`}
                                              href={nested.path}
                                              onClick={onNavigate}
                                              active={isLeafActive}
                                              className={cn(
                                                "text-xs py-1.5 px-3 rounded-lg transition-all duration-150 cursor-pointer font-medium flex items-center gap-2",
                                                isLeafActive
                                                  ? "bg-[#24126a] text-white font-semibold"
                                                  : "text-slate-300 hover:text-white hover:bg-white/5"
                                              )}
                                            >
                                              <span
                                                className={cn(
                                                  "w-1.5 h-1.5 rounded-full shrink-0",
                                                  isLeafActive ? "bg-[#a855f7]" : "bg-transparent"
                                                )}
                                              />
                                              <span>{nested.label}</span>
                                            </SidebarLink>
                                          );
                                        })}
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            }

                            const isSubActive = isRouteActive(sub.path, pathname);
                            return (
                              <SidebarLink
                                key={`${item.label}-${sub.label}-${subIdx}`}
                                href={sub.path}
                                onClick={onNavigate}
                                active={isSubActive}
                                className={cn(
                                  "text-xs py-2 px-3 rounded-lg transition-all duration-150 cursor-pointer font-medium flex items-center gap-2.5",
                                  isSubActive
                                    ? "bg-[#24126a] text-white font-semibold"
                                    : "text-slate-300 hover:text-white hover:bg-white/5"
                                )}
                              >
                                {isSubActive ? (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#a855f7] shrink-0" />
                                ) : (
                                  <span className="w-1.5 h-1.5 rounded-full bg-transparent shrink-0" />
                                )}
                                <span>{sub.label}</span>
                              </SidebarLink>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              return (
                <NavLink
                  key={`${item.label}-${item.path}`}
                  href={item.path}
                  icon={Icon}
                  collapsed={collapsed}
                  onClick={onNavigate}
                  active={isLinkActive}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-xl transition-all duration-150 cursor-pointer",
                    collapsed ? "justify-center px-2" : "justify-start",
                    isLinkActive
                      ? "bg-[#6222cc] text-white font-semibold shadow-xs"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  )}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
