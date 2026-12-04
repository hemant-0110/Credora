import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import Button from "../ui/Button";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const CreateWithAIModal = ({ isOpen, onClose }) => {
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error("Please enter a description to generate an invoice.");
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const response = await axiosInstance.post(API_PATHS.AI.GENERATE_INVOICE, { text });
      const invoiceData = response.data.preview || response.data;
      toast.success("Structured invoice extracted! Review and confirm before saving.");
      onClose();
      navigate("/invoices/new", { state: { aiData: invoiceData } });
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to generate invoice from text.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-lg w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#3157D5]" />
            Create Invoice with Credora Intelligence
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
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Describe your work or paste an email. Credora extracts client details, items, pricing,
            and payment terms into an editable preview — nothing is saved until you confirm.
          </p>
          <TextareaField
            name="invoiceText"
            label="Invoice Description"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g., Create an invoice for website development for ABC Solutions. The project costs $3,500 and payment is due within 15 days."
            rows={6}
          />
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 mt-6">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleGenerate} isLoading={isLoading} icon={Sparkles}>
            {isLoading ? "Extracting..." : "Extract Preview"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CreateWithAIModal;
