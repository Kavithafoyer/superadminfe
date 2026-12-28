import { baseApi } from "../baseApi";
import { getTenantName, normalizeApiUrl } from "../tenant";

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
  time_ago?: string;
  type?: string;
  level?: string;
  action_url?: string;
  approval_request?: number | null;
  workflow?: number | null;
  payload?: Record<string, any>;
}

export interface NotificationFeedData {
  items: NotificationItem[];
  unreadCount: number;
}

export interface ApprovalHistoryItem {
  id: number;
  request: number;
  approver: number | null;
  approver_username?: string | null;
  step_number: number;
  action: "APPROVED" | "REJECTED" | "CANCELLED" | string;
  comments: string;
  actioned_at: string;
}

export interface ApprovalRequestItem {
  id: number;
  workflow: number;
  workflow_name?: string;
  event_code?: string;
  content_type: number;
  content_type_label?: string;
  object_id: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | string;
  current_step: number;
  secure_token: string;
  requested_by: number | null;
  extra_data: Record<string, any>;
  created_at: string;
  updated_at: string;
  history: ApprovalHistoryItem[];
}

export interface ApprovalInboxParams {
  event_code?: string;
  status?: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | "ALL";
  scope?: "all" | "mine";
}

export interface ApprovalActionPayload {
  request_id?: number;
  id?: number;
  action: "APPROVE" | "REJECT";
  comments?: string;
}

export interface ApprovalSecureActionPayload {
  token?: string;
  secure_token?: string;
  action: "APPROVE" | "REJECT";
  comments?: string;
  recipient_user_id?: number;
}

export interface WorkflowRecipientItem {
  id: number;
  workflow: number;
  user: number;
  username: string;
  email: string;
  recipient_type: "TO" | "CC" | "BCC" | string;
  step_number: number;
  is_active: boolean;
}

export interface NotificationWorkflowDetail {
  id: number;
  workflow_name: string;
  workflow_type: string;
  event_code?: string;
  recipients: WorkflowRecipientItem[];
}

