import React, { useState, useEffect, useCallback } from "react";
import { Check, Copy, Loader2, Mail, Send, X } from "lucide-react";
import Button from "../ui/Button";
import InputField from "../ui/InputField";
import TextareaField from "../ui/TextareaField";
import SelectField from "../ui/SelectField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import toast from "react-hot-toast";

const ReminderModal = ({ isOpen, onClose, invoiceId }) => {
  const [tone, setTone] = useState("polite");
  const [toEmail, setToEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const [error, setError] = useState("");

  const generateReminder = useCallback(async (selectedTone) => {
    if (!invoiceId) return;
    setIsLoading(true);
    setError("");
    try {
      const response = await axiosInstance.post(API_PATHS.AI.GENERATE_REMINDER, {
        invoiceId,
        tone: selectedTone,
      });
      setSubject(response.data.subject || "");
      setBody(response.data.body || response.data.reminderText || "");
      setToEmail(response.data.to || "");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to generate reminder.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    if (isOpen && invoiceId) {
      generateReminder(tone);
    }
  }, [isOpen, invoiceId, tone, generateReminder]);

  const handleToneChange = (e) => {
    setTone(e.target.value);
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setHasCopied(true);
    toast.success("Reminder copied to clipboard!");
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handleSendEmail = async () => {
    if (!toEmail.trim()) {
      toast.error("Please enter a recipient email address.");
      return;
    }
    setIsSending(true);
    try {
      const res = await axiosInstance.post(API_PATHS.AI.SEND_REMINDER, {
        invoiceId,
        to: toEmail.trim(),
        subject,
        body,
      });
      toast.success(res.data.message || "Reminder sent!");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send reminder email.");
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#3157D5]" />
            AI Payment Reminder (Preview & Edit)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField
              label="Tone"
              name="tone"
              value={tone}
              onChange={handleToneChange}
              options={[
                { value: "polite", label: "Polite" },
                { value: "friendly", label: "Friendly" },
                { value: "firm", label: "Firm" },
                { value: "urgent", label: "Urgent" },
              ]}
            />
            <InputField
              label="Recipient Email"
              name="toEmail"
              type="email"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="client@company.com"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-48 gap-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#3157D5]" />
              <span className="text-xs text-slate-500">Drafting reminder...</span>
            </div>
          ) : (
            <>
              <InputField
                label="Subject"
                name="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <TextareaField
                label="Message Body"
                name="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={8}
              />
            </>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            onClick={handleCopyToClipboard}
            icon={hasCopied ? Check : Copy}
            disabled={isLoading || !body}
          >
            {hasCopied ? "Copied" : "Copy"}
          </Button>
          <Button
            onClick={handleSendEmail}
            icon={Send}
            isLoading={isSending}
            disabled={isLoading || !body}
          >
            Send Email
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ReminderModal;
