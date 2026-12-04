import {
  BarChart3,
  Bell,
  CreditCard,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Mail,
  Receipt,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

export const FEATURES = [
  {
    icon: FileText,
    title: "Structured Invoicing & PDF",
    description:
      "Create itemized multi-currency invoices with taxes, discounts, automatic balance tracking, and downloadable PDFs.",
  },
  {
    icon: Sparkles,
    title: "Credora Intelligence",
    description:
      "Generate invoices from plain text, ask questions grounded in your real data, categorize expenses, and extract receipts.",
  },
  {
    icon: CreditCard,
    title: "Payment & Balance Tracking",
    description:
      "Record partial or full payments, track overdue accounts automatically, and handle payment reversals with audit trails.",
  },
  {
    icon: Receipt,
    title: "Expense & Receipt Management",
    description:
      "Log business expenses with receipt attachments, AI category suggestions, and real-time net profit impact.",
  },
  {
    icon: Users,
    title: "Customer Profiles & Ledgers",
    description:
      "Track each customer's billed volume, payment history, and outstanding balance from a single clean profile.",
  },
  {
    icon: TrendingUp,
    title: "Profit, Loss & Tax Reports",
    description:
      "Analyze cash flow across custom date periods and export verified revenue, expense, and tax reports as CSV or PDF.",
  },
];

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Set up your workspace",
    description:
      "Configure your business profile, default currency, invoice prefix, and tax preferences in under a minute.",
  },
  {
    step: "02",
    title: "Create invoices & track expenses",
    description:
      "Add customers, issue invoices manually or via Credora Intelligence, attach receipts, and log payments as they arrive.",
  },
  {
    step: "03",
    title: "Analyze & act on real numbers",
    description:
      "Review live revenue vs. expense charts, ask the AI financial assistant questions, and send payment reminders.",
  },
];

export const BENEFITS = [
  {
    icon: Mail,
    title: "Faster collections",
    description:
      "Draft tailored payment reminders with AI, preview every word, and deliver directly via email.",
  },
  {
    icon: BarChart3,
    title: "Real-time cash flow clarity",
    description:
      "Every dashboard KPI and chart is calculated directly from your saved invoices, payments, and expenses.",
  },
  {
    icon: FileSpreadsheet,
    title: "Audit-ready exports",
    description:
      "Download clean PDFs for clients and structured CSV/PDF reports for accounting and tax preparation.",
  },
];

// Clearly marked sample testimonials for product showcase
export const TESTIMONIALS = [
  {
    quote:
      "Credora replaced three separate spreadsheets for our studio. Turning project notes into an itemized invoice takes seconds, and our overdue tracking is finally reliable.",
    author: "Ananya Kapoor",
    title: "Sample Review — Independent Product Designer",
    initials: "AK",
  },
  {
    quote:
      "Having invoices, partial payments, and expenses in one clean interface gives me an accurate net profit view every week without waiting for month-end.",
    author: "David Chen",
    title: "Sample Review — Founder, Northstar Studio",
    initials: "DC",
  },
  {
    quote:
      "The AI financial assistant actually references my real overdue invoices instead of giving generic advice. Every calculation matches our ledger.",
    author: "Priya Nair",
    title: "Sample Review — Fractional Operations Lead",
    initials: "PN",
  },
];

export const FAQS = [
  {
    question: "How does Credora Intelligence generate invoices?",
    answer:
      "Paste a project summary, chat message, or email into Credora Intelligence. It extracts the client, services, quantities, prices, and payment terms into an editable preview. Nothing is saved until you review and confirm.",
  },
  {
    question: "Does the AI financial assistant invent numbers or access other accounts?",
    answer:
      "No. Backend queries are strictly scoped to your authenticated account. Credora computes exact metrics from your MongoDB records first and instructs the AI model to separate calculated facts from suggestions.",
  },
  {
    question: "Can I record partial payments and track overdue invoices?",
    answer:
      "Yes. You can record partial or full payments across Bank Transfer, Card, UPI, Cash, or Other. Remaining balances update automatically, and unpaid invoices past their due date transition to Overdue.",
  },
  {
    question: "What happens if email or AI API keys are not configured yet?",
    answer:
      "Core invoicing, customers, expenses, payments, PDF exports, and financial reports continue working normally. Features requiring external credentials (email sending or live AI calls) clearly report which environment variable needs setup.",
  },
  {
    question: "Can I export my financial data and reports?",
    answer:
      "Yes. You can download individual invoices as PDFs, export financial reports as CSV or PDF, and download a complete JSON archive of your account data from Settings.",
  },
];

export const NAVIGATION_MENU = [
  { id: "dashboard", name: "Overview", icon: LayoutDashboard },
  { id: "invoices", name: "Invoices", icon: FileText },
  { id: "customers", name: "Customers", icon: Users },
  { id: "expenses", name: "Expenses", icon: Receipt },
  { id: "payments", name: "Payments", icon: CreditCard },
  { id: "reports", name: "Reports", icon: BarChart3 },
  { id: "intelligence", name: "Credora Intelligence", icon: Sparkles },
  { id: "notifications", name: "Notifications", icon: Bell },
  { id: "settings", name: "Settings", icon: Settings },
];
