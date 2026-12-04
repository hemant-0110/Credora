# Credora

**Your business finances, intelligently managed.**

Credora is a full-stack AI-powered business finance and invoicing SaaS platform designed for freelancers, startups, and small businesses. It unifies invoice creation, PDF generation, customer ledgers, expense tracking, payment reconciliation, profit & loss reporting, notifications, and Credora Intelligence AI workflows.

---

## Core Modules

- **Overview Dashboard**: Real-time KPIs, date range filters (`7d`, `30d`, `90d`, `year`, `custom`), 5 interactive Recharts visualizations, recent transactions, top customers, and empty-account onboarding.
- **Invoices**: Multi-currency invoices with minor-unit server-side math, line items, discounts, taxes, Draft/Sent/Viewed/Partially Paid/Paid/Overdue/Cancelled statuses, PDF generation (`pdfkit`), duplication, and email delivery (Resend).
- **Customers**: Client profiles, billing details, total billed, outstanding balance, invoice & payment history, and safe archival rules.
- **Expenses**: Expense tracking with receipt uploads (Cloudinary or local fallback), category filtering, charts, and AI category suggestions.
- **Payments**: Partial & full payments, payment methods, transaction references, automatic invoice balance updates, and refund/reversal handling.
- **Financial Reports**: Profit & Loss, Revenue, Expenses, Outstanding Invoices, Customer Revenue, Monthly Summary, and Tax Summary with CSV and PDF exports.
- **Credora Intelligence**:
  - AI Invoice Generator (natural language -> editable preview -> confirmed save)
  - AI Financial Assistant (strictly grounded in the authenticated user's database records)
  - AI Expense Categorization & Receipt/Document Extraction
  - AI Payment Reminder Drafting & Email Delivery
  - AI Financial Insights
- **Notifications & Settings**: In-app notification center, Business Profile, Light/Dark theme persistence, password change/reset, email verification, JSON data export, and account deletion.

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide React, React Hot Toast
- **Backend**: Node.js, Express 5, MongoDB + Mongoose, JWT + HTTP-only refresh cookies, bcryptjs, Zod, Helmet, express-rate-limit, PDFKit, Multer, Resend, Cloudinary, `@google/genai` (Gemini) + Groq support
- **Testing**: Jest, Supertest, `mongodb-memory-server`, React Testing Library

---

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with MONGODB_URI, JWT secrets, and optional GEMINI_API_KEY / RESEND_API_KEY
npm run dev
```

### 2. Frontend

```bash
cd frontend/invoice-generator
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

---

## Running Tests & Production Build

```bash
# Backend integration & security tests (uses mongodb-memory-server)
cd backend && npm test

# Frontend unit tests, lint & production build
cd frontend/invoice-generator && npm test && npm run lint && npm run build
```

---

## Deployment

- **Frontend (Vercel)**: Set Root Directory to `frontend/invoice-generator`, Build Command `npm run build`, Output Directory `dist`, and environment variable `VITE_API_URL` pointing to your deployed backend URL. `vercel.json` handles SPA routing.
- **Backend (Render)**: Set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start`, and configure all production secrets from `backend/.env.example` (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_PEPPER`, `CLIENT_URL`, `CORS_ORIGINS`, and optional `GEMINI_API_KEY`, `RESEND_API_KEY`, `CLOUDINARY_*`).

---

## License & Attribution

Open-source under the **MIT License** (see [LICENSE](./LICENSE)).  
Derived from the original Finvoice AI repository by **Harsimar Preet Singh Sahota**.
