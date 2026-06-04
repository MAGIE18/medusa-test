# Medusa Ecommerce Project Plan

## 1. Overview

Build a Medusa-based ecommerce application using a monorepo structure with:
- `apps/backend`: Medusa backend + admin dashboard
- `apps/storefront`: Next.js storefront starter
- PostgreSQL as the primary database
- Customization support via Medusa modules, workflows, API routes, and admin widgets

## 2. Architecture

Medusa architecture consists of:
- Backend server: Node.js + Medusa framework
- Admin dashboard: built into backend, customizable with React widgets and routes
- Storefront: separate Next.js app consuming Medusa APIs
- Database: PostgreSQL with migrations and generated types
- Plugins & modules: reusable customization packages, custom business logic, and external integrations

## 3. Setup

1. Verify prerequisites: Node 20+, pnpm, Docker.
2. Start local PostgreSQL container:
   - `docker run -d --name medusa-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=postgres -p 5432:5432 postgres:15`
3. Scaffold the project:
   - `pnpm dlx create-medusa-app@latest medusa-test --with-nextjs-starter --directory-path . --db-url postgresql://postgres:postgres@127.0.0.1:5432/postgres --use-pnpm --no-browser`

## 4. Project Structure

Root: `medusa-test/`
- `apps/backend/` — Medusa backend and admin code
- `apps/storefront/` — Next.js Starter storefront
- `medusa-config.ts` — Medusa app configuration
- `src/admin/` — admin-specific customizations
- `src/api/` — custom API route endpoints
- `src/modules/` — custom Medusa modules
- `src/workflows/`, `src/subscribers/`, `src/jobs/`, `src/links/`

## 5. Backend Implementation Tasks

- Configure `DATABASE_URL` and env vars in `apps/backend/.env`.
- Verify `apps/backend/medusa-config.ts` points to `process.env.DATABASE_URL` and CORS.
- Create custom modules for business requirements (e.g. product reviews, brand metadata, inventory rules).
- Add API routes under `apps/backend/src/api/` for any custom endpoints.
- Build workflows for multi-step operations, retries, and rollback logic.
- Use `pnpm dev --filter=@dtc/backend` to run the backend locally.

## 6. Storefront Implementation Tasks

- Configure `apps/storefront/.env.local` with `NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://localhost:9000` and publishable key.
- Extend Next.js starter pages for catalog, product details, cart, checkout, authentication.
- Build storefront data fetching with Medusa client or REST API.
- Add custom storefront components and pages as needed.
- Use `pnpm dev --filter=@dtc/storefront` to run storefront locally.

## 7. Database and Admin

- Use PostgreSQL for persistence and Medusa migrations.
- Create admin users via the invite link or CLI after project starts.
- Customize admin using `src/admin/widgets/` and `src/admin/routes/`.
- Add admin widgets to view/manage custom data on product pages.

## 8. Assets and Media

- Implement asset storage with Media or custom provider.
- Use local uploads in development and switch to cloud storage for production.
- Associate product images with Medusa product variants and metadata.

## 9. APIs and Modules

- Leverage Medusa commerce modules for products, cart, payment, orders, customers.
- Add custom modules to extend data models and business logic.
- Expose custom API routes and protect them with Medusa auth if needed.
- Use plugin architecture for reusable customizations between projects.

## 10. Authentication

- Customer auth: store customer sessions, login/register flows, reset password.
- Admin auth: built into Medusa admin UI.
- Storefront uses publishable API key for public queries and session auth for customer actions.

## 11. Product / Catalog Flow

- Define products, variants, collections, categories, and inventory.
- Use Medusa admin to manage catalog.
- Build storefront listing, filtering, search, and product detail pages.
- Ensure product data flows cleanly from backend to storefront.

## 12. Customization and Deployment

- Customize with modules, links, workflows, admin widgets, API routes.
- Use `pnpm build` for production builds.
- Deploy backend as a Node app or container, storefront to Vercel/Netlify, and use a managed PostgreSQL database.
- Use environment variables for DB, secrets, CORS, and publishable keys.

## 13. Development Workflow

- Backend: `pnpm dev --filter=@dtc/backend`
- Storefront: `pnpm dev --filter=@dtc/storefront`
- Full monorepo: `pnpm dev`
- Tests: `pnpm test`
- Lint: `pnpm lint`
- Seed data: `pnpm backend:seed`
- Admin invite URL available after initial scaffold in the output.

## 14. Current Status

- Local PostgreSQL container started.
- Medusa monorepo scaffold created in `medusa-test/`.
- Dependencies installed and DB migrations run.
- Backend and storefront are ready for further customization.
