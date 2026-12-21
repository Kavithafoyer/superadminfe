# Reports & Analytics audit
18 December 2026 | Six pages under /usage

**Decision — hold sign-off on historical and active counts.** The standard tests passed, but targeted checks reproduced three reporting issues. The tests used synthetic records. They cannot establish the size of any discrepancy in production.

## Findings

| Priority | Finding | Evidence and recommended change |
|---|---|---|
| High | Suspended subscriptions counted as active | One INR 1,200 annual subscription started two days ago, suspended yesterday and ending in 30 days still gave 1 active subscription, ₹100 MRR and ₹1,200 ARR today. With no end date, the same suspended record vanished from a report for the day before suspension. In CRMSuperAdmin/usage_reports.py, coverage and active omit Suspended_Date. Use dated suspension and reactivation intervals. Confirm how billing during suspension should affect MRR independently of active status. |
| High | Past counts depend on current status | For a fixed date two days ago, changing only the present tenant and partner statuses from Active to Suspended changed both historical active counts from 1 to 0. The products and partners functions read the current status. Use status history or snapshots. If unavailable, label the figures as current status and avoid claiming historical accuracy. |
| Medium | Closed deals appear active | One Closed Lost deal and no open deals produced Active Deals 1 (100.0%) in Edge. The partners function counts deals created during the period regardless of stage. PartnerPerformanceReportScreen.tsx divides that count by the number of partners and caps the percentage at 100. For engagement, count distinct partners with an open deal and divide by eligible partners. Keep total deals separate. |

## Page results

| Page | Populated data check | Remaining concern |
|---|---|---|
| Executive Dashboard | One paying tenant, one partner, ₹100 MRR, ₹1,200 ARR, ₹300 add-on revenue | Historical tenant and partner counts, suspended coverage |
| Product-wise Reports | One active tenant and one paying tenant for the test product | Historical status and suspended coverage |
| Subscription & Revenue | Annual billing normalized to ₹100 monthly. The ₹300 add-on was separate from subscription revenue. | Suspended subscription counts and revenue policy |
| Partner Performance | One billed customer and ₹300 attributed to the partner | Historical partner status and active deals |
| Customer Growth & Retention | One new customer and one active customer. Existing renewal, churn and cohort tests passed. | A suspended subscription still counted toward active customers. |
| Add-on Sales | Three units, ₹300, one buyer and 100% attachment | Eligibility uses coverage overlapping the period. Confirm whether suspended intervals count toward eligibility. |

## Test evidence

- Vitest passed 33/33 in src/service/api/__tests__/usageReportsApi.test.tsx. The suite uses simulated responses and covers rendering, filters, retries, empty results and export handling.
- Django passed 9/9 in CRMSuperAdmin/test_usage_reports.py. Tests cover permissions, dates, dimensions, downloads, billing terms, growth and renewals. Some tests mock the report builder.
- Separate integration runs used Django views and an in-memory SQLite schema. Empty and populated datasets produced six dashboards and 36 exports across CSV, XLSX and PDF. All file signatures passed. In all six populated reports, numeric top-level KPI values in CSV and Excel matched the dashboard API. PDF content and visual layout were not audited.
- All six pages loaded and switched from 12 months to 30 days in headless Edge through a local HTTP bridge. Django returned successful results for all four date presets and a custom period. Tested supported dimension IDs and unmatched IDs. These tests do not exhaust all filter combinations.
- Code review found the shared permission accepts staff, SuperAdmin and superusers. Confirm intended staff visibility and tenant routing in staging. The isolated run did not test live organization boundaries.
- Limitations include an injected test identity, synthetic data, SQLite with foreign key enforcement disabled for fixture setup, and isolated screen rendering without the full Next.js shell. Production login, real customer totals, mobile layout, browser file saving and large-volume performance remain unverified.

## Acceptance checks for remediation

1. Compare reports before, during and after suspension, with and without an end date. Include reactivation.
2. Repeat a historical report after a status change and confirm past counts remain stable.
3. With two partners and two open deals for only one partner, engagement should be 50% if defined as partners with open deals. Closed-only deals should contribute zero.
4. Reconcile the corrected source totals with all export formats and the corresponding dashboard cards.
