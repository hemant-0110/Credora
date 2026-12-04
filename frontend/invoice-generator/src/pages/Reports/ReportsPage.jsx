import React, { useEffect, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Download, FileSpreadsheet, Info, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useTheme } from "../../context/ThemeContext";
import {
  SUPPORTED_CURRENCIES,
  formatCurrency,
  formatShortDate,
  getStatusBadgeClass,
} from "../../utils/helper";
import Button from "../../components/ui/Button";

const REPORT_TABS = [
  { id: "profit-loss", label: "Profit & Loss" },
  { id: "revenue", label: "Revenue Report" },
  { id: "expenses", label: "Expense Report" },
  { id: "outstanding", label: "Outstanding Invoices" },
  { id: "customers", label: "Customer Revenue" },
  { id: "monthly", label: "Monthly Summary" },
  { id: "tax", label: "Tax Summary" },
];

const ReportsPage = () => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState("profit-loss");
  const [range, setRange] = useState("year");
  const [currency, setCurrency] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [pnl, setPnl] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [expenses, setExpenses] = useState(null);
  const [detailed, setDetailed] = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = { range, currency };
      const [pnlRes, revRes, expRes, detRes] = await Promise.all([
        axiosInstance.get(API_PATHS.REPORTS.PROFIT_LOSS, { params }),
        axiosInstance.get(API_PATHS.REPORTS.REVENUE, { params }),
        axiosInstance.get(API_PATHS.REPORTS.EXPENSES, { params }),
        axiosInstance.get(API_PATHS.REPORTS.DETAILED, { params }),
      ]);
      setPnl(pnlRes.data);
      setRevenue(revRes.data);
      setExpenses(expRes.data);
      setDetailed(detRes.data);
    } catch {
      toast.error("Failed to load financial reports.");
    } finally {
      setLoading(false);
    }
  }, [range, currency]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleExport = async (format) => {
    const exportType =
      activeTab === "expenses"
        ? "expenses"
        : activeTab === "revenue"
        ? "revenue"
        : activeTab === "outstanding"
        ? "outstanding"
        : "profit-loss";

    try {
      const res = await axiosInstance.get(API_PATHS.REPORTS.EXPORT, {
        params: { type: exportType, format, range, currency },
        responseType: "blob",
      });
      const mime = format === "pdf" ? "application/pdf" : "text/csv";
      const url = window.URL.createObjectURL(new Blob([res.data], { type: mime }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `credora-${exportType}-report.${format}`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${format.toUpperCase()} report.`);
    } catch {
      toast.error("Failed to export report.");
    }
  };

  const displayCurrency = currency === "ALL" ? "USD" : currency;
  const gridStroke = isDark ? "#1E293B" : "#E2E8F0";
  const axisTick = isDark ? "#94A3B8" : "#64748B";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
    borderColor: isDark ? "#334155" : "#E2E8F0",
    borderRadius: "8px",
    fontSize: "12px",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Financial Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Period-compared summaries computed directly from your saved database records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="h-9 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="year">This year</option>
            <option value="all">All time</option>
          </select>

          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="h-9 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <option value="ALL">All Currencies</option>
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <Button variant="secondary" size="small" onClick={() => handleExport("csv")} icon={FileSpreadsheet}>
            Export CSV
          </Button>
          <Button size="small" onClick={() => handleExport("pdf")} icon={Download}>
            Download PDF
          </Button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-[#3157D5] text-white"
                : "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#3157D5]" />
        </div>
      ) : (
        <>
          {(activeTab === "profit-loss" || activeTab === "monthly") && pnl && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Collected Revenue</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {formatCurrency(pnl.summary.revenue, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Total Expenses</p>
                  <p className="text-2xl font-bold text-[#DC2626] mt-1">
                    {formatCurrency(pnl.summary.expenses, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Net Profit</p>
                  <p className="text-2xl font-bold text-[#16A34A] mt-1">
                    {formatCurrency(pnl.summary.netProfit, displayCurrency)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Prior period: {formatCurrency(pnl.summary.previousNetProfit, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Profit Margin</p>
                  <p className="text-2xl font-bold text-[#3157D5] mt-1">
                    {pnl.summary.profitMarginPct}%
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <h2 className="text-sm font-semibold mb-4">Monthly Revenue, Expenses & Net Profit</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pnl.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis dataKey="month" tick={{ fill: axisTick, fontSize: 11 }} />
                      <YAxis tick={{ fill: axisTick, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="revenue" name="Collected Revenue" fill="#3157D5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" name="Expenses" fill="#DC2626" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="netProfit" name="Net Profit" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === "revenue" && revenue && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Total Invoiced</p>
                  <p className="text-xl font-bold mt-1">
                    {formatCurrency(revenue.totals.invoiced, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Total Collected</p>
                  <p className="text-xl font-bold text-[#16A34A] mt-1">
                    {formatCurrency(revenue.totals.collected, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Outstanding</p>
                  <p className="text-xl font-bold text-[#D97706] mt-1">
                    {formatCurrency(revenue.totals.outstanding, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Period Growth</p>
                  <p className="text-xl font-bold text-[#3157D5] mt-1">
                    {revenue.totals.growthPct >= 0 ? "+" : ""}
                    {revenue.totals.growthPct}%
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenue.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="month" tick={{ fill: axisTick, fontSize: 11 }} />
                    <YAxis tick={{ fill: axisTick, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Line type="monotone" dataKey="invoiced" name="Invoiced" stroke="#6478F2" strokeWidth={2} />
                    <Line type="monotone" dataKey="revenue" name="Collected" stroke="#16A34A" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "expenses" && expenses && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Total Expenses</p>
                  <p className="text-2xl font-bold text-[#DC2626] mt-1">
                    {formatCurrency(expenses.totals.totalExpenses, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Previous Period</p>
                  <p className="text-2xl font-bold mt-1">
                    {formatCurrency(expenses.totals.previousExpenses, displayCurrency)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs text-slate-500">Transactions</p>
                  <p className="text-2xl font-bold mt-1">{expenses.totals.count}</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-5 py-3 text-left">Category</th>
                      <th className="px-5 py-3 text-right">Count</th>
                      <th className="px-5 py-3 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {expenses.byCategory.map((c) => (
                      <tr key={c.category}>
                        <td className="px-5 py-3 font-medium">{c.category}</td>
                        <td className="px-5 py-3 text-right">{c.count}</td>
                        <td className="px-5 py-3 text-right font-semibold">
                          {formatCurrency(c.total, displayCurrency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "outstanding" && detailed && (
            <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#E2E8F0] dark:border-slate-800 flex justify-between items-center">
                <h2 className="text-sm font-semibold">
                  Outstanding Invoices ({detailed.outstanding.count})
                </h2>
                <span className="text-sm font-bold text-[#D97706]">
                  Total Due: {formatCurrency(detailed.outstanding.totalBalance, displayCurrency)}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-5 py-3 text-left">Invoice</th>
                      <th className="px-5 py-3 text-left">Client</th>
                      <th className="px-5 py-3 text-left">Due Date</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-right">Balance Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {detailed.outstanding.invoices.map((inv) => (
                      <tr key={inv._id}>
                        <td className="px-5 py-3 font-medium">{inv.invoiceNumber}</td>
                        <td className="px-5 py-3">{inv.billTo?.clientName}</td>
                        <td className="px-5 py-3 text-xs">{formatShortDate(inv.dueDate)}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-xs border ${getStatusBadgeClass(
                              inv.status
                            )}`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold">
                          {formatCurrency(inv.balanceDue, inv.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "customers" && detailed && (
            <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 text-left">Customer</th>
                    <th className="px-5 py-3 text-right">Invoices</th>
                    <th className="px-5 py-3 text-right">Billed</th>
                    <th className="px-5 py-3 text-right">Collected</th>
                    <th className="px-5 py-3 text-right">Outstanding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {detailed.customerRevenue.map((c, idx) => (
                    <tr key={idx}>
                      <td className="px-5 py-3 font-medium">{c.customerName}</td>
                      <td className="px-5 py-3 text-right">{c.invoiceCount}</td>
                      <td className="px-5 py-3 text-right">
                        {formatCurrency(c.totalBilled, displayCurrency)}
                      </td>
                      <td className="px-5 py-3 text-right text-[#16A34A]">
                        {formatCurrency(c.totalPaid, displayCurrency)}
                      </td>
                      <td className="px-5 py-3 text-right text-[#D97706]">
                        {formatCurrency(c.outstandingBalance, displayCurrency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "tax" && detailed && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <p className="text-xs text-slate-500">Taxable Subtotal</p>
                <p className="text-2xl font-bold mt-1">
                  {formatCurrency(detailed.taxSummary.taxableSubtotal, displayCurrency)}
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <p className="text-xs text-slate-500">Total Tax Billed</p>
                <p className="text-2xl font-bold text-[#3157D5] mt-1">
                  {formatCurrency(detailed.taxSummary.totalTaxBilled, displayCurrency)}
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <p className="text-xs text-slate-500">Tax on Paid Invoices</p>
                <p className="text-2xl font-bold text-[#16A34A] mt-1">
                  {formatCurrency(detailed.taxSummary.taxOnPaidInvoices, displayCurrency)}
                </p>
              </div>
            </div>
          )}

          {/* Calculation Rules Note */}
          {pnl?.calculationRules && (
            <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
              <Info className="w-4 h-4 text-[#3157D5] flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-white">Calculation Rules</p>
                <p>Revenue: {pnl.calculationRules.revenue}</p>
                <p>Expenses: {pnl.calculationRules.expenses}</p>
                <p>Net Profit: {pnl.calculationRules.netProfit}</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReportsPage;
