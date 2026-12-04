import React, { useState, useEffect } from "react";
import { CreditCard, X } from "lucide-react";
import Button from "../ui/Button";
import InputField from "../ui/InputField";
import SelectField from "../ui/SelectField";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { PAYMENT_METHODS, formatCurrency } from "../../utils/helper";
import toast from "react-hot-toast";

const RecordPaymentModal = ({ isOpen, onClose, invoice, onRecorded }) => {
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && invoice) {
      const remaining = invoice.balanceDue ?? invoice.total ?? 0;
      setAmount(String(Number(remaining).toFixed(2)));
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setPaymentMethod("Bank Transfer");
      setReference("");
      setNotes("");
    }
  }, [isOpen, invoice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axiosInstance.post(API_PATHS.PAYMENTS.CREATE, {
        invoiceId: invoice._id,
        amount: Number(amount),
        paymentDate,
        paymentMethod,
        reference,
        notes,
      });
      toast.success("Payment recorded successfully.");
      if (onRecorded) onRecorded(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record payment.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !invoice) return null;

  const balance = invoice.balanceDue ?? invoice.total ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-md w-full p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#16A34A]" />
            Record Payment — {invoice.invoiceNumber}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 text-xs flex justify-between mb-4">
          <span className="text-slate-500 dark:text-slate-400">Remaining Balance</span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {formatCurrency(balance, invoice.currency)}
          </span>
        </div>

        <div className="space-y-3.5">
          <InputField
            label={`Payment Amount (${invoice.currency || "USD"})`}
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            max={balance}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Payment Date"
              name="paymentDate"
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
            <SelectField
              label="Method"
              name="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              options={PAYMENT_METHODS}
            />
          </div>
          <InputField
            label="Transaction Reference"
            name="reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. TXN-98412 / UTR"
          />
          <TextareaField
            label="Notes"
            name="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Optional payment note"
          />
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={loading} icon={CreditCard}>
            Save Payment
          </Button>
        </div>
      </form>
    </div>
  );
};

export default RecordPaymentModal;