export interface NotificationEventItem {
  id: number;
  event_code: string;
  event_name: string;
  app_name: string;
  model_name: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateNotificationEventPayload {
  event_code: string;
  event_name: string;
  app_name: string;
  model_name: string;
  is_active: boolean;
}

export interface NotificationConditionItem {
  id: number;
  workflow: number;
  field_name: string;
  operator: string;
  value: string;
  logical_operator: "AND" | "OR" | string;
  display_order: number;
}

export interface CreateNotificationConditionPayload {
  workflow: number;
  field_name: string;
  operator: string;
  value: string;
  logical_operator: "AND" | "OR" | string;
  display_order: number;
}

export interface CreateNotificationRecipientPayload {
  workflow: number;
  user: number;
  recipient_type: "TO" | "CC" | "BCC" | string;
  step_number: number;
  is_active: boolean;
}

export interface NotificationTemplateApiItem {
  id: number;
  workflow: number;
  subject: string;
  body_template: string;
  html_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateNotificationTemplatePayload {
  workflow: number;
  subject: string;
  body_template: string;
  html_enabled: boolean;
}

export interface SaveNotificationWorkflowPayload {
  event: number;
  workflow_name: string;
  workflow_type: "NOTIFICATION" | "APPROVAL" | string;
  priority: number;
  stop_after_match: boolean;
  is_active: boolean;
  conditions: Array<{
    field_name: string;
    operator: string;
    value: string;
    logical_operator: "AND" | "OR" | string;
    display_order: number;
  }>;
  recipients: Array<{
    recipient_mode?: "User" | "Role" | "Group";
    user?: number;
    role?: number | string;
    group?: number;
    recipient_type: "TO" | "CC" | "BCC" | string;
    step_number: number;
    is_active: boolean;
  }>;
  subject: string;
  body_template: string;
  html_enabled: boolean;
}

export interface NotificationWorkflowItem {
  id: number;
  event: number;
  event_code?: string;
  event_name?: string;
  workflow_name: string;
  workflow_type: string;
  priority: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  conditions?: NotificationConditionItem[];
  recipients?: WorkflowRecipientItem[];
  templates?: NotificationTemplateApiItem[];
}

export interface CreateNotificationWorkflowPayload {
  event: number;
  workflow_name: string;
  workflow_type: "NOTIFICATION" | "APPROVAL" | string;
  priority: number;
  is_active: boolean;
}

const notificationEndpoint = (path: string) =>
  `${normalizeApiUrl()}/api/sa/notifications/${path}`;

export function formatNotificationTime(createdAt: string, timeAgo?: string): string {
  if (timeAgo) return timeAgo;
  if (!createdAt) return "";
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return createdAt;

  const diffSeconds = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return parsed.toLocaleDateString();
}

export function resolveNotificationHref(rawLink?: string): string | undefined {
  if (!rawLink) return undefined;
  const trimmed = rawLink.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/api/sa/notifications/approvals/secure-action/")) {
    return trimmed.replace(
      "/api/sa/notifications/approvals/secure-action/",
      "/approvals/secure-action",
    );
  }
  if (trimmed.startsWith("/")) return trimmed;
  return undefined;
}

export function getNotificationTargetUrl(item: NotificationItem): string | undefined {
  const approvalId =
    item.approval_request ??
    (typeof item.payload?.approval_request_id === "number"
      ? item.payload.approval_request_id
      : Number(item.payload?.approval_request_id) || null);

  if (approvalId && Number.isFinite(approvalId)) {
    return `/approvals/${approvalId}`;
  }

  if (item.action_url && !item.action_url.startsWith("/approvals/secure-action")) {
    return item.action_url;
  }

  const eventCode = String(item.payload?.event_code || "").toUpperCase();
  if (eventCode === "PURCHASE_CREATED") return "/purchase-activation/purchases";
  if (eventCode === "ACTIVATION_CREATED") return "/purchase-activation/activations";
  if (eventCode === "ACTIVATION_QUEUE_CREATED") {
    return "/purchase-activation/activation-queue";
  }
  if (eventCode === "PAYMENT_CREATED") {
    return "/purchase-activation/payment-transactions";
  }

  return item.action_url;
}

function toNotificationItem(raw: any, index: number): NotificationItem {
  const rawTitle =
    raw?.title ?? raw?.subject ?? raw?.heading ?? raw?.event ?? "";
  const rawMessage =
    raw?.message ?? raw?.body ?? raw?.description ?? raw?.detail ?? raw?.text ?? "";

  const title =
    String(rawTitle || rawMessage || "Notification").trim() || "Notification";
  const message =
    rawTitle && rawMessage && String(rawMessage).trim() !== String(rawTitle).trim()
      ? String(rawMessage).trim()
      : "";

  const idValue = Number(raw?.id ?? raw?.pk ?? index + 1);
  const rawLink = raw?.action_url ?? raw?.link ?? raw?.url ?? raw?.redirect_url;

  return {
    id: Number.isFinite(idValue) ? idValue : index + 1,
    title,
    message,
    is_read: Boolean(raw?.is_read ?? raw?.read ?? raw?.isRead ?? raw?.read_at),
    read_at: raw?.read_at ?? null,
    created_at: String(
      raw?.created_at ?? raw?.timestamp ?? raw?.created ?? raw?.time ?? "",
    ),
    time_ago:
      typeof raw?.time_ago === "string"
        ? raw.time_ago
        : typeof raw?.relative_time === "string"
          ? raw.relative_time
          : undefined,
    type: typeof raw?.type === "string" ? raw.type : undefined,
    level:
      typeof raw?.level === "string"
        ? raw.level
        : typeof raw?.severity === "string"
          ? raw.severity
          : undefined,
    action_url:
      typeof rawLink === "string" ? resolveNotificationHref(rawLink) : undefined,
    approval_request:
      raw?.approval_request !== null &&
      raw?.approval_request !== undefined &&
      Number.isFinite(Number(raw.approval_request))
        ? Number(raw.approval_request)
        : null,
    workflow: typeof raw?.workflow === "number" ? raw.workflow : null,
    payload:
      raw?.payload && typeof raw.payload === "object" ? raw.payload : undefined,
  };
}

function normalizeNotificationFeed(raw: any): NotificationFeedData {
  const payload = raw?.data && !Array.isArray(raw.data) ? raw.data : raw;

  const rawList: any[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.results)
      ? raw.results
      : Array.isArray(raw?.notifications)
        ? raw.notifications
        : Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw?.data)
            ? raw.data
            : Array.isArray(payload?.results)
              ? payload.results
              : Array.isArray(payload?.notifications)
                ? payload.notifications
                : Array.isArray(payload?.items)
                  ? payload.items
                  : [];

  const items = rawList.map(toNotificationItem);

