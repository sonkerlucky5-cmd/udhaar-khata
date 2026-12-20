# Dashboard metrics

~~~mermaid
flowchart LR
  A[JWT and active shop membership] --> B[Read-only repeatable read snapshot]
  B --> C[Customer balances and unpaid dated credits]
  B --> D[Effective local-day activity]
  B --> E[Immutable recent history]
  C --> F[Counts, totals, largest balances and overdue list]
  D --> G[Today and six local calendar months]
  F --> H[Dashboard JSON]
  G --> H
  E --> H
  H --> I[Existing dashboard cards and chart]
~~~

`GET /dashboard` reports all customers, unarchived customers, positive outstanding and overdue amounts and the count of customers contributing to each. Reconciliation cases are counted separately. The combined response includes five largest active debtors, four largest overdue balances, ten recent entries and six months of trends. Individual routes expose the lists and trends. Recent entries include corrections for traceability.

Use `shops.timezone`, default Asia/Kolkata. Today is the local calendar date at transaction start. Current month and the previous five include zero months. A transaction at 18:30 UTC on 31 January falls on 1 February in Kolkata. Reversed entries and their originals contribute zero even across month boundaries. Day and month totals use the effective entries' occurrence dates.

An excerpt from an empty dashboard looks like this.

~~~json
{"data":{"totalCustomers":0,"activeCustomers":0,"outstandingPaise":"0","overduePaise":"0","todayCreditPaise":"0","todayPaymentPaise":"0","monthlyCreditPaise":"0","monthlyPaymentPaise":"0","topCustomers":[],"recentTransactions":[]}}
~~~

For a customer, `remainingPaise` is effective credit less current allocations. Earliest unpaid due date includes future dates. Overdue only includes the unpaid part with a date earlier than local today. Days overdue is the age of the oldest unpaid overdue credit, otherwise zero.

| Summary aging key | Unpaid credit |
|---|---|
| notYetDue | Today or later |
| days1to7 | 1–7 days late |
| days8to30 | 8–30 |
| days31to60 | 31–60 |
| days61to90 | 61–90 |
| days91Plus | 91 or more |
| undated | No due date |

The browser refreshes on opening the dashboard, focus and every 30 seconds while visible. Customer balances and history refresh after a successful local change. This uses HTTP polling.
