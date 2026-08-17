# VAR HR

VAR HR is a multilingual, multi-tenant HR operations workspace for managing employees, attendance, leave, permissions, reports, payroll foundations, devices, and subscription limits.

## Run & Operate

- `pnpm install --frozen-lockfile` — install the existing workspace lockfile
- `pnpm --filter @workspace/var-hr run dev` — run the Vite web workspace
- `pnpm --filter @workspace/api-server run dev` — run the API server (managed workflow port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (provided by the Replit database)
- The managed artifact workflows are `artifacts/var-hr: web`, `artifacts/api-server: API Server`, and `artifacts/mockup-sandbox: Component Preview Server`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/var-hr` — React + Vite frontend and product navigation
- `artifacts/api-server` — Express API routes and demo-data initialization
- `lib/api-spec/openapi.yaml` — source-of-truth API contract
- `lib/api-zod` — generated server validation schemas
- `lib/api-client-react` — generated React Query hooks
- `lib/db/src/schema` — Drizzle/PostgreSQL schema
- `artifacts/var-hr/src/index.css` — frontend theme tokens

## Architecture decisions

- API paths are served under `/api` and the frontend uses relative generated-client URLs so the managed artifact proxy handles local and published routing.
- Workspace context is intentionally a replaceable request-header adapter; no authentication provider is coupled to the product yet.
- In development, the request-header adapter is available for seeded workspace review. In production, API requests fail closed with `401` until verified provider middleware attaches a workspace principal; client-controlled workspace headers are never accepted there.
- Company-scoped queries always resolve the tenant server-side from the workspace context before reading or writing records.
- Date-only API fields remain ISO calendar strings (`YYYY-MM-DD`); date-time fields remain offset-aware ISO timestamps.
- Biometric hardware uses an adapter-pending state and does not simulate device synchronization.

## Product

The current operational foundation includes a company-owner workspace with employee, department, branch, attendance, leave, permission, attendance-rule, report, payroll-calculation, device, subscription, and platform-owner surfaces. Seeded Northstar Logistics data is available for development validation.

## User preferences

The product should feel premium, precise, enterprise-grade, multilingual, and suitable for both LTR and RTL locales. Preserve the existing structure and contract-first API workflow.

## Gotchas

- Run API codegen after changing `lib/api-spec/openapi.yaml`.
- Apply the development schema with `pnpm --filter @workspace/db run push` before starting the API in a fresh database.
- Use managed artifact workflows rather than creating replacement workflows.
- Do not introduce an auth provider or fake biometric connector behavior without an explicit product decision.
- Do not treat the development workspace headers as authentication or enable them in production.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
