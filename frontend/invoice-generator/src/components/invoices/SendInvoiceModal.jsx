import React, { useState, useEffect } from "react";
import { Send, X } from "lucide-react";
import Button from "../ui/Button";
import InputField from "../ui/InputField";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import toast from "react-hot-toast";

const SendInvoiceModal = ({ isOpen, onClose, invoice, onSent }) => {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && invoice) {
      setTo(invoice.billTo?.email || "");
      setSubject(
        `Invoice ${invoice.invoiceNumber} from ${invoice.billFrom?.businessName || "Credora"}`
      );
      setMessage(
        `Hello ${invoice.billTo?.clientName || "there"},\n\nPlease find attached invoice ${invoice.invoiceNumber} for ${invoice.currency || "USD"} ${Number(invoice.total || 0).toFixed(2)}.\n\nThank you for your business.`
      );
      setError("");
    }
  }, [isOpen, invoice]);

  const handleSend = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.post(API_PATHS.INVOICE.SEND(invoice._id), {
        to,
        subject,
        message,
      });
      toast.success(res.data.message || "Invoice sent!");
      if (onSent) onSent(res.data.invoice);
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to send invoice email.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !invoice) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <form
        onSubmit={handleSend}
        className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-lg w-full p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Send className="w-4 h-4 text-[#3157D5]" />
            Send Invoice {invoice.invoiceNumber} (PDF Attached)
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <InputField
            label="Recipient Email"
            name="to"
            type="email"
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="client@company.com"
          />
          <InputField
            label="Email Subject"
            name="subject"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <TextareaField
            label="Message"
            name="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
          />
          {error && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={loading} icon={Send}>
            Send Invoice
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SendInvoiceModal;
