# Change Documentation

This directory holds the living documentation for each shipped feature or
change in this project.

Each file describes the current state of a change — not a changelog of what
happened over time, but a snapshot of what exists and how it works, kept up
to date as the change evolves.

## How to create a new change doc

1. Copy `docs/templates/change.md` into this directory.
2. Rename it to match the OpenSpec `change-id` for this change (same
   identifier used in `openspec/changes/`).
3. Fill in the front matter and all required sections (`Objective`,
   `Change made`, `Resulting behavior`, `Impact`, `Validations executed`,
   `Related artifacts`). `Usage` and `Implementation notes` are optional.
4. The doc is created or updated within the same branch/PR as the change
   itself, finalized during Consolidation — after tests pass and
   `openspec validate --strict` succeeds — not written after the fact in a
   separate PR.
5. If this change also produced an architectural decision that meets the ADR
   trigger criteria (see `docs/adr/README.md`), open a corresponding
   `docs/adr/NNNN-*.md` and reference it via `related_adrs` in this doc's
   front matter. Most changes won't need one — that's expected, not a gap.
6. Open a Pull Request for team review.
7. After merge, update the table below.

## Index

| Change ID                                                               | Title                                                                             | Status      | Related ADRs                 |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------- | ---------------------------- |
| [s3-10-web-history-load-report](s3-10-web-history-load-report.md)       | Administrator report of the historical load with the original row of each problem | in-progress | —                            |
| [s3-07-web-finance-queue](s3-07-web-finance-queue.md)                   | Finance queue and forward to finance                                              | in-progress | —                            |
| [s3-12-web-csv-export](s3-12-web-csv-export.md)                         | Excel export link on customers and "Meus pedidos" (after the back end)            | in-progress | —                            |
| [s3-08-orders-for-all-sellers](s3-08-orders-for-all-sellers.md)         | Orders list for manager and finance with seller column and filter                 | in-progress | —                            |
| [s3-11-monthly-revenue](s3-11-monthly-revenue.md)                       | Monthly commercial revenue evolution tab with seller and category breakdowns      | in-progress | —                            |
| [s3-09-web-customer-refresh](s3-09-web-customer-refresh.md)             | Refresh a customer card from the ERP and show when it was last read               | in-progress | —                            |
| [redesign-triage-order-proposal](redesign-triage-order-proposal.md)     | Order draft of the triage in the look of the contract proposal                    | in-progress | —                            |
| [s3-05-web-agent-run-history](s3-05-web-agent-run-history.md)           | Administrator history of the triage agent runs with the average cost per document | in-progress | —                            |
| [redesign-my-orders](redesign-my-orders.md)                             | "Meus pedidos" list and detail in the redesigned look                             | in-progress | —                            |
| [s3-02-web-triage-order-draft](s3-02-web-triage-order-draft.md)         | Order draft review from the document triage                                       | in-progress | —                            |
| [s3-04-web-contract-proposal](s3-04-web-contract-proposal.md)           | Contract proposal and registration on the triage screen                           | in-progress | —                            |
| [s3-01-churn-risk-list](s3-01-churn-risk-list.md)                       | Churn risk list page, outreach contact actions, and customer card risk            | in-progress | ADR-0001, ADR-0007           |
| [redesign-app-shell](redesign-app-shell.md)                             | Redesigned internal frame, dark appearance and page transitions                   | in-progress | ADR-0007, ADR-0008           |
| [redesign-erp-sync-status](redesign-erp-sync-status.md)                 | ERP status in the frame header and run summary for administrators                 | in-progress | —                            |
| [redesign-commercial-dashboard](redesign-commercial-dashboard.md)       | Commercial dashboard with weekly tab, notices and pending items                   | in-progress | —                            |
| [redesign-contracts-page](redesign-contracts-page.md)                   | Contracts page with indicators, search, status filter and legend                  | in-progress | —                            |
| [redesign-customer-search](redesign-customer-search.md)                 | Customer search and card with the credit situation                                | in-progress | —                            |
| [redesign-order-builder](redesign-order-builder.md)                     | Order builder with credit projection and submission screen                        | in-progress | —                            |
| [redesign-document-triage](redesign-document-triage.md)                 | Document triage with analysis picture, review workspace and PDF.js viewer         | in-progress | ADR-0006                     |
| [redesign-user-administration](redesign-user-administration.md)         | User administration with search, filter, ordering and own validation              | in-progress | —                            |
| [s2-09-web-my-orders](s2-09-web-my-orders.md)                           | My orders screens                                                                 | in-progress | —                            |
| [s2-02-web-customer-search](s2-02-web-customer-search.md)               | Customer search and customer card                                                 | in-progress | —                            |
| [s2-07-revenue-dashboard](s2-07-revenue-dashboard.md)                   | Weekly commercial revenue dashboard                                               | in-progress | —                            |
| [s2-06-fix-order-send-outcomes](s2-06-fix-order-send-outcomes.md)       | Follow ERP order recovery after reload                                            | in-progress | —                            |
| [s2-06-fix-review-findings](s2-06-fix-review-findings.md)               | Truthful submission errors and recovery feedback                                  | in-progress | —                            |
| [s2-03-web-document-triage](s2-03-web-document-triage.md)               | Document triage screen on /triagem                                                | in-progress | —                            |
| [s2-06-erp-outcomes](s2-06-erp-outcomes.md)                             | Show ERP send outcomes on the order screen                                        | in-progress | ADR-0013 (backend)           |
| [s2-06-order-send](s2-06-order-send.md)                                 | Send order drafts to the ERP                                                      | in-progress | ADR-0013 (backend)           |
| [s2-04-credit-check-on-send](s2-04-credit-check-on-send.md)             | Check the credit before sending a draft                                           | in-progress | ADR-0011 (backend)           |
| [s2-04-order-credit-block](s2-04-order-credit-block.md)                 | Credit decision on order drafts                                                   | in-progress | ADR-0011 (backend)           |
| [flag-inactive-draft-products](flag-inactive-draft-products.md)         | Flag inactive products in order drafts                                            | in-progress | —                            |
| [allow-manager-order-drafts](allow-manager-order-drafts.md)             | Allow managers to build order drafts                                              | in-progress | ADR-0001, ADR-0010 (backend) |
| [s2-08-overdue-customers](s2-08-overdue-customers.md)                   | Overdue customers tab on the commercial dashboard                                 | in-progress | ADR-0001, ADR-0003           |
| [add-internal-frame](add-internal-frame.md)                             | Internal frame and light portal                                                   | in-progress | ADR-0001                     |
| [redesign-auth-sign-in-experience](redesign-auth-sign-in-experience.md) | Redesigned sign-in with the DistriLux 3D connection scene                         | in-progress | ADR-0005                     |
| [s2-01-order-builder](s2-01-order-builder.md)                           | Choose and edit an order draft                                                    | in-progress | ADR-0009 (backend)           |
| [add-erp-sync-runs-admin](add-erp-sync-runs-admin.md)                   | ERP sync runs screen for administrators                                           | in-progress | ADR-0004, ADR-0003           |
| [add-erp-sync-status-badge](add-erp-sync-status-badge.md)               | ERP sync status badge on every screen                                             | in-progress | ADR-0003                     |
| [s1-04-web-user-administration](s1-04-web-user-administration.md)       | Web user administration and invitation page                                       | in-progress | ADR-0002                     |
| [s1-04-web-authentication](s1-04-web-authentication.md)                 | Web sign-in, role access and sign-out                                             | in-progress | ADR-0001                     |

<!--
Add one row per change doc.
Possible status values: in-progress · shipped · deprecated
Leave "Related ADRs" as — when the change didn't meet the ADR trigger criteria.
-->
