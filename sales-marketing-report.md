# Sales & Marketing retest
18 December 2026

**All eight original backend failures passed on retest.** The original 123 checks and 24 added regression checks passed for the first three pages. See [individual results](sales-marketing-checks.txt).

| Page | Django checks passed | Frontend checks passed |
|---|---:|---:|
| Lead & Enquiry Management | 57/57 | 2/2 |
| Demo Requests | 47/47 | 2/2 |
| Campaign Management | 43/43 | 2/2 |
| Total | 147/147 | 6/6 |

## Changes and verification
- All three pages now scope records to the signed-in user's organization, including superusers. Records with no organization are excluded. The server sets organization on writes. Regression tests cover a second organization, conflicting organization inputs, search, filters, KPI totals, export, update and deletion.
- Lead creation requires a company or first name. The API rejects empty submissions and invalid email addresses. Existing checks for lead scheduling, conversion, assignment, CRUD and exports passed.
- Lead and demo summaries and lead charts now include the search term. Status tabs retain their previous scope. In headless Edge, an unmatched search produced zero rows and a zero total on all three pages. All three detail panels opened after clearing search.

## Test boundaries
Edge used React screens and Redux queries through a local HTTP bridge to Django views with synthetic data, an injected identity and in-memory SQLite. Login, Next.js routing, deployed tenant middleware, production data, browser form submissions, downloads and every individual KPI formula were outside this retest. The frontend component tests used simulated HTTP responses.

The full frontend file passed 14/14 tests. The wider Django suite passed 265/278 checks. The remaining 13 failures involve Referral Tracking, Deals and Partner Recruitment, including organization isolation, input validation and unexpected account credential fields in serialized test records. These need separate review before a wider release.
