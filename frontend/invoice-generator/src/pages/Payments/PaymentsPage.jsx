import React, { useEffect, useState, useCallback } from "react";
import { CreditCard, Loader2, Plus, RotateCcw, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import {
  PAYMENT_METHODS,
  formatCurrency,
  formatShortDate,
} from "../../utils/helper";
import Button from "../../components/ui/Button";
import ConfirmModal from "../../components/ui/ConfirmModal";
import RecordPaymentModal from "../../components/payments/RecordPaymentModal";

const PaymentsPage = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({ totalCollected: 0, count: 0 });
  const [unpaidInvoices, setUnpaidInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");

  const [selectInvoiceOpen, setSelectInvoiceOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, invRes] = await Promise.all([
        axiosInstance.get(API_PATHS.PAYMENTS.LIST, {
          params: { q: searchTerm, paymentMethod: methodFilter },
        }),
        axiosInstance.get(API_PATHS.INVOICE.GET_ALL_INVOICES, {
          params: { limit: 100 },
        }),
      ]);
      setPayments(payRes.data.payments || []);
      setSummary(payRes.data.summary || { totalCollected: 0, count: 0 });
      const eligible = (invRes.data.invoices || []).filter(
        (inv) => !["Paid", "Cancelled"].includes(inv.status) && (inv.balanceDue ?? inv.total) > 0
      );
      setUnpaidInvoices(eligible);
    } catch {
      toast.error("Failed to fetch payments.");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, methodFilter]);

  useEffect(() => {
    const t = setTimeout(fetchData, 200);
    return () => clearTimeout(t);
  }, [fetchData]);

  const handleRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      await axiosInstance.post(API_PATHS.PAYMENTS.REFUND(refundTarget._id), {});
      toast.success("Payment refunded and invoice balance updated.");
      setRefundTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to refund payment.");
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmModal
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        onConfirm={handleRefund}
        isLoading={refunding}
        title="Refund / Reverse Payment?"
        message={`This records a reversal for ${formatCurrency(
          refundTarget?.amount || 0,
          refundTarget?.currency
        )} and restores the remaining balance on the linked invoice.`}
        confirmLabel="Confirm Refund"
      />

      <RecordPaymentModal
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        invoice={selectedInvoice}
        onRecorded={() => fetchData()}
      />

      {/* Invoice Picker Modal */}
      {selectInvoiceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Select Invoice to Record Payment
              </h3>
              <button
                type="button"
                onClick={() => setSelectInvoiceOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {unpaidInvoices.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No invoices with an open balance found.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {unpaidInvoices.map((inv) => (
                  <button
                    key={inv._id}
                    type="button"
                    onClick={() => {
                      setSelectInvoiceOpen(false);
                      setSelectedInvoice(inv);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 hover:border-[#3157D5] text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {inv.invoiceNumber} — {inv.billTo?.clientName}
                      </p>
                      <p className="text-xs text-slate-500">{inv.status}</p>
                    </div>
                    <span className="text-sm font-bold text-[#3157D5]">
                      {formatCurrency(inv.balanceDue ?? inv.total, inv.currency)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payments</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Record partial or full invoice payments, track methods, and manage refunds.
          </p>
        </div>
        <Button onClick={() => setSelectInvoiceOpen(true)} icon={Plus}>
          Record Payment
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 uppercase">Collected (Filtered)</p>
          <p className="text-2xl font-bold text-[#16A34A] mt-1">
            {formatCurrency(summary.totalCollected || 0)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 uppercase">Payment Records</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {summary.count || 0}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 uppercase">Open Invoices</p>
          <p className="text-2xl font-bold text-[#D97706] mt-1">{unpaidInvoices.length}</p>
        </div>
      </div>

      {/* Payment Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search reference or notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 text-sm"
            />
          </div>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="h-9 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
          >
            <option value="All">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="w-7 h-7 animate-spin text-[#3157D5]" />
          </div>
        ) : payments.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <CreditCard className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No payments recorded yet
            </p>
            <Button
              size="small"
              onClick={() => setSelectInvoiceOpen(true)}
              icon={Plus}
              className="mt-4"
            >
              Record Payment
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Invoice</th>
                  <th className="px-4 py-3 text-left">Client</th>
                  <th className="px-4 py-3 text-left">Method</th>
                  <th className="px-4 py-3 text-left">Reference</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatShortDate(p.paymentDate)}
                    </td>
                    <td
                      onClick={() => p.invoice?._id && navigate(`/invoices/${p.invoice._id}`)}
                      className="px-4 py-3 font-semibold text-[#3157D5] dark:text-[#8CA0FF] cursor-pointer"
                    >
                      {p.invoice?.invoiceNumber || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {p.invoice?.billTo?.clientName || p.customer?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">{p.paymentMethod}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{p.reference || "—"}</td>
                    <td className="px-4 py-3 text-xs capitalize">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          p.type === "refund"
                            ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                            : p.status === "refunded"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        }`}
                      >
                        {p.type === "refund" ? "Refund" : p.status === "refunded" ? "Refunded" : "Completed"}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${
                        p.type === "refund" ? "text-[#DC2626]" : "text-[#16A34A]"
                      }`}
                    >
                      {p.type === "refund" ? "-" : "+"}
                      {formatCurrency(p.amount, p.currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.type === "payment" && p.status === "completed" && (
                        <button
                          type="button"
                          onClick={() => setRefundTarget(p)}
                          className="inline-flex items-center gap-1 text-xs text-[#DC2626] hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Refund
                        </button>
                      )}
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

export default PaymentsPage;
