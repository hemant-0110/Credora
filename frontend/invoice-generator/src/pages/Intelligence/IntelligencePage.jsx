import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  FileSearch,
  FileText,
  Loader2,
  Receipt,
  Send,
  Sparkles,
  TrendingUp,
  Upload,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { EXPENSE_CATEGORIES, formatCurrency } from "../../utils/helper";
import Button from "../../components/ui/Button";
import InputField from "../../components/ui/InputField";
import SelectField from "../../components/ui/SelectField";
import TextareaField from "../../components/ui/TextareaField";
import AIInsightsCard from "../../components/AIInsightsCard";

const TABS = [
  { id: "assistant", label: "Financial Assistant", icon: Bot },
  { id: "invoice", label: "AI Invoice Generator", icon: FileText },
  { id: "expense", label: "Expense Categorization", icon: Receipt },
  { id: "document", label: "Document Extraction", icon: FileSearch },
  { id: "insights", label: "Financial Insights", icon: TrendingUp },
];

const SUGGESTED_QUESTIONS = [
  "How much revenue did I generate this month?",
  "Which invoices are overdue?",
  "Who owes me the most money?",
  "What were my biggest expenses?",
  "Compare this month with last month.",
  "Summarise my financial performance.",
];

const IntelligencePage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("assistant");
  const [aiStatus, setAiStatus] = useState(null);

  // Assistant state
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [asking, setAsking] = useState(false);

  // AI Invoice state
  const [invoicePrompt, setInvoicePrompt] = useState("");
  const [generatingInv, setGeneratingInv] = useState(false);
  const [invoicePreview, setInvoicePreview] = useState(null);

  // Expense categorization state
  const [expInput, setExpInput] = useState({ description: "", merchant: "", amount: "" });
  const [categorising, setCategorising] = useState(false);
  const [expSuggestion, setExpSuggestion] = useState(null);
  const [savingExp, setSavingExp] = useState(false);

  // Document extraction state
  const [docFile, setDocFile] = useState(null);
  const [docText, setDocText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractedDoc, setExtractedDoc] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(API_PATHS.AI.STATUS)
      .then((res) => setAiStatus(res.data))
      .catch(() => {});
  }, []);

  const handleAskAssistant = async (qOverride) => {
    const qText = (qOverride ?? question).trim();
    if (!qText) return;
    setAsking(true);
    setMessages((prev) => [...prev, { role: "user", text: qText }]);
    if (!qOverride) setQuestion("");

    try {
      const res = await axiosInstance.post(API_PATHS.AI.FINANCIAL_ASSISTANT, {
        question: qText,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.data.answer,
          verifiedFacts: res.data.verifiedFacts,
          disclaimer: res.data.aiDisclaimer,
        },
      ]);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to query assistant.";
      setMessages((prev) => [...prev, { role: "error", text: msg }]);
    } finally {
      setAsking(false);
    }
  };

  const handleGenerateInvoice = async () => {
    if (!invoicePrompt.trim()) {
      toast.error("Enter a description first.");
      return;
    }
    setGeneratingInv(true);
    setInvoicePreview(null);
    try {
      const res = await axiosInstance.post(API_PATHS.AI.GENERATE_INVOICE, {
        text: invoicePrompt,
      });
      setInvoicePreview(res.data.preview || res.data);
      toast.success("Preview extracted. Review and edit before saving.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to extract invoice.");
    } finally {
      setGeneratingInv(false);
    }
  };

  const handleCategoriseExpense = async (e) => {
    e.preventDefault();
    setCategorising(true);
    setExpSuggestion(null);
    try {
      const res = await axiosInstance.post(API_PATHS.AI.CATEGORISE_EXPENSE, {
        description: expInput.description,
        merchant: expInput.merchant,
        amount: expInput.amount ? Number(expInput.amount) : null,
      });
      setExpSuggestion(res.data.suggestion);
    } catch (err) {
      toast.error(err.response?.data?.message || "Categorization failed.");
    } finally {
      setCategorising(false);
    }
  };

  const handleConfirmSaveExpense = async () => {
    if (!expSuggestion) return;
    const amountVal = Number(expSuggestion.extractedAmount || expInput.amount || 0);
    if (amountVal <= 0) {
      toast.error("Please specify a valid expense amount before saving.");
      return;
    }
    setSavingExp(true);
    try {
      await axiosInstance.post(API_PATHS.EXPENSES.CREATE, {
        merchant: expSuggestion.merchant || expInput.merchant || "Vendor",
        category: expSuggestion.category || "Other",
        amount: amountVal,
        currency: expSuggestion.currency || "USD",
        expenseDate: expSuggestion.extractedDate || new Date().toISOString().split("T")[0],
        description: expInput.description,
        aiSuggestedCategory: expSuggestion.category,
        aiConfidence: expSuggestion.confidence,
      });
      toast.success("Expense confirmed and saved!");
      setExpSuggestion(null);
      setExpInput({ description: "", merchant: "", amount: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save expense.");
    } finally {
      setSavingExp(false);
    }
  };

  const handleExtractDocument = async (e) => {
    e.preventDefault();
    if (!docFile && !docText.trim()) {
      toast.error("Upload a receipt/invoice or paste document text.");
      return;
    }
    setExtracting(true);
    setExtractedDoc(null);
    try {
      const formData = new FormData();
      if (docFile) formData.append("document", docFile);
      if (docText.trim()) formData.append("text", docText.trim());
      const res = await axiosInstance.post(API_PATHS.AI.EXTRACT_DOCUMENT, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setExtractedDoc(res.data.extracted);
      toast.success("Document extracted! Review details below.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Document extraction failed.");
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveExtractedAsExpense = async () => {
    if (!extractedDoc) return;
    if ((extractedDoc.total || 0) <= 0) {
      toast.error("Total must be greater than 0 to save as expense.");
      return;
    }
    try {
      await axiosInstance.post(API_PATHS.EXPENSES.CREATE, {
        merchant: extractedDoc.vendor || "Unknown Vendor",
        category: extractedDoc.suggestedCategory || "Other",
        amount: extractedDoc.total,
        currency: extractedDoc.currency || "USD",
        expenseDate: extractedDoc.date || new Date().toISOString().split("T")[0],
        description: (extractedDoc.lineItems || []).map((i) => i.name).join(", "),
        aiSuggestedCategory: extractedDoc.suggestedCategory,
      });
      toast.success("Extracted document saved as expense!");
      setExtractedDoc(null);
      setDocFile(null);
      setDocText("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save expense.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#3157D5]" />
            Credora Intelligence
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            AI-assisted invoicing, data-grounded Q&A, expense categorization, and receipt extraction.
          </p>
        </div>
        {aiStatus && (
          <span
            className={`px-3 py-1 rounded-lg text-xs font-medium border ${
              aiStatus.configured
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
            }`}
          >
            {aiStatus.configured
              ? `Active Provider: ${aiStatus.provider.toUpperCase()} (${aiStatus.model})`
              : "AI Credentials Not Configured"}
          </span>
        )}
      </div>

      {aiStatus && !aiStatus.configured && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">AI API Key Required</p>
            <p className="mt-1">
              Set <code className="font-mono">GEMINI_API_KEY</code> (or{" "}
              <code className="font-mono">GROQ_API_KEY</code>) in{" "}
              <code className="font-mono">backend/.env</code> and restart the backend server to
              enable live AI extraction and assistant responses.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "bg-[#3157D5] text-white"
                  : "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. Financial Assistant */}
      {activeTab === "assistant" && (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAskAssistant(q)}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 hover:border-[#3157D5] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="space-y-3 min-h-[260px] max-h-[460px] overflow-y-auto p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-[#E2E8F0] dark:border-slate-800">
            {messages.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center text-xs text-slate-500">
                <Bot className="w-8 h-8 text-[#3157D5] mb-2" />
                <p className="font-medium text-slate-700 dark:text-slate-300">
                  Ask anything about your Credora finances
                </p>
                <p className="mt-1 max-w-md">
                  Responses are strictly grounded in your authenticated account's invoices,
                  payments, expenses, and customer records.
                </p>
              </div>
            ) : (
              messages.map((m, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-xl text-sm ${
                    m.role === "user"
                      ? "bg-[#3157D5] text-white ml-auto max-w-xl"
                      : m.role === "error"
                      ? "bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 max-w-2xl"
                      : "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 max-w-3xl"
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed space-y-1">
                    {String(m.text || "")
                      .split("\n")
                      .map((line, lineIdx) => {
                        const parts = line.split(/(\*\*.*?\*\*)/g);
                        return (
                          <p key={lineIdx}>
                            {parts.map((part, pIdx) =>
                              part.startsWith("**") && part.endsWith("**") ? (
                                <strong key={pIdx}>{part.slice(2, -2)}</strong>
                              ) : (
                                part
                              )
                            )}
                          </p>
                        );
                      })}
                  </div>
                  {m.disclaimer && (
                    <p className="text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {m.disclaimer}
                    </p>
                  )}
                </div>
              ))
            )}
            {asking && (
              <div className="flex items-center gap-2 text-xs text-slate-500 p-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#3157D5]" /> Querying your ledger...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAssistant();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about your revenue, overdue invoices, expenses, or top clients..."
              className="flex-1 h-10 px-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <Button type="submit" isLoading={asking} icon={Send}>
              Ask
            </Button>
          </form>
        </div>
      )}

      {/* 2. AI Invoice Generator */}
      {activeTab === "invoice" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold">Describe the Invoice</h2>
            <TextareaField
              name="invoicePrompt"
              rows={6}
              value={invoicePrompt}
              onChange={(e) => setInvoicePrompt(e.target.value)}
              placeholder="Create an invoice for website development for ABC Solutions. The project costs ₹35,000 and payment is due within 15 days."
            />
            <Button onClick={handleGenerateInvoice} isLoading={generatingInv} icon={Sparkles}>
              Generate Structured Preview
            </Button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-4">Extracted Preview (Confirmation Required)</h2>
            {!invoicePreview ? (
              <p className="text-xs text-slate-500 py-12 text-center">
                Generate an invoice preview on the left to review and edit before saving.
              </p>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] dark:bg-slate-800/50 p-3 rounded-lg">
                  <div>
                    <span className="text-slate-500">Client:</span>{" "}
                    <strong>{invoicePreview.clientName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Terms:</span>{" "}
                    <strong>{invoicePreview.paymentTerms}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Currency:</span>{" "}
                    <strong>{invoicePreview.currency}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Due Date:</span>{" "}
                    <strong>{invoicePreview.dueDate}</strong>
                  </div>
                </div>

                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-xs">
                  {(invoicePreview.items || []).map((it, idx) => (
                    <div key={idx} className="py-2 flex justify-between">
                      <span>
                        {it.name} ({it.quantity} × {formatCurrency(it.unitPrice, invoicePreview.currency)})
                      </span>
                      <strong>{formatCurrency(it.total, invoicePreview.currency)}</strong>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between font-bold border-t border-[#E2E8F0] dark:border-slate-800 pt-3">
                  <span>Total</span>
                  <span>{formatCurrency(invoicePreview.total, invoicePreview.currency)}</span>
                </div>

                <Button
                  onClick={() => navigate("/invoices/new", { state: { aiData: invoicePreview } })}
                  icon={CheckCircle2}
                  className="w-full"
                >
                  Review & Edit in Invoice Builder
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Expense Categorization */}
      {activeTab === "expense" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCategoriseExpense}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold">Expense Text or Transaction Description</h2>
            <TextareaField
              label="Description / Bank Statement Line"
              name="expDesc"
              rows={4}
              value={expInput.description}
              onChange={(e) => setExpInput({ ...expInput, description: e.target.value })}
              placeholder="e.g., Monthly Figma Professional plan $45 on Oct 12"
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Merchant Hint (Optional)"
                name="expMerchant"
                value={expInput.merchant}
                onChange={(e) => setExpInput({ ...expInput, merchant: e.target.value })}
              />
              <InputField
                label="Amount Hint (Optional)"
                name="expAmount"
                type="number"
                step="0.01"
                value={expInput.amount}
                onChange={(e) => setExpInput({ ...expInput, amount: e.target.value })}
              />
            </div>
            <Button type="submit" isLoading={categorising} icon={Sparkles}>
              Analyze & Categorize
            </Button>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-4">AI Suggestion (Confirm Before Saving)</h2>
            {!expSuggestion ? (
              <p className="text-xs text-slate-500 py-12 text-center">
                Submit an expense description to preview suggested category and merchant.
              </p>
            ) : (
              <div className="space-y-3.5">
                {expSuggestion.uncertain && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                    Flagged as uncertain ({Math.round((expSuggestion.confidence || 0) * 100)}%
                    confidence). Please verify fields below.
                  </div>
                )}
                <InputField
                  label="Merchant"
                  name="sugMerchant"
                  value={expSuggestion.merchant}
                  onChange={(e) =>
                    setExpSuggestion({ ...expSuggestion, merchant: e.target.value })
                  }
                />
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="Category"
                    name="sugCategory"
                    value={expSuggestion.category}
                    onChange={(e) =>
                      setExpSuggestion({ ...expSuggestion, category: e.target.value })
                    }
                    options={EXPENSE_CATEGORIES}
                  />
                  <InputField
                    label="Amount"
                    name="sugAmount"
                    type="number"
                    step="0.01"
                    value={expSuggestion.extractedAmount ?? expInput.amount ?? ""}
                    onChange={(e) =>
                      setExpSuggestion({
                        ...expSuggestion,
                        extractedAmount: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <p className="text-xs text-slate-500">{expSuggestion.reason}</p>
                <Button onClick={handleConfirmSaveExpense} isLoading={savingExp} icon={CheckCircle2}>
                  Confirm & Save Expense
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Document Extraction */}
      {activeTab === "document" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleExtractDocument}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold">Upload Receipt / Invoice or Paste Text</h2>
            <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-[#E2E8F0] dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 text-center">
              <Upload className="w-6 h-6 text-[#3157D5] mb-2" />
              <span className="text-xs font-medium">
                {docFile ? docFile.name : "Click to upload JPEG, PNG, WebP, or PDF (max 5MB)"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <TextareaField
              label="Or Paste Receipt / Invoice Text"
              name="docText"
              rows={4}
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              placeholder="Vendor, date, line items, tax, and total..."
            />
            <Button type="submit" isLoading={extracting} icon={FileSearch}>
              Extract Structured Data
            </Button>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-4">Extracted Record (Verify Before Saving)</h2>
            {!extractedDoc ? (
              <p className="text-xs text-slate-500 py-12 text-center">
                Upload a receipt or paste text to extract vendor, total, tax, and line items.
              </p>
            ) : (
              <div className="space-y-3 text-sm">
                {extractedDoc.uncertainFields?.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                    Verify fields: {extractedDoc.uncertainFields.join(", ")}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] dark:bg-slate-800/50 p-3 rounded-lg">
                  <div>
                    <span className="text-slate-500">Vendor:</span>{" "}
                    <strong>{extractedDoc.vendor}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Date:</span>{" "}
                    <strong>{extractedDoc.date || "Unknown"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Total:</span>{" "}
                    <strong>{formatCurrency(extractedDoc.total, extractedDoc.currency)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Tax:</span>{" "}
                    <strong>{formatCurrency(extractedDoc.tax || 0, extractedDoc.currency)}</strong>
                  </div>
                </div>
                {extractedDoc.lineItems?.length > 0 && (
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-slate-500">Line Items</p>
                    {extractedDoc.lineItems.map((li, i) => (
                      <div key={i} className="flex justify-between">
                        <span>
                          {li.name} × {li.quantity}
                        </span>
                        <span>{formatCurrency(li.unitPrice, extractedDoc.currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <Button onClick={handleSaveExtractedAsExpense} icon={CheckCircle2}>
                  Confirm & Save as Expense
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Insights */}
      {activeTab === "insights" && <AIInsightsCard />}
    </div>
  );
};

export default IntelligencePage;
