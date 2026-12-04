import React, { useEffect, useState, useCallback } from "react";
import {
  Copy,
  CreditCard,
  Download,
  Edit,
  FileText,
  Loader2,
  Mail,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import {
  INVOICE_STATUSES,
  formatCurrency,
  formatShortDate,
  getStatusBadgeClass,
} from "../../utils/helper";
import Button from "../../components/ui/Button";
import ConfirmModal from "../../components/ui/ConfirmModal";
import CreateWithAIModal from "../../components/invoices/CreateWithAIModal";
import ReminderModal from "../../components/invoices/ReminderModal";
import SendInvoiceModal from "../../components/invoices/SendInvoiceModal";
import RecordPaymentModal from "../../components/payments/RecordPaymentModal";

const AllInvoices = () => {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [reminderInvoiceId, setReminderInvoiceId] = useState(null);
  const [sendInvoice, setSendInvoice] = useState(null);
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.INVOICE.GET_ALL_INVOICES, {
        params: {
          status: statusFilter,
          q: searchTerm,
          page,
          limit: 20,
        },
      });
      setInvoices(res.data.invoices || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load invoices.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, page]);

  useEffect(() => {
    const t = setTimeout(fetchInvoices, 200);
    return () => clearTimeout(t);
  }, [fetchInvoices]);

  const handleDuplicate = async (id) => {
    try {
      const res = await axiosInstance.post(API_PATHS.INVOICE.DUPLICATE(id));
      toast.success(`Duplicated as ${res.data.invoiceNumber}`);
      fetchInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to duplicate invoice.");
    }
  };

  const handleDownloadPdf = async (inv) => {
    try {
      const res = await axiosInstance.get(API_PATHS.INVOICE.PDF(inv._id), {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${inv.invoiceNumber}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download invoice PDF.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(API_PATHS.INVOICE.DELETE_INVOICE(deleteTarget._id));
      toast.success("Invoice deleted.");
      setDeleteTarget(null);
      fetchInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete invoice.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <CreateWithAIModal isOpen={isAiModalOpen} onClose={() => setIsAiModalOpen(false)} />
      <ReminderModal
        isOpen={Boolean(reminderInvoiceId)}
        onClose={() => setReminderInvoiceId(null)}
        invoiceId={reminderInvoiceId}
      />
      <SendInvoiceModal
        isOpen={Boolean(sendInvoice)}
        onClose={() => setSendInvoice(null)}
        invoice={sendInvoice}
        onSent={() => fetchInvoices()}
      />
      <RecordPaymentModal
        isOpen={Boolean(paymentInvoice)}
        onClose={() => setPaymentInvoice(null)}
        invoice={paymentInvoice}
        onRecorded={() => fetchInvoices()}
      />
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={deleting}
        title={`Delete ${deleteTarget?.invoiceNumber}?`}
        message="This permanently removes the invoice. Invoices with recorded payments must be cancelled or refunded first."
        confirmLabel="Delete Invoice"
      />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Invoices</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create, send, track payments, and export professional PDF invoices.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setIsAiModalOpen(true)} icon={Sparkles}>
            Create with AI
          </Button>
          <Button onClick={() => navigate("/invoices/new")} icon={Plus}>
            Create Invoice
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by invoice # or customer..."
              value={searchTerm}
              onChange={(e) => {
                setPage(1);
                setSearchTerm(e.target.value);
              }}
              className="w-full h-10 pl-9 pr-4 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3157D5]/30"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="h-10 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="All">All Statuses</option>
            {INVOICE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-7 h-7 animate-spin text-[#3157D5]" />
          </div>
        ) : invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
              <FileText className="w-6 h-6 text-slate-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              No invoices found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5 max-w-md">
              {searchTerm || statusFilter !== "All"
                ? "Try clearing your search or status filter."
                : "Create your first invoice manually or using Credora Intelligence."}
            </p>
            <Button onClick={() => navigate("/invoices/new")} icon={Plus}>
              Create Invoice
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Invoice #</th>
                  <th className="px-5 py-3 text-left font-medium">Customer</th>
                  <th className="px-5 py-3 text-left font-medium">Due Date</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                  <th className="px-5 py-3 text-right font-medium">Balance</th>
                  <th className="px-5 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {invoices.map((invoice) => (
                  <tr
                    key={invoice._id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td
                      onClick={() => navigate(`/invoices/${invoice._id}`)}
                      className="px-5 py-3.5 font-semibold text-[#3157D5] dark:text-[#8CA0FF] cursor-pointer whitespace-nowrap"
                    >
                      {invoice.invoiceNumber}
                    </td>
                    <td
                      onClick={() => navigate(`/invoices/${invoice._id}`)}
                      className="px-5 py-3.5 cursor-pointer"
                    >
                      <p className="font-medium text-slate-900 dark:text-white">
                        {invoice.billTo?.clientName}
                      </p>
                      {invoice.billTo?.email && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {invoice.billTo.email}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(invoice.dueDate)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {formatCurrency(invoice.total, invoice.currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatCurrency(invoice.balanceDue ?? invoice.total, invoice.currency)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium border ${getStatusBadgeClass(
                          invoice.status
                        )}`}
                      >
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {invoice.status !== "Paid" && invoice.status !== "Cancelled" && (
                          <button
                            type="button"
                            onClick={() => setPaymentInvoice(invoice)}
                            title="Record Payment"
                            className="p-1.5 rounded-lg text-[#16A34A] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSendInvoice(invoice)}
                          title="Send by Email"
                          className="p-1.5 rounded-lg text-[#3157D5] hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(invoice)}
                          title="Download PDF"
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        {invoice.status !== "Paid" && invoice.status !== "Cancelled" && (
                          <button
                            type="button"
                            onClick={() => setReminderInvoiceId(invoice._id)}
                            title="AI Reminder"
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(invoice._id)}
                          title="Duplicate"
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/invoices/${invoice._id}`)}
                          title="View / Edit"
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(invoice)}
                          title="Delete"
                          className="p-1.5 rounded-lg text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="px-5 py-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {pagination.page} of {pagination.pages} ({pagination.total} invoices)
            </span>
            <div className="flex gap-2">
              <Button
                size="small"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="small"
                variant="secondary"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllInvoices;
