# Decisions

Technical decisions made after Product Specification v0.2, newest first.

## 2026-12-27: Mock data for testing and diagnostics

**Decision:** The backend generates its market data and a fictional investor from code. The data exists for testing and diagnostics: it is never presented as real, never saved to a user's account, and every API response that contains it carries `source: "mock"` and a notice. Company names are real; prices, key figures, exchange rates, portfolios and orders are invented.

**Rationale:** Every screen and calculation can be checked before the database exists. The same input always gives the same values, so a wrong number can be reproduced and traced. The label keeps invented data from passing for real data.

## 2026-12-27: Access tokens checked by Supabase Auth

**Decision:** Every endpoint except `/api/health` sends the caller's access token to Supabase Auth before doing anything else. If the token cannot be checked, the request is refused.

**Rationale:** Supabase also refuses tokens of users who were deleted, which a local signature check would miss. The cost is one extra request per call.

## 2026-12-20: Backend API on Vercel Functions

**Decision:** Server code runs as a TypeScript API in `backend/api/`, deployed as Vercel Functions in its own Vercel project with `backend` as the root directory. This replaces the Supabase Edge Functions in spec v0.2. Supabase remains the database and the authentication service. The frontend and the backend are two Vercel projects built from the same repository, and each has production deployments from `main` and preview deployments from `dev` and feature branches.

**Rationale:** The frontend and the backend deploy, scale and roll back independently, while sharing one language, one test runner and one pull request flow. Each endpoint keeps the spec's rules: it verifies the caller's JWT first, and only the server holds the service-role key.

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

## 2026-12-27: Deposits and withdrawals in the daily return

**Decision:** The time-weighted return uses one valuation per day. A deposit counts from the start of its day, and a withdrawal leaves at the end of its day.

**Rationale:** Neither changes the return, and the result stays correct when a deposit is invested, or a whole portfolio is sold and withdrawn, on the same day.

## 2026-12-27: Exchange rate for past values

**Decision:** Past values in shekels use the USD/ILS rate of each day, not the current rate.

**Rationale:** The chart shows what the portfolio was worth on that day. The return in shekels therefore includes the change in the exchange rate and can differ from the return in dollars.