  const rawUnread =
    raw?.unread_count ??
    raw?.unreadCount ??
    raw?.unread ??
    payload?.unread_count ??
    payload?.unreadCount ??
    payload?.unread;

  const unreadCount =
    typeof rawUnread === "number" && Number.isFinite(rawUnread)
      ? rawUnread
      : items.filter((item) => !item.is_read).length;

  return { items, unreadCount };
}

function normalizeApprovalInbox(raw: any): ApprovalRequestItem[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.results)
      ? raw.results
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
  return list.map((item: any) => ({
    id: Number(item?.id),
    workflow: Number(item?.workflow ?? 0),
    workflow_name: item?.workflow_name || "Approval Workflow",
    event_code: item?.event_code || "",
    content_type: Number(item?.content_type ?? 0),
    content_type_label: item?.content_type_label || "",
    object_id: String(item?.object_id ?? ""),
    status: String(item?.status || "PENDING").toUpperCase(),
    current_step: Number(item?.current_step ?? 1),
    secure_token: String(item?.secure_token ?? ""),
    requested_by:
      item?.requested_by !== undefined && item?.requested_by !== null
        ? Number(item.requested_by)
        : null,
    extra_data:
      item?.extra_data && typeof item.extra_data === "object"
        ? item.extra_data
        : {},
    created_at: String(item?.created_at ?? ""),
    updated_at: String(item?.updated_at ?? ""),
    history: Array.isArray(item?.history) ? item.history : [],
  }));
}

const APPROVAL_RECORD_CRUD_MAP: Record<string, string> = {
  activationqueuerequest: "superadmin/ActivationQueueRequestCRUD/",
  purchaseactivation: "superadmin/PurchaseActivationCRUD/",
  purchasepaymenttransaction: "superadmin/PurchasePaymentTransactionCRUD/",
  activationrecord: "superadmin/ActivationRecordCRUD/",
  purchaseinvoice: "superadmin/PurchaseInvoiceCRUD/",
  plan: "superadmin/planCRUD/",
  productmaster: "superadmin/ProductMasterCRUD/",
  account: "superadmin/AccountCRUD/",
  licensemaster: "superadmin/LicenseMasterCRUD/",
  addonpricing: "superadmin/AddonPricingCRUD/",
  addonpricetemplate: "superadmin/AddonPriceTemplateCRUD/",
  addondiscountcoupon: "superadmin/AddonDiscountCouponCRUD/",
  addontieredpricing: "superadmin/AddonTieredPricingCRUD/",
  addonpricehistory: "superadmin/AddonPriceHistoryCRUD/",
  addoncategory: "superadmin/AddonCategoryCRUD/",
  productcategory: "superadmin/ProductCategoryCRUD/",
};

export function resolveApprovalRecordCrudPath(
  contentTypeLabel?: string,
): string | null {
  if (!contentTypeLabel) return null;
  const modelKey = contentTypeLabel.split(".").pop()?.trim().toLowerCase() || "";
  return APPROVAL_RECORD_CRUD_MAP[modelKey] ?? null;
}

function extractListPayload(raw: any): any[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.results)) return raw.data.results;
  return [];
}

function normalizeNotificationEvents(raw: any): NotificationEventItem[] {
  return extractListPayload(raw).map((item: any) => ({
    id: Number(item?.id ?? 0),
    event_code: String(item?.event_code ?? ""),
    event_name: String(item?.event_name ?? item?.event_code ?? ""),
    app_name: String(item?.app_name ?? ""),
    model_name: String(item?.model_name ?? ""),
    is_active: Boolean(item?.is_active ?? true),
    created_at: item?.created_at,
    updated_at: item?.updated_at,
  }));
}

function normalizeNotificationWorkflows(raw: any): NotificationWorkflowItem[] {
  return extractListPayload(raw).map((item: any) => ({
    id: Number(item?.id ?? 0),
    event: Number(item?.event ?? 0),
    event_code: item?.event_code,
    event_name: item?.event_name,
    workflow_name: String(item?.workflow_name ?? ""),
    workflow_type: String(item?.workflow_type ?? "NOTIFICATION"),
    priority: Number(item?.priority ?? 1),
    is_active: Boolean(item?.is_active ?? true),
    created_at: item?.created_at,
    updated_at: item?.updated_at,
    conditions: Array.isArray(item?.conditions) ? item.conditions : undefined,
    recipients: Array.isArray(item?.recipients) ? item.recipients : undefined,
    templates: Array.isArray(item?.templates) ? item.templates : undefined,
  }));
}

