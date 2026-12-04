import { useEffect, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  FileText,
  Loader2,
  Plus,
  Receipt,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useTheme } from "../../context/ThemeContext";
import {
  formatCurrency,
  formatShortDate,
  getStatusBadgeClass,
} from "../../utils/helper";
import Button from "../../components/ui/Button";
import AIInsightsCard from "../../components/AIInsightsCard";

const PIE_COLORS = ["#16A34A", "#3157D5", "#6478F2", "#D97706", "#DC2626", "#94A3B8"];

const RANGE_OPTIONS = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "year", label: "This year" },
  { id: "custom", label: "Custom" },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();

  const [range, setRange] = useState("30d");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOverview = useCallback(async () => {
    if (range === "custom" && (!startDate || !endDate)) return;
    setLoading(true);
    setError("");
    try {
      const params = { range };
      if (range === "custom") {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await axiosInstance.get(API_PATHS.REPORTS.OVERVIEW, { params });
      setOverview(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const gridStroke = isDark ? "#1E293B" : "#E2E8F0";
  const axisTick = isDark ? "#94A3B8" : "#64748B";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
    borderColor: isDark ? "#334155" : "#E2E8F0",
    borderRadius: "10px",
    color: isDark ? "#F8FAFC" : "#111827",
    fontSize: "12px",
  };

  if (loading && !overview) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-[#3157D5]" />
      </div>
    );
  }

  const currency = overview?.currency || "USD";
  const kpis = overview?.kpis || {};
  const charts = overview?.charts || {};

  const kpiCards = [
    {
      label: "Collected Revenue",
      value: formatCurrency(kpis.totalRevenue || 0, currency),
      sub: `${kpis.revenueGrowthPct >= 0 ? "+" : ""}${kpis.revenueGrowthPct || 0}% vs prior period`,
      icon: DollarSign,
      tone: "text-[#3157D5] bg-[#3157D5]/10",
    },
    {
      label: "Outstanding Invoices",
      value: formatCurrency(kpis.totalOutstandingInvoices || 0, currency),
      sub: `${kpis.pendingPaymentsCount || 0} pending • ${kpis.overdueInvoicesCount || 0} overdue`,
      icon: Clock,
      tone: "text-[#D97706] bg-amber-500/10",
    },
    {
      label: "Total Expenses",
      value: formatCurrency(kpis.totalExpenses || 0, currency),
      sub: "Recorded business spend",
      icon: Receipt,
      tone: "text-[#DC2626] bg-red-500/10",
    },
    {
      label: "Net Profit",
      value: formatCurrency(kpis.netProfit || 0, currency),
      sub: `This month: ${formatCurrency(kpis.monthlyRevenue || 0, currency)}`,
      icon: TrendingUp,
      tone:
        (kpis.netProfit || 0) >= 0
          ? "text-[#16A34A] bg-emerald-500/10"
          : "text-[#DC2626] bg-red-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Date Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Financial Overview</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Live metrics calculated directly from your Credora records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  range === opt.id
                    ? "bg-[#3157D5] text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {range === "custom" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
          )}

          <Button onClick={() => navigate("/invoices/new")} icon={Plus} size="small">
            New Invoice
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Onboarding Empty State for New Accounts */}
      {overview && !overview.hasAnyData ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#3157D5]/10 text-[#3157D5] flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Welcome to Credora — Your Workspace is Ready
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto mt-2">
            You have no invoices, expenses, or customers yet. Complete these quick steps to see real
            financial metrics and interactive charts populate automatically.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mt-8 text-left">
            <button
              type="button"
              onClick={() => navigate("/settings")}
              className="p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#3157D5] bg-[#F8FAFC] dark:bg-slate-800/50 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 text-[#3157D5] mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                1. Configure Business Profile
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Set your currency, business address, tax ID, and invoice numbering.
              </p>
            </button>
            <button
              type="button"
              onClick={() => navigate("/customers")}
              className="p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#3157D5] bg-[#F8FAFC] dark:bg-slate-800/50 transition-colors cursor-pointer"
            >
              <Users className="w-5 h-5 text-[#3157D5] mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                2. Add Your First Customer
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Save client billing info to track billed revenue and balances.
              </p>
            </button>
            <button
              type="button"
              onClick={() => navigate("/invoices/new")}
              className="p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#3157D5] bg-[#F8FAFC] dark:bg-slate-800/50 transition-colors cursor-pointer"
            >
              <FileText className="w-5 h-5 text-[#3157D5] mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                3. Issue Your First Invoice
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Create manually or draft with Credora Intelligence in seconds.
              </p>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpiCards.map((card, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.label}
                  </span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.tone}`}>
                    <card.icon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                  {card.value}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.sub}</p>
              </div>
            ))}
          </div>

          {/* Secondary Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Monthly Revenue</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(kpis.monthlyRevenue || 0, currency)}
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Pending Payments</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(kpis.pendingPaymentsAmount || 0, currency)} ({kpis.pendingPaymentsCount || 0})
                </p>
              </div>
              <CreditCard className="w-4 h-4 text-[#3157D5]" />
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Overdue Invoices</p>
                <p className="text-sm font-semibold text-[#DC2626]">
                  {formatCurrency(kpis.overdueInvoicesAmount || 0, currency)} ({kpis.overdueInvoicesCount || 0})
                </p>
              </div>
              <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Active Customers</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {kpis.customerCount || 0} clients • {kpis.totalInvoicesCount || 0} invoices
                </p>
              </div>
              <Users className="w-4 h-4 text-[#6478F2]" />
            </div>
          </div>

          {/* Charts Grid: 5 Interactive Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Revenue vs Expenses */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Revenue vs. Expenses
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.revenueVsExpenses || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="month" tick={{ fill: axisTick, fontSize: 11 }} />
                    <YAxis tick={{ fill: axisTick, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="revenue" name="Collected Revenue" fill="#3157D5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#DC2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Monthly Income */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Monthly Income vs. Invoiced
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlyIncome || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="month" tick={{ fill: axisTick, fontSize: 11 }} />
                    <YAxis tick={{ fill: axisTick, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Area
                      type="monotone"
                      dataKey="invoiced"
                      name="Invoiced"
                      stroke="#6478F2"
                      fill="#6478F2"
                      fillOpacity={0.18}
                    />
                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Collected"
                      stroke="#16A34A"
                      fill="#16A34A"
                      fillOpacity={0.22}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Payment Status Breakdown */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Invoice Status Breakdown
              </h3>
              {(charts.paymentStatusBreakdown || []).length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No invoices recorded yet.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.paymentStatusBreakdown}
                        dataKey="amount"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={3}
                      >
                        {charts.paymentStatusBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* 4. Expense Categories */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Expense Categories (Selected Period)
              </h3>
              {(charts.expenseCategories || []).length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No expenses logged in this period.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.expenseCategories} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis type="number" tick={{ fill: axisTick, fontSize: 11 }} />
                      <YAxis
                        dataKey="category"
                        type="category"
                        width={88}
                        tick={{ fill: axisTick, fontSize: 11 }}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="amount" name="Spend" fill="#D97706" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* 5. Outstanding Payment Trends */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              Outstanding Payment Trends
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.outstandingTrends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="month" tick={{ fill: axisTick, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisTick, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="outstanding"
                    name="Uncollected Balance"
                    stroke="#D97706"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Insights */}
          <AIInsightsCard />

          {/* Bottom Grid: Recent Invoices, Recent Transactions, Top Customers */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Recent Invoices */}
            <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Invoices
                </h3>
                <Button variant="ghost" size="small" onClick={() => navigate("/invoices")}>
                  View all
                </Button>
              </div>
              {(overview?.recentInvoices || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No invoices yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3 text-left font-medium">Invoice</th>
                        <th className="px-5 py-3 text-left font-medium">Client</th>
                        <th className="px-5 py-3 text-left font-medium">Status</th>
                        <th className="px-5 py-3 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {overview.recentInvoices.map((inv) => (
                        <tr
                          key={inv._id}
                          onClick={() => navigate(`/invoices/${inv._id}`)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                        >
                          <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                            {inv.billTo?.clientName}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-md border ${getStatusBadgeClass(
                                inv.status
                              )}`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-medium text-slate-900 dark:text-white">
                            {formatCurrency(inv.total, inv.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent Transactions & Top Customers */}
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Recent Transactions
                </h3>
                {(overview?.recentTransactions || []).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No transactions yet.</p>
                ) : (
                  <div className="space-y-3">
                    {overview.recentTransactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              tx.kind === "payment"
                                ? "bg-emerald-500/10 text-[#16A34A]"
                                : "bg-red-500/10 text-[#DC2626]"
                            }`}
                          >
                            {tx.kind === "payment" ? (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-white truncate">
                              {tx.title}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 truncate">
                              {tx.subtitle} • {formatShortDate(tx.date)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            tx.kind === "payment"
                              ? "text-[#16A34A]"
                              : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {tx.kind === "payment" ? "+" : "-"}
                          {formatCurrency(tx.amount, tx.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Top Customers
                </h3>
                {(overview?.topCustomers || []).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No customer revenue yet.</p>
                ) : (
                  <div className="space-y-3">
                    {overview.topCustomers.map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white truncate">
                            {c.name}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {c.invoiceCount} invoice{c.invoiceCount === 1 ? "" : "s"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(c.totalBilled, currency)}
                          </p>
                          {c.outstanding > 0 && (
                            <p className="text-[11px] text-[#D97706]">
                              Due: {formatCurrency(c.outstanding, currency)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
