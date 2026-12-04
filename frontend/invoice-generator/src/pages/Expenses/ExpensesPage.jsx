import React, { useEffect, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Edit,
  ExternalLink,
  Loader2,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS, BASE_URL } from "../../utils/apiPaths";
import { useTheme } from "../../context/ThemeContext";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  SUPPORTED_CURRENCIES,
  formatCurrency,
  formatShortDate,
} from "../../utils/helper";
import Button from "../../components/ui/Button";
import InputField from "../../components/ui/InputField";
import SelectField from "../../components/ui/SelectField";
import TextareaField from "../../components/ui/TextareaField";
import ConfirmModal from "../../components/ui/ConfirmModal";

const EMPTY_EXPENSE = {
  expenseDate: new Date().toISOString().split("T")[0],
  merchant: "",
  category: "Other",
  amount: "",
  currency: "USD",
  description: "",
  paymentMethod: "Card",
  notes: "",
  aiSuggestedCategory: "",
  aiConfidence: null,
};

const ExpensesPage = () => {
  const { isDark } = useTheme();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ totalAmount: 0, count: 0, byCategory: [] });
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_EXPENSE);
  const [receiptFile, setReceiptFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.EXPENSES.LIST, {
        params: {
          q: searchTerm,
          category: categoryFilter,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      setExpenses(res.data.expenses || []);
      setSummary(res.data.summary || { totalAmount: 0, count: 0, byCategory: [] });
    } catch {
      toast.error("Failed to fetch expenses.");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, categoryFilter, startDate, endDate]);

  useEffect(() => {
    const t = setTimeout(fetchExpenses, 200);
    return () => clearTimeout(t);
  }, [fetchExpenses]);

  const openCreate = () => {
    setEditing(null);
    setFormData(EMPTY_EXPENSE);
    setReceiptFile(null);
    setAiNote("");
    setModalOpen(true);
  };

  const openEdit = (exp) => {
    setEditing(exp);
    setFormData({
      expenseDate: exp.expenseDate ? new Date(exp.expenseDate).toISOString().split("T")[0] : "",
      merchant: exp.merchant || "",
      category: exp.category || "Other",
      amount: String(exp.amount || ""),
      currency: exp.currency || "USD",
      description: exp.description || "",
      paymentMethod: exp.paymentMethod || "Card",
      notes: exp.notes || "",
      aiSuggestedCategory: exp.aiSuggestedCategory || "",
      aiConfidence: exp.aiConfidence ?? null,
    });
    setReceiptFile(null);
    setAiNote("");
    setModalOpen(true);
  };

  const handleAiCategorise = async () => {
    if (!formData.description.trim() && !formData.merchant.trim()) {
      toast.error("Enter a merchant or description for AI categorization.");
      return;
    }
    setAiLoading(true);
    setAiNote("");
    try {
      const res = await axiosInstance.post(API_PATHS.AI.CATEGORISE_EXPENSE, {
        description: formData.description,
        merchant: formData.merchant,
        amount: formData.amount ? Number(formData.amount) : null,
        date: formData.expenseDate || null,
      });
      const sug = res.data.suggestion;
      setFormData((prev) => ({
        ...prev,
        merchant: prev.merchant || sug.merchant || "",
        category: sug.category || prev.category,
        amount: prev.amount || (sug.extractedAmount ? String(sug.extractedAmount) : ""),
        expenseDate: sug.extractedDate || prev.expenseDate,
        currency: sug.currency || prev.currency,
        aiSuggestedCategory: sug.category,
        aiConfidence: sug.confidence,
      }));
      setAiNote(
        `AI suggested "${sug.category}" (${Math.round((sug.confidence || 0) * 100)}% confidence). ${
          sug.uncertain ? "Flagged as uncertain — please verify before saving. " : ""
        }${sug.reason || ""}`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "AI categorization failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== "") {
          payload.append(k, String(v));
        }
      });
      if (receiptFile) {
        payload.append("receipt", receiptFile);
      }

      const config = { headers: { "Content-Type": "multipart/form-data" } };
      if (editing) {
        await axiosInstance.put(API_PATHS.EXPENSES.UPDATE(editing._id), payload, config);
        toast.success("Expense updated.");
      } else {
        await axiosInstance.post(API_PATHS.EXPENSES.CREATE, payload, config);
        toast.success("Expense recorded.");
      }
      setModalOpen(false);
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save expense.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosInstance.delete(API_PATHS.EXPENSES.DELETE(deleteTarget._id));
      toast.success("Expense deleted.");
      setDeleteTarget(null);
      fetchExpenses();
    } catch {
      toast.error("Failed to delete expense.");
    }
  };

  const resolveReceiptUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${BASE_URL}${url}`;
  };

  return (
    <div className="space-y-6">
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Expense?"
        message={`Remove ${deleteTarget?.merchant} (${formatCurrency(deleteTarget?.amount || 0, deleteTarget?.currency)})?`}
        confirmLabel="Delete"
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {editing ? "Edit Expense" : "Log New Expense"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Merchant / Vendor"
                  name="merchant"
                  required
                  value={formData.merchant}
                  onChange={(e) => setFormData({ ...formData, merchant: e.target.value })}
                  placeholder="e.g. AWS, Figma, Uber"
                />
                <InputField
                  label="Date"
                  name="expenseDate"
                  type="date"
                  required
                  value={formData.expenseDate}
                  onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <InputField
                  label="Amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
                <SelectField
                  label="Currency"
                  name="currency"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  options={SUPPORTED_CURRENCIES}
                />
                <SelectField
                  label="Method"
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  options={PAYMENT_METHODS}
                />
              </div>

              <TextareaField
                label="Description"
                name="description"
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what this expense was for..."
              />

              <div className="flex items-end gap-2">
                <SelectField
                  label="Category"
                  name="category"
                  className="flex-1"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  options={EXPENSE_CATEGORIES}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAiCategorise}
                  isLoading={aiLoading}
                  icon={Sparkles}
                >
                  Suggest with AI
                </Button>
              </div>

              {aiNote && (
                <div className="p-2.5 rounded-lg bg-[#3157D5]/10 border border-[#3157D5]/20 text-xs text-slate-700 dark:text-slate-200">
                  {aiNote}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Receipt Attachment (JPEG, PNG, WebP, PDF — max 5MB)
                </label>
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#E2E8F0] dark:border-slate-700 cursor-pointer text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <Upload className="w-4 h-4 text-[#3157D5]" />
                  <span>{receiptFile ? receiptFile.name : "Choose receipt file..."}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <TextareaField
                label="Notes"
                name="notes"
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving}>
                {editing ? "Update Expense" : "Save Expense"}
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Expenses</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track business spending, attach receipts, and monitor category budgets.
          </p>
        </div>
        <Button onClick={openCreate} icon={Plus}>
          Add Expense
        </Button>
      </div>

      {/* Summary & Category Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Filtered Expense Total
            </p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
              {formatCurrency(summary.totalAmount || 0)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{summary.count} expense records</p>
          </div>

          <div className="mt-5 space-y-2">
            {(summary.byCategory || []).slice(0, 4).map((cat) => (
              <div key={cat.category} className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">{cat.category}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(cat.total)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Spend by Category
          </h2>
          {(summary.byCategory || []).length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              Add expenses to see category distribution.
            </div>
          ) : (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#1E293B" : "#E2E8F0"} />
                  <XAxis dataKey="category" tick={{ fill: isDark ? "#94A3B8" : "#64748B", fontSize: 11 }} />
                  <YAxis tick={{ fill: isDark ? "#94A3B8" : "#64748B", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
                      borderColor: isDark ? "#334155" : "#E2E8F0",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="total"
                    name="Amount"
                    fill="#3157D5"
                    barSize={44}
                    isAnimationActive={false}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Expense Table */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search merchant or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 text-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
          >
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 px-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 px-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="w-7 h-7 animate-spin text-[#3157D5]" />
          </div>
        ) : expenses.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <Receipt className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">No expenses found</p>
            <Button size="small" onClick={openCreate} icon={Plus} className="mt-4">
              Log Expense
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Merchant</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Method</th>
                  <th className="px-4 py-3 text-left">Receipt</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {expenses.map((exp) => (
                  <tr key={exp._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatShortDate(exp.expenseDate)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{exp.merchant}</p>
                      {exp.description && (
                        <p className="text-xs text-slate-500 truncate max-w-xs">{exp.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {exp.paymentMethod}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {exp.receiptUrl ? (
                        <a
                          href={resolveReceiptUrl(exp.receiptUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#3157D5] dark:text-[#8CA0FF] hover:underline"
                        >
                          View <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                      {formatCurrency(exp.amount, exp.currency)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(exp)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exp)}
                        className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpensesPage;
