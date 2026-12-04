import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle,
  Copy,
  CreditCard,
  Download,
  Edit,
  Loader2,
  Mail,
  Printer,
  RotateCcw,
  Send,
} from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import {
  formatCurrency,
  formatShortDate,
  getStatusBadgeClass,
} from "../../utils/helper";
import CreateInvoice from "./CreateInvoice";
import Button from "../../components/ui/Button";
import CredoraLogo from "../../components/ui/CredoraLogo";
import ReminderModal from "../../components/invoices/ReminderModal";
import SendInvoiceModal from "../../components/invoices/SendInvoiceModal";
import RecordPaymentModal from "../../components/payments/RecordPaymentModal";

const InvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const fetchInvoice = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.INVOICE.GET_INVOICE_BY_ID(id));
      setInvoice(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load invoice.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  const handleUpdate = async (formData) => {
    const res = await axiosInstance.put(API_PATHS.INVOICE.UPDATE_INVOICE(id), formData);
    toast.success("Invoice updated successfully!");
    setIsEditing(false);
    await fetchInvoice();
    return res.data;
  };

  const handleQuickStatus = async (status) => {
    try {
      await axiosInstance.put(API_PATHS.INVOICE.UPDATE_INVOICE(id), { status });
      toast.success(`Invoice marked as ${status}.`);
      fetchInvoice();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status.");
    }
  };

  const handleDuplicate = async () => {
    try {
      const res = await axiosInstance.post(API_PATHS.INVOICE.DUPLICATE(id));
      toast.success(`Duplicated as ${res.data.invoiceNumber}`);
      navigate(`/invoices/${res.data._id}`);
    } catch {
      toast.error("Failed to duplicate invoice.");
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const res = await axiosInstance.get(API_PATHS.INVOICE.PDF(id), {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.invoiceNumber}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to generate PDF.");
    }
  };

  const handleRefundPayment = async (paymentId) => {
    try {
      await axiosInstance.post(API_PATHS.PAYMENTS.REFUND(paymentId), {});
      toast.success("Payment refunded and balance updated.");
      fetchInvoice();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to refund payment.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-[#3157D5]" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-10 text-center max-w-lg mx-auto mt-10">
        <AlertCircle className="w-10 h-10 text-[#DC2626] mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Invoice Not Found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
          This invoice does not exist or belongs to another account.
        </p>
        <Button onClick={() => navigate("/invoices")}>Back to Invoices</Button>
      </div>
    );
  }

  if (isEditing) {
    return <CreateInvoice existingInvoice={invoice} onSave={handleUpdate} />;
  }

  const canPay = !["Paid", "Cancelled"].includes(invoice.status) && (invoice.balanceDue ?? invoice.total) > 0;

  return (
    <div className="space-y-6">
      <ReminderModal
        isOpen={isReminderOpen}
        onClose={() => setIsReminderOpen(false)}
        invoiceId={id}
      />
      <SendInvoiceModal
        isOpen={isSendOpen}
        onClose={() => setIsSendOpen(false)}
        invoice={invoice}
        onSent={() => fetchInvoice()}
      />
      <RecordPaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        invoice={invoice}
        onRecorded={() => fetchInvoice()}
      />

      {/* Action Bar */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 print:hidden">
        <div className="flex items-center gap-3 shrink-0">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white whitespace-nowrap">
            Invoice <span className="font-mono text-[#3157D5] dark:text-[#8CA0FF]">{invoice.invoiceNumber}</span>
          </h1>
          <span
            className={`inline-flex px-2.5 py-0.5 rounded-md text-xs font-medium border ${getStatusBadgeClass(
              invoice.status
            )}`}
          >
            {invoice.status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {invoice.status === "Draft" && (
            <Button variant="secondary" size="small" onClick={() => handleQuickStatus("Sent")} icon={CheckCircle}>
              Mark Sent
            </Button>
          )}
          {canPay && (
            <Button size="small" onClick={() => setIsPaymentOpen(true)} icon={CreditCard}>
              Record Payment
            </Button>
          )}
          <Button variant="secondary" size="small" onClick={() => setIsSendOpen(true)} icon={Send}>
            Send Email
          </Button>
          {canPay && (
            <Button variant="secondary" size="small" onClick={() => setIsReminderOpen(true)} icon={Mail}>
              AI Reminder
            </Button>
          )}
          <Button variant="secondary" size="small" onClick={handleDuplicate} icon={Copy}>
            Duplicate
          </Button>
          <Button variant="secondary" size="small" onClick={() => setIsEditing(true)} icon={Edit}>
            Edit
          </Button>
          <Button variant="secondary" size="small" onClick={handleDownloadPdf} icon={Download}>
            Download PDF
          </Button>
          <Button variant="ghost" size="small" onClick={() => window.print()} icon={Printer}>
            Print
          </Button>
        </div>
      </div>

      {/* Invoice Document Preview */}
      <div id="invoice-content-wrapper">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 sm:p-10 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-8 border-b border-[#E2E8F0] dark:border-slate-800">
            <div>
              <CredoraLogo size="md" />
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-4">INVOICE</h2>
              <p className="text-sm text-slate-500 font-mono">#{invoice.invoiceNumber}</p>
            </div>
            <div className="sm:text-right space-y-1 text-sm">
              <p className="text-slate-500 dark:text-slate-400">
                Invoice Date:{" "}
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatShortDate(invoice.invoiceDate)}
                </span>
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Due Date:{" "}
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatShortDate(invoice.dueDate)}
                </span>
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Terms:{" "}
                <span className="font-medium text-slate-900 dark:text-white">
                  {invoice.paymentTerms}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 my-8 text-sm">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Bill From
              </h3>
              <p className="font-semibold text-slate-900 dark:text-white">
                {invoice.billFrom?.businessName || "—"}
              </p>
              {invoice.billFrom?.address && (
                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line">
                  {invoice.billFrom.address}
                </p>
              )}
              {invoice.billFrom?.email && (
                <p className="text-slate-600 dark:text-slate-400">{invoice.billFrom.email}</p>
              )}
              {invoice.billFrom?.phone && (
                <p className="text-slate-600 dark:text-slate-400">{invoice.billFrom.phone}</p>
              )}
            </div>
            <div className="sm:text-right">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Bill To
              </h3>
              <p className="font-semibold text-slate-900 dark:text-white">
                {invoice.billTo?.clientName}
              </p>
              {invoice.billTo?.businessName && (
                <p className="text-slate-600 dark:text-slate-400">{invoice.billTo.businessName}</p>
              )}
              {invoice.billTo?.address && (
                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line">
                  {invoice.billTo.address}
                </p>
              )}
              {invoice.billTo?.email && (
                <p className="text-slate-600 dark:text-slate-400">{invoice.billTo.email}</p>
              )}
              {invoice.billTo?.phone && (
                <p className="text-slate-600 dark:text-slate-400">{invoice.billTo.phone}</p>
              )}
            </div>
          </div>

          <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Item</th>
                  <th className="px-4 py-3 text-right font-medium">Qty</th>
                  <th className="px-4 py-3 text-right font-medium">Price</th>
                  <th className="px-4 py-3 text-right font-medium">Tax %</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {(invoice.items || []).map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                      {formatCurrency(item.unitPrice, invoice.currency)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                      {Number(item.taxPercent || 0)}%
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(item.total, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-6">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span>{formatCurrency(invoice.subtotal, invoice.currency)}</span>
              </div>
              {Number(invoice.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Discount</span>
                  <span>-{formatCurrency(invoice.discountAmount, invoice.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Tax</span>
                <span>{formatCurrency(invoice.taxTotal, invoice.currency)}</span>
              </div>
              <div className="flex justify-between font-bold text-base text-slate-900 dark:text-white border-t border-[#E2E8F0] dark:border-slate-800 pt-2">
                <span>Total</span>
                <span>{formatCurrency(invoice.total, invoice.currency)}</span>
              </div>
              <div className="flex justify-between text-[#16A34A]">
                <span>Amount Paid</span>
                <span>{formatCurrency(invoice.amountPaid || 0, invoice.currency)}</span>
              </div>
              <div className="flex justify-between font-bold text-[#3157D5] dark:text-[#8CA0FF]">
                <span>Balance Due</span>
                <span>{formatCurrency(invoice.balanceDue ?? invoice.total, invoice.currency)}</span>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <div className="mt-8 pt-6 border-t border-[#E2E8F0] dark:border-slate-800 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Notes
              </h3>
              <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line">{invoice.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Linked Payments History */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 print:hidden">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Payment History ({invoice.payments?.length || 0})
          </h3>
          {canPay && (
            <Button size="small" variant="secondary" onClick={() => setIsPaymentOpen(true)} icon={CreditCard}>
              Add Payment
            </Button>
          )}
        </div>
        {!invoice.payments || invoice.payments.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No payments have been recorded for this invoice yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500 uppercase bg-[#F8FAFC] dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-2.5 text-left">Date</th>
                  <th className="px-4 py-2.5 text-left">Type</th>
                  <th className="px-4 py-2.5 text-left">Method</th>
                  <th className="px-4 py-2.5 text-left">Reference</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {invoice.payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-2.5 text-xs">{formatShortDate(p.paymentDate)}</td>
                    <td className="px-4 py-2.5 text-xs capitalize">
                      {p.type} {p.status === "refunded" ? "(Refunded)" : ""}
                    </td>
                    <td className="px-4 py-2.5 text-xs">{p.paymentMethod}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{p.reference || "—"}</td>
                    <td className="px-4 py-2.5 text-right font-medium">
                      {p.type === "refund" ? "-" : ""}
                      {formatCurrency(p.amount, p.currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {p.type === "payment" && p.status === "completed" && (
                        <button
                          type="button"
                          onClick={() => handleRefundPayment(p._id)}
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

export default InvoiceDetail;
