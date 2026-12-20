# Decisions

Technical decisions made after Product Specification v0.2, newest first.

## 2026-12-20: Separate frontend and backend folders

**Decision:** The repository has two top-level parts. `frontend/` holds the React app with its own `package.json`, and Vercel builds it with `frontend` as the project's root directory. `backend/` holds the Supabase project: configuration, migrations, Edge Functions and database tests.

**Rationale:** Each part has its own tooling, dependencies and deployment target. One repository keeps a feature that touches both parts in one branch and one pull request.

## 2026-12-20: Development and production environments

**Decision:** `main` is production and `dev` is development. Each has its own Supabase project: `main` deploys to Vercel production with the production database, and `dev` and every feature branch deploy to Vercel previews with the development database.

**Rationale:** Testing on development branches never reads or writes production data, and migrations are applied to development before they reach production.

## 2026-11-22: Currency conversion transactions

**Decision:** The ledger has an `FX_CONVERSION` transaction type with the amounts in both currencies and a fee.

**Rationale:** Users deposit ILS and convert to USD. Without a conversion record, USD cash cannot match the broker statement. A conversion is not an external flow, so it does not affect returns as a deposit would.

## 2026-11-22: Executed price and fees on fills

**Decision:** Filling an order asks for the executed price, which defaults to the limit price and can be edited, and for fees.

**Rationale:** A limit order can fill at a better price than its limit, and the booked cost must match the execution.

## 2026-11-22: Partial fills

**Decision:** Each fill books a transaction for the executed shares. The order stays Partially Filled until no shares remain.

**Rationale:** The ledger always matches what was executed, and the open remainder stays visible.

## 2026-11-22: One status before submission

**Decision:** Draft and Planned orders are one status, Draft.

**Rationale:** The two statuses had no defined difference.

## 2026-11-22: Exact decimal arithmetic

**Decision:** Money, prices and share counts are calculated with `decimal.js`.

**Rationale:** Binary floating-point numbers cannot represent most decimal amounts exactly, and rounding errors add up across a ledger.
