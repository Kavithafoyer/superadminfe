import { baseApi } from "../baseApi";
import { downloadSuperAdminExportCsv } from "./exportCsvHelper";
import type {
  TaxMasterRef,
  TaxRateRecord,
  TaxRuleRecord,
  TaxMappingRecord,
  TaxExemptionRecord,
} from "@/components/settings-master/taxMastersTypes";

import { fetchFromApi } from "../apiClient";

export interface TaxDropdownProduct {
  id: string;
  name: string;
}

export interface TaxDropdownPlan {
  id: string;
  name: string;
  productId?: string;
}

export interface TaxDropdownAddon {
  id: string;
  name: string;
}

export interface TaxDropdownStorage {
  id: string;
  name: string;
}

export interface TaxDropdownAccount {
  id: string;
  name: string;
  country?: string;
}

export interface TaxInvoiceRow {
  id: string;
  invoiceNumber: string;
  customerName: string;
  transactionType: string;
  taxName: string;
  taxRate: number;
  taxableAmount: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  invoiceDate: string;
  country: string;
  status: string;
  taxCode?: string;
  calculationMethod?: string;
  totalAmount?: number;
  createdDate: string;
}

export interface UnmappedTaxItem {
  id: string;
  type: "Product" | "Plan";
  name: string;
  code: string;
  productId: string;
  productName: string;
}

export interface TaxRateKpi {
  total: number;
  published: number;
  draft: number;
  expiring: number;
  inactive: number;
}

export interface TaxRuleKpi {
  total: number;
  active: number;
  draft: number;
  product: number;
  service: number;
}

export interface TaxMappingKpi {
  total: number;
  product_mappings: number;
  plan_mappings: number;
  active_mappings: number;
  unmapped: number;
}

export interface TaxExemptionKpi {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  expiring: number;
}

function extractList(res: any): any[] {
  const raw = res?.results ?? res?.data ?? res;
  return Array.isArray(raw) ? raw : [];
}

export async function fetchTaxDropdownProducts(): Promise<
  TaxDropdownProduct[]
