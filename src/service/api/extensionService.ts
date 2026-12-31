import { BASE_URL } from '../apiClient';

async function superAdminFetch<T = any>(path: string, options?: RequestInit): Promise<T> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token') || localStorage.getItem('accesstoken') || localStorage.getItem('access_token')
      : null;
  const headers = new Headers(options?.headers);
  if (options?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && token !== 'null' && token !== 'undefined' && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(`${BASE_URL.replace(/\/+$/, '')}/superadmin/${path}`, {
    ...options,
    headers,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.Status === 'Failed') {
    throw new Error(json?.Message || `Request failed (${res.status})`);
  }
  return json;
}

export interface ExtensionPricingSummary {
  Is_Free?: boolean;
  Currency_Code: string;
  Monthly_Price: number;
  Annual_Price: number;
  Annual_Free_Months: number;
  Offer_Active_Now: boolean;
  Effective_Monthly_Price: number;
  Effective_Annual_Price: number;
  Annual_List_Price: number;
  Annual_Savings: number;
  Tax_Percentage: number;
  Monthly_Tax_Amount: number;
  Monthly_Total_With_Tax: number;
  Annual_Tax_Amount: number;
  Annual_Total_With_Tax: number;
}

export interface ExtensionScreenshotItem {
  title?: string;
  caption?: string;
  image_url: string;
}

export interface SupportedExtensionProduct {
  id: number;
  Product_Name: string;
  Product_Code?: string | null;
}

export interface ProjectExtensionComponentRecord {
  id: number;
  Extension_Id: string;
  Product_Id?: number | null;
  Product_Name?: string | null;
  Product_Ids?: number[];
  Supported_Products?: SupportedExtensionProduct[];
  Project_Code: string;
  Component_Key: string;
  Component_Name: string;
  Category?: string | null;
  Route_Path?: string | null;
  Description?: string | null;
  Publisher_Name?: string | null;
  Icon_Url?: string | null;
  Hero_Banner_Url?: string | null;
  Tagline?: string | null;
  Overview_Content?: string | null;
  Whats_New?: string[] | null;
  Feature_Tags?: string[] | null;
  Screenshots?: ExtensionScreenshotItem[] | null;
  Version?: string | null;
  Verified_Badge_Text?: string | null;
  Support_Email?: string | null;
  Support_Url?: string | null;
  Module_Requirements?: string[] | null;
  Data_Safety_Items?: string[] | null;
  Average_Rating?: number | null;
  Total_Reviews?: number | null;
  Is_Free?: boolean;
  Monthly_Price: string | number;
  Annual_Price: string | number;
  Annual_Free_Months: number;
  Currency_Code: string;
  Tax_Percentage: string | number;
  Has_Offer: boolean;
  Offer_Title?: string | null;
  Offer_Type: 'NONE' | 'PERCENTAGE' | 'FLAT' | 'FREE_MONTHS';
  Offer_Discount_Percentage: string | number;
  Offer_Discount_Amount: string | number;
  Offer_Valid_From?: string | null;
  Offer_Valid_Until?: string | null;
  Is_Active: boolean;
  Created_Date?: string;
  Updated_Date?: string;
  Pricing_Summary?: ExtensionPricingSummary;
}

export interface ExtensionPurchaseTimelineItem {
  step: string;
  status: 'completed' | 'pending' | 'failed';
  timestamp: string;
  actor?: string;
  reason?: string;
}

export interface ExtensionPurchaseRequestItemRecord {
  id: number;
  Extension_Id?: string | null;
  Project_Code: string;
  Component_Key: string;
  Component_Name: string;
  Billing_Cycle: 'MONTHLY' | 'ANNUAL';
  Base_Amount: string | number;
  Discount_Amount: string | number;
  Tax_Percentage: string | number;
  Tax_Amount: string | number;
  Total_Amount: string | number;
  Currency_Code: string;
  Offer_Title?: string | null;
}

export interface ExtensionInvoiceRecord {
  id: number;
  Invoice_No: string;
  Purchase_Request_Id: number;
  Customer_Id?: number | null;
  Customer_Name?: string | null;
  Project_Code: string;
  Component_Key: string;
  Component_Name: string;
  Tenant_Slug?: string | null;
  Organization_Id?: string | null;
  Organization_Name?: string | null;
  Admin_Name?: string | null;
  Admin_Email?: string | null;
  Billing_Cycle: string;
  Invoice_Date: string;
  Due_Date?: string | null;
  Base_Amount: string | number;
  Discount_Amount: string | number;
  Tax_Percentage: string | number;
  Tax_Amount: string | number;
  Total_Amount: string | number;
  Currency_Code: string;
  Status: 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  Payment_Link?: string | null;
  Sent_Date?: string | null;
  Sent_To?: string | null;
  Notes?: string | null;
  Items?: ExtensionPurchaseRequestItemRecord[];
  Created_Date?: string;
}

export interface ExtensionActivationRecord {
  id: number;
  Activation_Id: string;
  Purchase_Request_Id: number;
  Invoice_Id?: number | null;
  Invoice_No?: string | null;
  Transaction_Id?: string | null;
  Customer_Id?: number | null;
  Customer_Name?: string | null;
  Project_Code: string;
  Component_Key: string;
  Component_Name: string;
  Tenant_Slug?: string | null;
  Organization_Id?: string | null;
  Billing_Cycle: string;
  Plan_Start_Date: string;
  Plan_End_Date?: string | null;
  Activation_Status: 'ACTIVATED' | 'SUSPENDED' | 'EXPIRED';
  Activated_Date?: string | null;
  Is_Active: boolean;
}

export interface ExtensionPurchaseRequestRecord {
  id: number;
  Purchase_Request_Id: string;
  Extension_Id?: string | null;
  Customer_Id?: number | null;
  Customer_Name?: string | null;
  Project_Code: string;
  Component_Id?: number | null;
  Component_Key: string;
  Component_Name: string;
  Tenant_Slug?: string | null;
  Organization_Id?: string | null;
  Organization_Name?: string | null;
  Admin_User_Id?: string | null;
  Admin_Name?: string | null;
  Admin_Email?: string | null;
  Admin_Username?: string | null;
  Billing_Cycle: 'MONTHLY' | 'ANNUAL';
  Base_Amount: string | number;
  Discount_Amount: string | number;
  Tax_Percentage: string | number;
  Tax_Amount: string | number;
  Total_Amount: string | number;
  Currency_Code: string;
  Offer_Title?: string | null;
  Request_Status: 'REQUESTED' | 'INVOICE_GENERATED' | 'PAID' | 'ACTIVATED' | 'REJECTED' | 'CANCELLED';
  Payment_Status: 'PENDING' | 'PAID' | 'FAILED';
  Activation_Status: 'PENDING' | 'ACTIVATED' | 'SUSPENDED';
  Invoice_No?: string | null;
  Invoice_Generated_Date?: string | null;
  Invoice_Due_Date?: string | null;
  Invoice_Notes?: string | null;
  Payment_Method?: string | null;
  Payment_Ref_No?: string | null;
  Payment_Date?: string | null;
  Plan_Start_Date?: string | null;
  Plan_End_Date?: string | null;
  Activated_Date?: string | null;
  Timeline?: ExtensionPurchaseTimelineItem[];
  Notes?: string | null;
  Items?: ExtensionPurchaseRequestItemRecord[];
  Invoice_Details?: ExtensionInvoiceRecord | null;
  Activations_List?: ExtensionActivationRecord[];
  Created_Date?: string;
  Updated_Date?: string;
}

export interface ExtensionPurchaseKPIData {
  total_requests: number;
  requested_count: number;
  invoice_generated_count: number;
  paid_count: number;
  activated_count: number;
  total_revenue: number;
}

function toQuery(params?: Record<string, string | boolean | number | undefined | null>): string {
  if (!params) return '';
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function listProjectExtensions(params?: {
  Project_Code?: string;
  Product_Id?: number | string;
  Is_Active?: boolean;
  Has_Offer?: boolean;
  search?: string;
}): Promise<ProjectExtensionComponentRecord[]> {
  const res = await superAdminFetch<{ Status: string; Data: ProjectExtensionComponentRecord[] }>(
    `ProjectExtensionComponentList/${toQuery(params)}`
  );
  return res?.Data || [];
}

export async function saveProjectExtension(
  payload: Partial<ProjectExtensionComponentRecord> & { Upsert?: boolean }
): Promise<ProjectExtensionComponentRecord> {
  const res = await superAdminFetch<{ Status: string; Data: ProjectExtensionComponentRecord }>(
    'ProjectExtensionComponentCRUD/',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.Data;
}

export async function updateProjectExtension(
  payload: Partial<ProjectExtensionComponentRecord>
): Promise<ProjectExtensionComponentRecord> {
  const res = await superAdminFetch<{ Status: string; Data: ProjectExtensionComponentRecord }>(
    'ProjectExtensionComponentCRUD/',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.Data;
}

export async function deleteProjectExtension(extensionId: string): Promise<void> {
  await superAdminFetch(`ProjectExtensionComponentCRUD/?Extension_Id=${encodeURIComponent(extensionId)}`, {
    method: 'DELETE',
  });
}

export interface ProductTaxOption {
  mapping_id: number;
  mapping_name: string;
  rule_id: number;
  rule_name: string;
  calculation_method: string;
  tax_id: number;
  tax_name: string;
  tax_code: string;
  tax_type: string;
  rate_id: number;
  rate: number;
  status: string;
  effective_from?: string | null;
  effective_to?: string | null;
}

export async function getProductTaxOptions(productId: number | string): Promise<ProductTaxOption[]> {
  const res = await superAdminFetch<{ Status: string; Tax_Options: ProductTaxOption[] }>(
    `ProductTaxOptions/${toQuery({ Product_Id: productId })}`
  );
  return res?.Tax_Options || [];
}

export interface ExtensionPriceHistoryRecord {
  id: number;
  Extension_Id: string;
  Component_Key: string;
  Component_Name: string;
  Product_Name?: string | null;
  Category?: string | null;
  Currency_Code: string;
  Old_Monthly_Price: number;
  New_Monthly_Price: number;
  Old_Annual_Price: number;
  New_Annual_Price: number;
  Old_Free_Months: number;
  New_Free_Months: number;
  Reason: string;
  Changed_By_Name: string;
  Effective_Date?: string | null;
  Change_Date?: string | null;
}

export interface ExtensionPriceHistoryKPI {
  total_changes: number;
  price_increases: number;
  price_decreases: number;
  last_change_date?: string | null;
}

export async function listExtensionPriceHistory(params?: {
  Extension_Id?: string;
  Product_Id?: number | string;
  From_Date?: string;
  To_Date?: string;
}): Promise<{ KPI: ExtensionPriceHistoryKPI; Data: ExtensionPriceHistoryRecord[] }> {
  const res = await superAdminFetch<{
    Status: string;
    KPI: ExtensionPriceHistoryKPI;
    Data: ExtensionPriceHistoryRecord[];
  }>(`ExtensionPriceHistoryList/${toQuery(params)}`);
  return {
    KPI: res?.KPI || {
      total_changes: 0,
      price_increases: 0,
      price_decreases: 0,
      last_change_date: null,
    },
    Data: res?.Data || [],
  };
}

export async function logExtensionPriceChange(payload: {
  Extension_Id: string;
  New_Monthly_Price?: number;
  New_Annual_Price?: number;
  New_Free_Months?: number;
  Reason?: string;
  Effective_Date?: string;
}): Promise<void> {
  await superAdminFetch('ExtensionPriceHistoryList/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listExtensionPurchases(params?: {
  Customer_Id?: string | number;
  Project_Code?: string;
  Request_Status?: string;
  Payment_Status?: string;
  Activation_Status?: string;
  Tenant_Slug?: string;
  search?: string;
}): Promise<ExtensionPurchaseRequestRecord[]> {
  const res = await superAdminFetch<{ Status: string; Data: ExtensionPurchaseRequestRecord[] }>(
    `ExtensionPurchaseRequestCRUD/${toQuery(params)}`
  );
  return res?.Data || [];
}

export async function getExtensionPurchaseKPI(projectCode?: string): Promise<ExtensionPurchaseKPIData> {
  const res = await superAdminFetch<{ Status: string; Data: ExtensionPurchaseKPIData }>(
    `ExtensionPurchaseKPI/${toQuery({ Project_Code: projectCode })}`
  );
  return res.Data;
}

export async function createExtensionPurchaseRequest(payload: {
  Customer_Id?: string | number;
  Customer_Name?: string;
  Project_Code: string;
  Component_Key?: string;
  Component_Keys?: string[];
  Items?: Array<{ Component_Key: string; Extension_Id?: string; Billing_Cycle?: 'MONTHLY' | 'ANNUAL' }>;
  Tenant_Slug?: string;
  Organization_Id?: string;
  Organization_Name?: string;
  Admin_Name?: string;
  Admin_Email?: string;
  Admin_Username?: string;
  Billing_Cycle: 'MONTHLY' | 'ANNUAL';
  Notes?: string;
}): Promise<ExtensionPurchaseRequestRecord> {
  const res = await superAdminFetch<{ Status: string; Data: ExtensionPurchaseRequestRecord }>(
    'ExtensionPurchaseRequestCRUD/',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.Data;
}

export async function listExtensionInvoices(params?: {
  Project_Code?: string;
  Tenant_Slug?: string;
  Organization_Id?: string;
  Customer_Id?: string | number;
  Status?: string;
  search?: string;
}): Promise<ExtensionInvoiceRecord[]> {
  const res = await superAdminFetch<{ Status: string; Data: ExtensionInvoiceRecord[] }>(
    `ExtensionInvoiceList/${toQuery(params)}`
  );
  return res?.Data || [];
}

export async function listExtensionActivations(params?: {
  Project_Code?: string;
  Tenant_Slug?: string;
  Organization_Id?: string;
  Customer_Id?: string | number;
  Activation_Status?: string;
  search?: string;
}): Promise<ExtensionActivationRecord[]> {
  const res = await superAdminFetch<{ Status: string; Data: ExtensionActivationRecord[] }>(
    `ExtensionActivationList/${toQuery(params)}`
  );
  return res?.Data || [];
}

export async function performExtensionPurchaseAction(payload: {
  Purchase_Request_Id: string;
  action: 'generate_invoice' | 'send_invoice_email' | 'mark_paid' | 'activate' | 'link_tenant' | 'reject' | 'suspend';
  Invoice_Notes?: string;
  send_email?: boolean;
  to_email?: string;
  Payment_Method?: string;
  Payment_Ref_No?: string;
  Tenant_Slug?: string;
  Organization_Id?: string;
  auto_activate?: boolean;
  force?: boolean;
  reason?: string;
}): Promise<{ Message: string; Data: ExtensionPurchaseRequestRecord }> {
  return superAdminFetch<{ Status: string; Message: string; Data: ExtensionPurchaseRequestRecord }>(
    'ExtensionPurchaseRequestAction/',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export interface ExtensionReviewRecord {
  id: number;
  Review_Id: string;
  Project_Code: string;
  Component_Key: string;
  Component_Name?: string;
  Tenant_Slug?: string | null;
  Organization_Id?: string | null;
  Reviewer_Name: string;
  Reviewer_Email?: string | null;
  Rating: number;
  Review_Text?: string | null;
  Device_Type: 'desktop' | 'tablet' | 'phone';
  Helpful_Yes: number;
  Helpful_No: number;
  Is_Verified_Purchase: boolean;
  Created_Date: string;
}

export interface ExtensionReviewListResponse {
  Status: string;
  Count: number;
  Rating_Summary: {
    average_rating: number;
    total_reviews: number;
    breakdown: Record<'5' | '4' | '3' | '2' | '1', number>;
  };
  Data: ExtensionReviewRecord[];
}

export async function uploadExtensionMedia(
  file: File,
  role: 'icon' | 'banner' | 'screenshot' | 'media' = 'media'
): Promise<string> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token') || localStorage.getItem('accesstoken') || localStorage.getItem('access_token')
      : null;
  const baseApiUrl = BASE_URL.replace(/\/+$/, '');
  const authHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token && token !== 'null' && token !== 'undefined') {
    authHeaders['Authorization'] = `Bearer ${token}`;
  }

  // Step 1: Request Cloudflare R2 presigned PUT URL
  const initRes = await fetch(`${baseApiUrl}/superadmin/ExtensionMediaUpload/`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      File_Name: file.name,
      File_Size: file.size,
      Media_Role: role,
    }),
  });
  const initJson = await initRes.json().catch(() => ({}));
  if (!initRes.ok || initJson?.Status === 'Failed' || !initJson?.Upload_URL || !initJson?.Key) {
    throw new Error(initJson?.Message || `Upload initialization failed (${initRes.status})`);
  }

  // Step 2: PUT file directly to Cloudflare R2
  const putRes = await fetch(initJson.Upload_URL, {
    method: initJson.Upload_Method || 'PUT',
    headers: initJson.Upload_Headers || { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!putRes.ok) {
    throw new Error(`Direct R2 upload failed (${putRes.status})`);
  }

  // Step 3: Verify upload with backend and retrieve signed R2 URL
  const finishRes = await fetch(`${baseApiUrl}/superadmin/ExtensionMediaDirectUploadFinish/`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ Key: initJson.Key }),
  });
  const finishJson = await finishRes.json().catch(() => ({}));
  if (!finishRes.ok || finishJson?.Status === 'Failed' || !finishJson?.url) {
    throw new Error(finishJson?.Message || `Upload verification failed (${finishRes.status})`);
  }
  return finishJson.url;
}

export async function listExtensionReviews(params?: {
  Project_Code?: string;
  Component_Key?: string;
  Tenant_Slug?: string;
  Rating?: string | number;
}): Promise<ExtensionReviewListResponse> {
  return superAdminFetch<ExtensionReviewListResponse>(
    `ExtensionReviewCRUD/${toQuery(params)}`
  );
}

export async function deleteExtensionReview(id: number): Promise<void> {
  await superAdminFetch(`ExtensionReviewCRUD/?id=${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  });
}

export interface CurrencyOptionRecord {
  id: number;
  Currency_Id?: string;
  Currency_Name: string;
  Currency_Code: string;
  Symbol?: string | null;
  Status?: string | null;
  Is_Active?: boolean;
  Is_Deleted?: boolean;
}

export async function listCurrenciesWithoutPagination(): Promise<CurrencyOptionRecord[]> {
  const res = await superAdminFetch<
    CurrencyOptionRecord[] | { results?: CurrencyOptionRecord[]; data?: CurrencyOptionRecord[]; Data?: CurrencyOptionRecord[] }
  >('Currencylistwithoutpaginaton/');
  const list = Array.isArray(res)
    ? res
    : Array.isArray(res?.results)
      ? res.results
      : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.Data)
          ? res.Data
          : [];
  return list.filter((c) => c.Is_Deleted !== true && c.Is_Active !== false);
}

export interface ExtensionCustomerAccountRecord {
  id: number;
  Account_Id?: string | null;
  Organization_Name?: string | null;
  Contact_Name?: string | null;
  Mail?: string | null;
  Phone_Number?: string | null;
  Product_Id?: number | { id: number; Product_Name?: string } | null;
  Primary_Product?: string | null;
}

export interface ExtensionTenantRecord {
  id: number;
  tenant_code?: string | null;
  tenant_name?: string | null;
  subdomain?: string | null;
  product?: number | null;
  product_name?: string | null;
  primary_contact_name?: string | null;
  primary_contact_email?: string | null;
  primary_contact_phone?: string | null;
  status?: string | null;
}

export async function listAccountsForExtensionPurchase(): Promise<ExtensionCustomerAccountRecord[]> {
  const res = await superAdminFetch<
    ExtensionCustomerAccountRecord[] | { results?: ExtensionCustomerAccountRecord[]; data?: ExtensionCustomerAccountRecord[] }
  >('AccountAdditional/?Is_Deleted=False');
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export async function listCustomerTenantsForExtension(
  customerId: number | string
): Promise<ExtensionTenantRecord[]> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token') || localStorage.getItem('accesstoken') || localStorage.getItem('access_token')
      : null;
  const headers = new Headers();
  if (token && token !== 'null' && token !== 'undefined') {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(
    `${BASE_URL.replace(/\/+$/, '')}/tenant-management/customers/${encodeURIComponent(String(customerId))}/tenants/`,
    { method: 'GET', headers }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.message || `Failed to load customer tenants (${res.status})`);
  }
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.results)) return json.results;
  return [];
}
