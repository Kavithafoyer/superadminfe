export interface TaxMasterRef {
  id: string;
  name: string;
  code: string;
  type: string;
  country: string;
  applies: string;
  active: boolean;
}

export type RateStatus = 'Draft' | 'Published' | 'Inactive';

export interface TaxRateRecord {
  id: string;
  taxMasterId: string;
  rate: string;
  effectiveFrom: string;
  effectiveTo: string;
  version: string;
  changeReason: string;
  status: RateStatus;
}

export const TRANSACTION_TYPES = [
  'Purchase',
  'Subscription',
  'Renewal',
  'Addon',
  'Storage',
  'Service',
] as const;

export type TransactionType = typeof TRANSACTION_TYPES[number];
export type RuleApplicability = 'Goods' | 'Services' | 'Both';
export type CalculationMethod = 'Exclusive' | 'Inclusive';

export const ALLOWED_CONDITION_KEYS = [
  'country',
  'state',
  'customer_type',
  'min_amount',
  'max_amount',
  'currency',
] as const;

export type AllowedConditionKey = typeof ALLOWED_CONDITION_KEYS[number];

export interface TaxRuleCondition {
  key: AllowedConditionKey;
  operator: '=' | '!=' | '>=' | '<=' | 'in';
  value: string;
}

export interface TaxRuleRecord {
  id: string;
  ruleName: string;
  ruleCode: string;
  taxMasterId: string;
  transactionType: TransactionType;
  applicability: RuleApplicability;
  calculationMethod: CalculationMethod;
  priority: number;
  effectiveFrom: string;
  effectiveTo: string;
  conditionObject?: Record<string, unknown>;
  conditions: TaxRuleCondition[];
  status: 'Draft' | 'Published' | 'Inactive';
}

export const MAPPING_TYPES = [
  'Product',
  'Plan',
  'Addon',
  'Storage',
  'Service',
] as const;

export type MappingType = typeof MAPPING_TYPES[number];

export interface TaxMappingRecord {
  id: string;
  mappingName: string;
  mappingType: MappingType;
  productId: string;
  productName: string;
  planId: string;
  planName: string;
  addonId: string;
  addonName: string;
  storageId: string;
  storageName: string;
  serviceName: string;
  taxRuleId: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: RateStatus;
}

export type ExemptionType = 'Full' | 'Partial' | 'Reduced';
export type ExemptionApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Revoked';

export interface TaxExemptionRecord {
  id: string;
  accountId: string;
  exemptionName: string;
  accountName: string;
  taxMasterId: string;
  exemptionType: ExemptionType;
  exemptionPercentage: string;
  certificateNumber: string;
  certificateFileName: string;
  validFrom: string;
  validTo: string;
  description: string;
  approvalStatus: ExemptionApprovalStatus;
}