> {
  try {
    const res = await fetchFromApi("superadmin/ProductDropdownAPI/");
    return extractList(res)
      .map((item: any) => ({
        id: String(item.id ?? item.Product_Id ?? ""),
        name: String(item.name ?? item.Product_Name ?? "Unnamed Product"),
      }))
      .filter((p) => p.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownPlans(): Promise<TaxDropdownPlan[]> {
  try {
    const res = await fetchFromApi("superadmin/planCRUD/");
    return extractList(res)
      .map((item: any) => ({
        id: String(item.id ?? item.Plan_Id ?? ""),
        name: String(
          item.Plan_Name ?? item.name ?? item.planname ?? "Unnamed Plan",
        ),
        productId:
          item.Product_Id !== undefined && item.Product_Id !== null
            ? String(
                typeof item.Product_Id === "object"
                  ? item.Product_Id.id
                  : item.Product_Id,
              )
            : item.Product !== undefined && item.Product !== null
              ? String(
                  typeof item.Product === "object"
                    ? item.Product.id
                    : item.Product,
                )
              : undefined,
      }))
      .filter((p) => p.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownAddons(): Promise<TaxDropdownAddon[]> {
  try {
    const res = await fetchFromApi("superadmin/AddonListAPI/");
    return extractList(res)
      .map((item: any) => ({
        id: String(item.id ?? item.AddonMaster_Id ?? ""),
        name: String(
          item.addon_name ?? item.Addon_Name ?? item.name ?? "Unnamed Add-on",
        ),
      }))
      .filter((a) => a.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownStorage(): Promise<TaxDropdownStorage[]> {
  try {
    const res = await fetchFromApi("superadmin/storagemasterlist/");
    return extractList(res)
      .map((item: any) => ({
        id: String(item.id ?? item.Storage_Id ?? ""),
        name: String(
          item.Storage_Name ??
            item.Size_Label ??
            item.name ??
            `Storage ${item.id ?? ""}`,
        ),
      }))
      .filter((s) => s.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownAccounts(): Promise<
  TaxDropdownAccount[]
> {
  try {
    const res = await fetchFromApi(
      "superadmin/AccountFullList/?Is_Deleted=False",
    );
    return extractList(res)
      .map((item: any) => ({
        id: String(item.id ?? item.Account_Id ?? ""),
        name: String(
          item.Organization_Name ??
            item.Account_Name ??
            item.Customer_Name ??
            item.name ??
            "Unnamed Account",
        ),
        country: item.Country ? String(item.Country) : undefined,
      }))
      .filter((a) => a.id);
  } catch {
    return [];
  }
}

export interface TaxRows {
  TaxMaster: TaxMasterRef & { category: string; description: string };
  TaxRate: TaxRateRecord;
  TaxRule: TaxRuleRecord;
  TaxMapping: TaxMappingRecord;
  TaxExemption: TaxExemptionRecord;
  InvoiceTaxDetail: TaxInvoiceRow;
}
export type TaxResource = keyof TaxRows;
export type Criteria = Record<string, string | number>;
type Raw = Record<string, unknown>;
const fields: Record<TaxResource, string> = {
  TaxMaster: "name code type rate country applies category active description",
  TaxRate:
    "taxMasterId rate effectiveFrom effectiveTo version changeReason status",
  TaxRule:
    "ruleName ruleCode taxMasterId transactionType applicability calculationMethod priority effectiveFrom effectiveTo conditions status",
  TaxMapping:
    "mappingName mappingType productId productName planId planName addonId addonName storageId storageName serviceName taxRuleId effectiveFrom effectiveTo status",
  TaxExemption:
    "accountId accountName taxMasterId exemptionType exemptionPercentage certificateNumber certificateFileName validFrom validTo description approvalStatus",
  InvoiceTaxDetail:
    "invoiceNumber customerName transactionType taxName taxRate taxableAmount taxAmount cgstAmount sgstAmount igstAmount invoiceDate country status",
};
const aliases: Record<string, string> = {
  name: "Tax_Name",
  code: "Tax_Code",
  type: "Tax_Type",
  rate: "Tax_Rate",
  applies: "Applicability",
  category: "Tax_Category",
  active: "Is_Active",
  cgstAmount: "CGST_Amount",
  sgstAmount: "SGST_Amount",
  igstAmount: "IGST_Amount",
};
const resourceAliases: Partial<Record<TaxResource, Record<string, string>>> = {
  TaxRate: {
    taxMasterId: "Tax_Id",
    rate: "Rate",
  },
  TaxRule: {
    taxMasterId: "Tax_Id",
  },
  TaxMapping: {
    taxRuleId: "TaxRule_Id",
    productId: "Product_Id",
    planId: "Plan_Id",
  },
  TaxExemption: {
    taxMasterId: "Tax_Id",
    accountId: "Customer_Id",
    description: "Reason",
    certificateFileName: "Certificate_Document",
  },
};
function column(key: string, resource?: TaxResource) {
  return (
    (resource ? resourceAliases[resource]?.[key] : undefined) ??
    aliases[key] ??
    key.replace(/[A-Z]/g, (c) => "_" + c).replace(/^./, (c) => c.toUpperCase())
  );
}
const normalize = (key: string) => key.replaceAll("_", "").toLowerCase();

export function decodeTax<R extends TaxResource>(
  resource: R,
  raw: Raw,
): TaxRows[R] {
  const data = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [normalize(k), v]),
  );
  const id = data.id ?? data[normalize(resource) + "id"];
  if (id == null || id === "") throw new Error("Missing tax record ID");
  const row: Raw = { id: String(id) };
  for (const key of fields[resource].split(" ")) {
    let value =
      data[normalize(column(key, resource))] ??
      (aliases[key] ? data[normalize(aliases[key])] : undefined) ??
      data[normalize(key)];
    if (key === "active")
      value = ["true", "active", "1"].includes(
        String(value ?? data.status).toLowerCase(),
      );
    else if (key === "conditions") {
      if (typeof value === "string" && value) value = JSON.parse(value);
      if (!Array.isArray(value)) value = [];
    } else if (
      key === "priority" ||
      key === "taxRate" ||
      key.endsWith("Amount")
    ) {
      value = Number(value ?? 0);
      if (!Number.isFinite(value))
        throw new Error("Invalid tax amount or priority");
    } else {
      if (key.endsWith("Id") && typeof value === "object" && value)
        value = (value as Raw).id;
      value = String(value ?? "");
    }
    row[key] = value;
  }
  return row as unknown as TaxRows[R];
}

export function encodeTax(resource: TaxResource, record: object) {
  const values: Raw = {};
  for (const key of fields[resource].split(" ")) {
    if (!(key in record)) continue;
    let value = (record as Raw)[key];
    if (value === "" && /Id$|To$/.test(key)) {
      value = null;
    } else if (resource === "TaxRate" && key === "version") {
      const parsed = Number.parseInt(
        String(value ?? "")
          .replace(/^v/i, "")
          .trim(),
        10,
      );
      value = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    } else if (
      ["taxMasterId", "taxRuleId", "accountId", "productId", "planId"].includes(
        key,
      ) &&
      value != null &&
      value !== ""
    ) {
      const num = Number(value);
      value = Number.isFinite(num) ? num : value;
    }
    values[column(key, resource)] = value;
  }
  return values;
}

export function taxPage(resource: TaxResource, response: Raw | Raw[]) {
  const data = ("data" in response ? response.data : response) as Raw | Raw[];
  const rows = Array.isArray(data) ? data : data.results;
  if (!Array.isArray(rows)) throw new Error("Unexpected tax list response");
  return {
    rows: rows.map((row) => decodeTax(resource, row)),
    count: Number(
      ("count" in data && data.count != null
        ? data.count
        : (response as Raw).count) ?? rows.length,
    ),
  };
}

export function taxRequest(
  resource: TaxResource,
  params: Criteria,
  all = false,
) {
  const filter = Object.keys(params).some(
    (key) => !["page", "page_size", "search"].includes(key),
  );
  const action = all
    ? "listwithoutpaginaton"
    : filter
      ? "Filter"
      : params.search
        ? "Search"
        : "ListwithPagination";
  const url = "superadmin/" + resource + action + "/";
  return filter && !all
    ? { url, method: "POST", body: params }
    : { url, params };
}

export interface TaxMasterKpi {
  tax_types: number;
  tax_rates: number;
  tax_rules: number;
  tax_mappings: number;
  tax_exemptions: number;
}

export interface TaxMasterLookups {
  tax_types: string[];
  applicabilities: string[];
  categories: string[];
  exemption_approval_statuses: string[];
}

const api = baseApi
  .enhanceEndpoints({ addTagTypes: ["TaxRecords"] })
  .injectEndpoints({
    endpoints: (builder) => ({
      taxList: builder.query<
        ReturnType<typeof taxPage>,
        { resource: TaxResource; params: Criteria; all?: boolean }
      >({
        query: ({ resource, params, all }) => taxRequest(resource, params, all),
        transformResponse: (res: Raw | Raw[], _, { resource }) =>
          taxPage(resource, res),
        providesTags: ["TaxRecords"],
      }),
      taxDetail: builder.query<
        TaxRows[TaxResource],
        { resource: TaxResource; id: string }
      >({
        query: ({ resource, id }) => ({
          url: "superadmin/" + resource + "CRUD/",
          params: { id },
        }),
        transformResponse: (res: Raw, _, { resource }) =>
          decodeTax(resource, (res.data ?? res) as Raw),
        providesTags: ["TaxRecords"],
      }),
      writeTax: builder.mutation<
        unknown,
        | { resource: TaxResource; id?: string; values: Raw }
        | { resource: TaxResource; id: string; remove: true }
      >({
        query: (arg) => {
          const url = "superadmin/" + arg.resource + "CRUD/";
          if ("remove" in arg)
            return { url, method: "DELETE", params: { id: arg.id } };
          return {
            url,
            method: arg.id ? "PATCH" : "POST",
            body: { ...arg.values, id: arg.id },
          };
        },
        invalidatesTags: (_, error) => (error ? [] : ["TaxRecords"]),
      }),
      taxSummary: builder.query<Raw, Criteria>({
        query: (params) => ({ url: "superadmin/TaxReportSummary/", params }),
        transformResponse: (res: Raw) => (res.data ?? res) as Raw,
        providesTags: ["TaxRecords"],
      }),
      taxMasterKpi: builder.query<TaxMasterKpi, void>({
        query: () => "superadmin/TaxMasterKPI/",
        transformResponse: (res: TaxMasterKpi | { data: TaxMasterKpi }) =>
          "data" in res ? res.data : res,
        providesTags: ["TaxRecords"],
      }),
      taxMasterLookups: builder.query<TaxMasterLookups, void>({
        query: () => "superadmin/TaxMasterLookups/",
        transformResponse: (
          res: TaxMasterLookups | { data: TaxMasterLookups },
        ) => {
          const data = "data" in res ? res.data : res;
          return {
            tax_types: Array.isArray(data?.tax_types) ? data.tax_types : [],
            applicabilities: Array.isArray(data?.applicabilities)
              ? data.applicabilities
              : [],
            categories: Array.isArray(data?.categories) ? data.categories : [],
            exemption_approval_statuses: Array.isArray(
              data?.exemption_approval_statuses,
            )
              ? data.exemption_approval_statuses
              : [],
          };
        },
        providesTags: ["TaxRecords"],
      }),
      taxRateKpi: builder.query<TaxRateKpi, void>({
        query: () => "superadmin/TaxRateKPI/",
        transformResponse: (res: TaxRateKpi | { data: TaxRateKpi }) =>
          "data" in res ? res.data : res,
        providesTags: ["TaxRecords"],
      }),
      taxRuleKpi: builder.query<TaxRuleKpi, void>({
        query: () => "superadmin/TaxRuleKPI/",
        transformResponse: (res: TaxRuleKpi | { data: TaxRuleKpi }) =>
          "data" in res ? res.data : res,
        providesTags: ["TaxRecords"],
      }),
      taxMappingKpi: builder.query<TaxMappingKpi, void>({
        query: () => "superadmin/TaxMappingKPI/",
        transformResponse: (res: TaxMappingKpi | { data: TaxMappingKpi }) =>
          "data" in res ? res.data : res,
        providesTags: ["TaxRecords"],
      }),
      taxExemptionKpi: builder.query<TaxExemptionKpi, void>({
        query: () => "superadmin/TaxExemptionKPI/",
        transformResponse: (res: TaxExemptionKpi | { data: TaxExemptionKpi }) =>
          "data" in res ? res.data : res,
        providesTags: ["TaxRecords"],
      }),
      taxUnmappedItems: builder.query<UnmappedTaxItem[], void>({
        query: () => "superadmin/TaxMappingUnmapped/",
        transformResponse: (res: Raw | UnmappedTaxItem[]) =>
          extractList(res) as UnmappedTaxItem[],
        providesTags: ["TaxRecords"],
      }),
      purchaseTaxPreview: builder.query<
        {
          billing: {
            Amount_Excl_Tax: number;
            Tax_Percentage: number;
            Tax_Amount: number;
            Total_Amount: number;
          } | null;
        },
        { tax_preview: string | number; Invoice_Date?: string }
      >({
        query: (params) => ({
          url: "superadmin/PurchaseInvoiceCRUD/",
          params,
        }),
        transformResponse: (res: {
          billing?: {
            Amount_Excl_Tax?: number | string;
            Tax_Percentage?: number | string;
            Tax_Amount?: number | string;
            Total_Amount?: number | string;
          } | null;
        }) => ({
          billing: res?.billing
            ? {
                Amount_Excl_Tax: Number(res.billing.Amount_Excl_Tax ?? 0),
                Tax_Percentage: Number(res.billing.Tax_Percentage ?? 0),
                Tax_Amount: Number(res.billing.Tax_Amount ?? 0),
                Total_Amount: Number(res.billing.Total_Amount ?? 0),
              }
            : null,
        }),
      }),
    }),
  });
export const {
  useTaxListQuery,
  useLazyTaxListQuery,
  useLazyTaxDetailQuery,
  useWriteTaxMutation,
  useTaxSummaryQuery,
  useTaxMasterKpiQuery,
  useTaxMasterLookupsQuery,
  useTaxRateKpiQuery,
  useTaxRuleKpiQuery,
  useTaxMappingKpiQuery,
  useTaxExemptionKpiQuery,
  useTaxUnmappedItemsQuery,
  usePurchaseTaxPreviewQuery,
} = api;

export function exportTax(
  resource: TaxResource | "TaxReport",
  query: Criteria,
) {
  return downloadSuperAdminExportCsv({
    endpoint: resource + "Export/",
    query,
    defaultFilename: resource + ".csv",
  });
}

export async function uploadTaxCertificate(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetchFromApi("superadmin/TaxExemptionCertificateUpload/", {
    method: "POST",
    body: formData,
  });
  const payload = res as {
    url?: string;
    path?: string;
    file_url?: string;
    data?: { url?: string; path?: string; file_url?: string };
  };
  const ref =
    payload?.url ??
    payload?.path ??
    payload?.file_url ??
    payload?.data?.url ??
    payload?.data?.path ??
    payload?.data?.file_url;
  if (!ref) {
    throw new Error("Tax certificate upload did not return a file reference.");
  }
  return ref;
}
