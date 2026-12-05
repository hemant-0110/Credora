<div align="center">

# Credora

### Your business finances, intelligently managed.

An AI-powered full-stack business finance, invoicing, and cash-flow SaaS platform built for freelancers, startups, and small businesses.

[![Credora CI](https://github.com/hemant-0110/Credora/actions/workflows/ci.yml/badge.svg)](https://github.com/hemant-0110/Credora/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-3157D5?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express%205-16A34A?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-00684A?logo=mongodb&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-slate)

**[Live Application](https://credora-zeta.vercel.app)** · **[Report Bug](https://github.com/hemant-0110/Credora/issues)** · **[Request Feature](https://github.com/hemant-0110/Credora/issues)**

<br />

[Overview](#overview) • [Visual Showcase](#visual-showcase) • [Architecture](#system-architecture) • [Security](#engineering--security-highlights) • [API Reference](#rest-api-reference) • [Setup](#getting-started-locally) • [Deployment](#production-deployment-vercel--render)

</div>

---

<p align="center">
  <a href="https://credora-zeta.vercel.app">
    <img src="./screenshots/credora-hero.jpg" alt="Credora — Live Dark Mode Workspace & Hero" width="100%" />
  </a>
</p>

---

## Overview

**Credora** replaces disconnected spreadsheets, manual invoice templates, and scattered payment notes with one unified, audited financial workspace. Every metric, chart, PDF invoice, and AI insight is computed directly from authenticated MongoDB records using server-side integer minor-unit math.

### Key Capabilities

| Module | What It Does |
| --- | --- |
| **Overview Dashboard** | Real-time KPIs (collected revenue, outstanding invoices, expenses, net profit, monthly growth), `7d`/`30d`/`90d`/`year`/custom date filters, 5 interactive Recharts visualizations, recent transactions, top customers, and empty-account onboarding. |
| **Invoice Management & PDF** | Multi-currency invoices with line items, percentage/fixed discounts, per-item taxes, `Draft` / `Sent` / `Viewed` / `Partially Paid` / `Paid` / `Overdue` / `Cancelled` lifecycle, duplication, `pdfkit` PDF downloads, and Resend email delivery. |
| **Customer Ledgers** | Client profiles, billing details, Tax IDs, total billed vs. outstanding balance metrics, invoice/payment histories, and archival protection when financial records exist. |
| **Expense & Receipt Tracking** | Categorized spend tracking (`Software`, `Marketing`, `Travel`, `Office`, `Salaries`, `Equipment`, `Utilities`, `Other`), date/category filtering, Recharts category breakdowns, and receipt attachments (Cloudinary or local fallback). |
| **Payment Reconciliation** | Partial & full payments (`Bank Transfer`, `Cash`, `Card`, `UPI`, `Other`), overpayment rejection, automatic invoice status/balance recalculation, and payment refund reversals. |
| **Financial Reports** | Profit & Loss, Revenue, Expenses, Outstanding Invoices, Customer Revenue, Monthly Summary, and Tax Summary with period comparisons and **CSV / PDF exports**. |
| **Credora Intelligence** | Backend-only AI suite (Groq / Google Gemini) for natural-language invoice drafting, a data-grounded financial assistant, expense categorization, receipt/document extraction, payment reminder drafting, and financial insights. |
| **Workspace Experience** | Complete Light & Dark theme persistence, collapsible responsive sidebar, global search across all financial records, in-app notification center, business branding settings, JSON data export, and account deletion. |

---

## Visual Showcase

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Core Capabilities</strong><br /><br />
      <img src="./screenshots/credora-features.jpg" alt="Credora Core Capabilities" />
    </td>
    <td width="50%" align="center">
      <strong>Workflow & Credora Intelligence</strong><br /><br />
      <img src="./screenshots/credora-intelligence.jpg" alt="Credora Workflow and AI Intelligence" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>Financial Visibility & Product Overview</strong><br /><br />
      <img src="./screenshots/credora-analytics.jpg" alt="Credora Financial Visibility" width="85%" />
    </td>
  </tr>
</table>

<details>
<summary><strong>Explore Individual Screen Captures (Expand)</strong></summary>

1. **Landing & Workspace Preview**: [credora-hero.jpg](./screenshots/credora-hero.jpg) — Dark/light theme toggle, clear value proposition, and live-styled workspace preview.
2. **Core Capabilities**: [credora-features.jpg](./screenshots/credora-features.jpg) — Structured invoicing, Credora Intelligence, payment tracking, expenses, customer ledgers, and P&L reports.
3. **Workflow & AI Extraction**: [credora-intelligence.jpg](./screenshots/credora-intelligence.jpg) — 3-step onboarding flow and prompt-to-invoice structured preview requiring confirmation.
4. **Financial Visibility**: [credora-analytics.jpg](./screenshots/credora-analytics.jpg) — Cash-flow clarity, collections, and audit-ready CSV/PDF reporting.

</details>

---

## System Architecture

```mermaid
flowchart LR
    U["Browser / React 19 SPA (Vercel)"] -->|HTTPS + JWT + HTTP-Only Cookie| API["Express 5 REST API (Render)"]
    API -->|Mongoose ODM| DB["MongoDB Atlas"]
    API -->|AI Requests + Quota Guard| AI["Groq / Gemini AI"]
    API -->|Transactional Emails + PDFs| Email["Resend Email API"]
    API -->|Logo & Receipt Uploads| Store["Cloudinary / Local Fallback"]
    API -->|Server-Side PDF Generation| PDF["PDFKit Engine"]
```

### Invoice & Payment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Sent: Send Email / Mark Sent
    Sent --> Viewed: Client Viewed
    Sent --> PartiallyPaid: Partial Payment
    Viewed --> PartiallyPaid: Partial Payment
    Sent --> Overdue: Past Due Date
    PartiallyPaid --> Overdue: Past Due Date
    PartiallyPaid --> Paid: Remaining Balance Paid
    Sent --> Paid: Full Payment Recorded
    Overdue --> Paid: Full Payment Recorded
    Paid --> PartiallyPaid: Payment Refunded
    Draft --> Cancelled: Cancel
    Sent --> Cancelled: Cancel
```

---

## Engineering & Security Highlights

- **Integer Minor-Unit Accounting**: [money.js](backend/utils/money.js) converts amounts to integer minor units (e.g., cents/paise) before computing line totals, proportional discounts, taxes, and remaining balances server-side—client-supplied totals are never trusted.
- **Strict Tenant Isolation**: Every database query, PDF export, global search, and AI context aggregation scopes strictly to `{ user: req.user._id }`, preventing cross-account data access.
- **Hardened Authentication**: `bcryptjs` password hashing (cost factor 12), short-lived JWT access tokens, rotated HMAC-SHA256 refresh tokens in HTTP-only cookies, email verification, password reset flows, and `helmet` + `express-rate-limit`.
- **Validated AI Guardrails**: All structured AI outputs (invoice drafts, expense suggestions, document extractions, insights) are validated against strict **Zod schemas** ([schemas.js](backend/validators/schemas.js)) and always require explicit user preview & confirmation before saving financial records or sending emails.
- **Persistent Free-Tier Quota Protection**: [quotaGuard.js](backend/utils/quotaGuard.js) + [ApiUsage.js](backend/models/ApiUsage.js) persist daily UTC counters in MongoDB alongside per-minute/hourly rate limiters so external AI and email calls stay safely below free-tier ceilings (`AI_DAILY_LIMIT=200`, `AI_RPM_LIMIT=12`, `EMAIL_DAILY_LIMIT=80`, `EMAIL_HOURLY_LIMIT=25`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 7, Tailwind CSS v4, React Router 7, Recharts, Axios, Lucide React, React Hot Toast |
| **Backend** | Node.js, Express 5, Mongoose 8, Zod 4, Helmet, Express Rate Limit, PDFKit, Multer, Cookie Parser |
| **Database** | MongoDB Atlas (with `mongodb-memory-server` for isolated automated integration tests) |
| **External Services** | Groq (`openai/gpt-oss-20b` & `qwen/qwen3.8-27b`) / Google Gemini (`@google/genai`), Resend, Cloudinary |
| **Quality & CI** | Jest 30, Supertest, React Testing Library, ESLint, GitHub Actions, Docker Compose |

---

<details>
<summary><strong>Project Structure (Click to Expand)</strong></summary>

```text
Credora/
├── backend/
│   ├── config/          # Environment validation & MongoDB connection
│   ├── controllers/     # Auth, Customers, Invoices, Expenses, Payments, Reports, AI, Notifications, Search, Settings
│   ├── middlewares/     # JWT auth guard, Zod validator, rate limiters
│   ├── models/          # 12 Mongoose schemas (User, BusinessProfile, Customer, Invoice, Payment, Expense, etc.)
│   ├── routes/          # Modular REST API route groups
│   ├── scripts/         # Live integration verification CLI (verify:live)
│   ├── tests/           # Integration & security test suites
│   ├── utils/           # Minor-unit money math, PDFKit generator, AI provider, quota guard, mailer, storage
│   ├── validators/      # Zod request & AI response schemas
│   └── server.js        # Express app entrypoint
├── frontend/invoice-generator/
│   ├── public/          # Credora brand mark
│   ├── src/
│   │   ├── components/  # Reusable UI primitives, layout shell, modals, landing sections
│   │   ├── context/     # AuthContext & ThemeContext (Light/Dark persistence)
│   │   ├── pages/       # Dashboard, Invoices, Customers, Expenses, Payments, Reports, Intelligence, Notifications, Settings, Auth, Landing
│   │   ├── test/        # Component & context unit tests
│   │   └── utils/       # API paths, Axios refresh interceptor, formatting helpers
│   └── vercel.json      # Vercel SPA rewrite configuration
├── screenshots/         # Credora product screenshots
├── .github/workflows/   # CI pipeline (backend tests, frontend tests, lint, Vite build)
├── docker-compose.yml   # Local multi-container setup
└── render.yaml          # Render backend deployment blueprint
```

</details>

---

## REST API Reference

<details>
<summary><strong>View All Backend Endpoints (Click to Expand)</strong></summary>

| Group | Endpoints |
| --- | --- |
| **Health & Search** | `GET /api/health` · `GET /api/search?q=...` |
| **Authentication** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/refresh` · `POST /api/auth/logout` · `POST /api/auth/forgot-password` · `POST /api/auth/reset-password` · `POST /api/auth/verify-email` · `POST /api/auth/resend-verification` · `POST /api/auth/change-password` · `GET /api/auth/me` · `PUT /api/auth/me` |
| **Customers** | `GET /api/customers` · `POST /api/customers` · `GET /api/customers/:id` · `PUT /api/customers/:id` · `DELETE /api/customers/:id` |
| **Invoices** | `GET /api/invoices` · `POST /api/invoices` · `GET /api/invoices/next-number` · `GET /api/invoices/:id` · `PUT /api/invoices/:id` · `DELETE /api/invoices/:id` · `POST /api/invoices/:id/duplicate` · `POST /api/invoices/:id/send` · `GET /api/invoices/:id/pdf` |
| **Expenses** | `GET /api/expenses` · `POST /api/expenses` · `PUT /api/expenses/:id` · `DELETE /api/expenses/:id` |
| **Payments** | `GET /api/payments` · `POST /api/payments` · `GET /api/payments/:id` · `POST /api/payments/:id/refund` |
| **Reports** | `GET /api/reports/overview` · `GET /api/reports/revenue` · `GET /api/reports/expenses` · `GET /api/reports/profit-loss` · `GET /api/reports/detailed` · `GET /api/reports/export` |
| **Credora Intelligence** | `GET /api/ai/status` · `POST /api/ai/generate-invoice` · `POST /api/ai/financial-assistant` · `POST /api/ai/categorise-expense` · `POST /api/ai/generate-reminder` · `POST /api/ai/send-reminder` · `POST /api/ai/extract-document` · `POST /api/ai/financial-insights` |
| **Notifications & Settings** | `GET /api/notifications` · `PUT /api/notifications/read-all` · `PUT /api/notifications/:id/read` · `DELETE /api/notifications/:id` · `GET /api/settings` · `PUT /api/settings` · `POST /api/settings/logo` · `GET /api/settings/export` · `DELETE /api/settings/account` |

</details>

---

## Getting Started Locally

### Prerequisites

- Node.js `>= 20`
- MongoDB Atlas URI or local MongoDB instance
- Optional for full integrations: Groq or Gemini API key, Resend API key, Cloudinary credentials

### 1. Clone & Configure Backend

```bash
git clone https://github.com/hemant-0110/Credora.git
cd Credora/backend
npm install
cp .env.example .env
# Add MONGODB_URI, JWT secrets, and optional AI / Resend / Cloudinary keys
npm run verify:live
npm run dev
```

### 2. Configure & Start Frontend

```bash
cd ../frontend/invoice-generator
npm install
cp .env.example .env
# Set VITE_API_URL=http://localhost:8000
npm run dev
```

Open `http://localhost:5173`.

<details>
<summary><strong>Environment Variables & Docker Setup (Click to Expand)</strong></summary>

- **Backend**: [backend/.env.example](backend/.env.example) (`PORT`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_PEPPER`, `CLIENT_URL`, `CORS_ORIGINS`, `AI_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `AI_DAILY_LIMIT`, `AI_RPM_LIMIT`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DAILY_LIMIT`, `EMAIL_HOURLY_LIMIT`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)
- **Frontend**: [frontend/invoice-generator/.env.example](frontend/invoice-generator/.env.example) (`VITE_API_URL`)

```bash
docker-compose up --build
```

</details>

---

## Testing & Quality Checks

```bash
# Backend integration & security suite (runs against mongodb-memory-server)
cd backend && npm test

# Frontend unit tests, ESLint, and production build
cd frontend/invoice-generator && npm test && npm run lint && npm run build
```

---

## Production Deployment (Vercel + Render)

1. **Backend (Render)**: Deploy using [render.yaml](render.yaml) (`Root Directory: backend`, `Build: npm install`, `Start: npm start`, `Health Check: /api/health`) and configure environment variables from [backend/.env.example](backend/.env.example).
2. **Frontend (Vercel)**: Deploy [frontend/invoice-generator](frontend/invoice-generator) (`Build: npm run build`, `Output: dist`, SPA rewrites via [vercel.json](frontend/invoice-generator/vercel.json)) with `VITE_API_URL` set to your Render backend URL.
3. **CORS & Cookies**: Set `CLIENT_URL` and `CORS_ORIGINS` on Render to `https://credora-zeta.vercel.app`.

---

## License

Licensed under the [MIT License](./LICENSE).