export interface PaginatedNotificationEvents {
  count: number;
  next: string | null;
  previous: string | null;
  results: NotificationEventItem[];
}

export interface PaginatedNotificationTemplates {
  count: number;
  next: string | null;
  previous: string | null;
  results: NotificationTemplateApiItem[];
}

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotificationEvents: builder.query<NotificationEventItem[], void>({
      query: () => ({
        url: notificationEndpoint("events/"),
        method: "GET",
      }),
      transformResponse: (res: unknown) => normalizeNotificationEvents(res),
      providesTags: ["NotificationEvents"],
    }),

    getNotificationEventsPage: builder.query<
      PaginatedNotificationEvents,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: notificationEndpoint("events/"),
        method: "GET",
        params: {
          page: params?.page ?? 1,
          page_size: params?.page_size ?? 10,
        },
      }),
      transformResponse: (res: any): PaginatedNotificationEvents => {
        const results = normalizeNotificationEvents(res);
        const container = res?.data && !Array.isArray(res.data) ? res.data : res;
        return {
          count: typeof container?.count === "number" ? container.count : results.length,
          next: typeof container?.next === "string" ? container.next : null,
          previous: typeof container?.previous === "string" ? container.previous : null,
          results,
        };
      },
      providesTags: ["NotificationEvents"],
    }),

    getNotificationEventsWithoutPagination: builder.query<NotificationEventItem[], void>({
      query: () => ({
        url: notificationEndpoint("NotificationEventlistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: unknown) => normalizeNotificationEvents(res),
      providesTags: ["NotificationEvents"],
    }),

    getNotificationRecipientUsers: builder.query<Array<{ id: number; label: string }>, void>({
      query: () => ({
        url: "useradmin/CRMUserlist/",
        method: "GET",
      }),
      transformResponse: (res: unknown) =>
        extractListPayload(res)
          .map((u: any) => {
            const id = Number(u?.id ?? u?.user_id ?? 0);
            if (!Number.isFinite(id) || id <= 0) return null;
            const fullName = [u?.first_name, u?.last_name].filter(Boolean).join(" ").trim();
            const label = String(
              fullName || u?.name || u?.username || u?.email || `User #${id}`,
            ).trim();
            return { id, label };
          })
          .filter((x): x is { id: number; label: string } => Boolean(x)),
    }),

    getNotificationRecipientRoles: builder.query<Array<{ id: number; label: string }>, void>({
      query: () => ({
        url: "useradmin/Userrolelist/",
        method: "GET",
      }),
      transformResponse: (res: unknown) =>
        extractListPayload(res)
          .map((r: any) => {
            const id = Number(r?.id ?? r?.role_id ?? 0);
            if (!Number.isFinite(id) || id <= 0) return null;
            const label = String(
              r?.Role_Name || r?.role_name || r?.name || r?.title || `Role #${id}`,
            ).trim();
            return { id, label };
          })
          .filter((x): x is { id: number; label: string } => Boolean(x)),
    }),

    getNotificationRecipientGroups: builder.query<Array<{ id: number; label: string }>, void>({
      query: () => ({
        url: "superadmin/AccessGrouplistwithoutpaginaton/",
        method: "GET",
      }),
      transformResponse: (res: unknown) =>
        extractListPayload(res)
          .map((g: any) => {
            const id = Number(g?.id ?? g?.group_id ?? 0);
            if (!Number.isFinite(id) || id <= 0) return null;
            const label = String(
              g?.Group_Name || g?.group_name || g?.name || g?.title || `Group #${id}`,
            ).trim();
            return { id, label };
          })
          .filter((x): x is { id: number; label: string } => Boolean(x)),
    }),

    createNotificationEvent: builder.mutation<
      NotificationEventItem,
      CreateNotificationEventPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("events/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as NotificationEventItem,
      invalidatesTags: ["NotificationEvents"],
    }),

    updateNotificationEvent: builder.mutation<
      NotificationEventItem,
      { id: number } & Partial<CreateNotificationEventPayload>
    >({
      query: ({ id, ...body }) => ({
        url: notificationEndpoint(`events/${id}/`),
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as NotificationEventItem,
      invalidatesTags: ["NotificationEvents", "NotificationWorkflows"],
    }),

    deleteNotificationEvent: builder.mutation<any, number>({
      query: (id) => ({
        url: notificationEndpoint(`events/${id}/`),
        method: "DELETE",
      }),
      invalidatesTags: ["NotificationEvents", "NotificationWorkflows"],
    }),

    getNotificationWorkflows: builder.query<NotificationWorkflowItem[], void>({
      query: () => ({
        url: notificationEndpoint("workflows/"),
        method: "GET",
      }),
      transformResponse: (res: unknown) => normalizeNotificationWorkflows(res),
      providesTags: ["NotificationWorkflows"],
    }),

    createNotificationWorkflow: builder.mutation<
      NotificationWorkflowItem,
      CreateNotificationWorkflowPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("workflows/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as NotificationWorkflowItem,
      invalidatesTags: ["NotificationWorkflows"],
    }),

    createNotificationCondition: builder.mutation<
      NotificationConditionItem,
      CreateNotificationConditionPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("conditions/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as NotificationConditionItem,
      invalidatesTags: ["NotificationConditions", "NotificationWorkflows"],
    }),

    createNotificationRecipient: builder.mutation<
      WorkflowRecipientItem,
      CreateNotificationRecipientPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("recipients/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as WorkflowRecipientItem,
      invalidatesTags: ["NotificationRecipients", "NotificationWorkflows"],
    }),

    createNotificationTemplate: builder.mutation<
      NotificationTemplateApiItem,
      CreateNotificationTemplatePayload
    >({
      query: (body) => ({
        url: notificationEndpoint("templates/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as NotificationTemplateApiItem,
      invalidatesTags: ["NotificationTemplates", "NotificationWorkflows"],
    }),

    getNotificationTemplates: builder.query<NotificationTemplateApiItem[], void>({
      query: () => ({
        url: notificationEndpoint("templates/"),
        method: "GET",
      }),
      transformResponse: (res: unknown) =>
        extractListPayload(res).map((item: any) => ({
          id: Number(item?.id ?? 0),
          workflow: Number(item?.workflow ?? 0),
          subject: String(item?.subject ?? ""),
          body_template: String(item?.body_template ?? item?.message ?? ""),
          html_enabled: Boolean(item?.html_enabled ?? true),
          created_at: item?.created_at,
          updated_at: item?.updated_at,
        })),
      providesTags: ["NotificationTemplates"],
    }),

    getNotificationTemplatesPage: builder.query<
      PaginatedNotificationTemplates,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: notificationEndpoint("templates/"),
        method: "GET",
        params: {
          page: params?.page ?? 1,
          page_size: params?.page_size ?? 10,
        },
      }),
      transformResponse: (res: any): PaginatedNotificationTemplates => {
        const results = extractListPayload(res).map((item: any) => ({
          id: Number(item?.id ?? 0),
          workflow: Number(item?.workflow ?? 0),
          subject: String(item?.subject ?? ""),
          body_template: String(item?.body_template ?? item?.message ?? ""),
          html_enabled: Boolean(item?.html_enabled ?? true),
          created_at: item?.created_at,
          updated_at: item?.updated_at,
        }));
        const container = res?.data && !Array.isArray(res.data) ? res.data : res;
        return {
          count: typeof container?.count === "number" ? container.count : results.length,
          next: typeof container?.next === "string" ? container.next : null,
          previous: typeof container?.previous === "string" ? container.previous : null,
          results,
        };
      },
      providesTags: ["NotificationTemplates"],
    }),

    saveNotificationWorkflow: builder.mutation<
      any,
      SaveNotificationWorkflowPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("NotificationWorkflowSave/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res?.data ?? res,
      invalidatesTags: [
        "NotificationWorkflows",
        "NotificationTemplates",
        "NotificationConditions",
        "NotificationRecipients",
      ],
    }),

    updateNotificationTemplate: builder.mutation<
      NotificationTemplateApiItem,
      { id: number } & Partial<CreateNotificationTemplatePayload>
    >({
      query: ({ id, ...body }) => ({
        url: notificationEndpoint(`templates/${id}/`),
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as NotificationTemplateApiItem,
      invalidatesTags: ["NotificationTemplates", "NotificationWorkflows"],
    }),

    deleteNotificationTemplate: builder.mutation<any, number>({
      query: (id) => ({
        url: notificationEndpoint(`templates/${id}/`),
        method: "DELETE",
      }),
      invalidatesTags: ["NotificationTemplates", "NotificationWorkflows"],
    }),

    getNotificationFeed: builder.query<
      NotificationFeedData,
      { unread?: boolean } | void
    >({
      query: (params) => ({
        url: notificationEndpoint("feed/"),
        method: "GET",
        params: params?.unread ? { unread: "true" } : undefined,
      }),
      transformResponse: (res: unknown) => normalizeNotificationFeed(res),
      providesTags: ["Notifications"],
    }),

    markNotificationRead: builder.mutation<any, number>({
      query: (id) => ({
        url: notificationEndpoint(`feed/${id}/read/`),
        method: "PATCH",
      }),
      invalidatesTags: ["Notifications"],
    }),

    markAllNotificationsRead: builder.mutation<any, void>({
      query: () => ({
        url: notificationEndpoint("feed/mark-all-read/"),
        method: "POST",
      }),
      invalidatesTags: ["Notifications"],
    }),

    getApprovalInbox: builder.query<
      ApprovalRequestItem[],
      ApprovalInboxParams | void
    >({
      query: (params) => {
        const qs: Record<string, string> = {};
        if (params?.status) qs.status = params.status;
        if (params?.event_code) qs.event_code = params.event_code;
        if (params?.scope === "all") qs.scope = "all";
        return {
          url: notificationEndpoint("approvals/"),
          method: "GET",
          params: Object.keys(qs).length > 0 ? qs : undefined,
        };
      },
      transformResponse: (res: unknown) => normalizeApprovalInbox(res),
      providesTags: ["Approvals", "ActivationQueueRequests"],
    }),

    submitApprovalAction: builder.mutation<
      { status: boolean; data: ApprovalRequestItem },
      ApprovalActionPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("approvals/action/"),
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "Approvals",
        "Notifications",
        "ActivationQueueRequests",
        "PurchaseActivations",
      ],
    }),

    submitApprovalSecureAction: builder.mutation<
      { status: boolean; data: ApprovalRequestItem },
      ApprovalSecureActionPayload
    >({
      query: (body) => ({
        url: notificationEndpoint("approvals/secure-action/"),
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "Approvals",
        "Notifications",
        "ActivationQueueRequests",
        "PurchaseActivations",
      ],
    }),

    getNotificationWorkflowById: builder.query<
      NotificationWorkflowDetail,
      number
    >({
      query: (workflowId) => ({
        url: notificationEndpoint(`workflows/${workflowId}/`),
        method: "GET",
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as NotificationWorkflowDetail,
      providesTags: ["Approvals"],
    }),

    getApprovalTargetRecord: builder.query<
      Record<string, any> | null,
      { contentTypeLabel?: string; objectId?: string }
    >({
      query: ({ contentTypeLabel, objectId }) => {
        const crudPath = resolveApprovalRecordCrudPath(contentTypeLabel);
        const host = normalizeApiUrl();
        const tenant = getTenantName();
        return {
          url: `${host}/${tenant}/${crudPath}?id=${encodeURIComponent(String(objectId ?? ""))}`,
          method: "GET",
        };
      },
      transformResponse: (res: any) =>
        res && typeof res === "object" ? (res.data ?? res) : null,
      providesTags: [
        "Approvals",
        "ActivationQueueRequests",
        "PurchaseActivations",
        "PurchaseInvoices",
        "PurchasePaymentTransactions",
        "ActivationRecords",
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetNotificationEventsQuery,
  useGetNotificationEventsPageQuery,
  useGetNotificationEventsWithoutPaginationQuery,
  useGetNotificationRecipientUsersQuery,
  useGetNotificationRecipientRolesQuery,
  useGetNotificationRecipientGroupsQuery,
  useCreateNotificationEventMutation,
  useUpdateNotificationEventMutation,
  useDeleteNotificationEventMutation,
  useGetNotificationWorkflowsQuery,
  useCreateNotificationWorkflowMutation,
  useCreateNotificationConditionMutation,
  useCreateNotificationRecipientMutation,
  useCreateNotificationTemplateMutation,
  useGetNotificationTemplatesQuery,
  useGetNotificationTemplatesPageQuery,
  useSaveNotificationWorkflowMutation,
  useUpdateNotificationTemplateMutation,
  useDeleteNotificationTemplateMutation,
  useGetNotificationFeedQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetApprovalInboxQuery,
  useSubmitApprovalActionMutation,
  useSubmitApprovalSecureActionMutation,
  useGetNotificationWorkflowByIdQuery,
  useGetApprovalTargetRecordQuery,
} = notificationsApi;
