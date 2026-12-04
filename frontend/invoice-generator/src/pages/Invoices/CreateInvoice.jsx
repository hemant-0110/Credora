import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Plus, Save, Send, Sparkles, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useAuth } from "../../context/AuthContext";
import { SUPPORTED_CURRENCIES, formatCurrency } from "../../utils/helper";
import InputField from "../../components/ui/InputField";
import TextareaField from "../../components/ui/TextareaField";
import SelectField from "../../components/ui/SelectField";
import Button from "../../components/ui/Button";

const toDateInput = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

const addDaysToDate = (baseDateStr, days) => {
  const base = baseDateStr ? new Date(baseDateStr) : new Date();
  base.setDate(base.getDate() + days);
  return base.toISOString().split("T")[0];
};

const CreateInvoice = ({ existingInvoice, onSave }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const today = new Date().toISOString().split("T")[0];

  const [customers, setCustomers] = useState([]);
  const [formData, setFormData] = useState(() =>
    existingInvoice
      ? {
          customer: existingInvoice.customer?._id || existingInvoice.customer || "",
          invoiceNumber: existingInvoice.invoiceNumber || "",
          invoiceDate: toDateInput(existingInvoice.invoiceDate) || today,
          dueDate: toDateInput(existingInvoice.dueDate) || "",
          currency: existingInvoice.currency || "USD",
          billFrom: existingInvoice.billFrom || {
            businessName: user?.businessName || "",
            email: user?.email || "",
            address: user?.address || "",
            phone: user?.phone || "",
            taxId: "",
          },
          billTo: existingInvoice.billTo || {
            clientName: "",
            email: "",
            address: "",
            phone: "",
            businessName: "",
          },
          items: existingInvoice.items?.length
            ? existingInvoice.items
            : [{ name: "", description: "", quantity: 1, unitPrice: 0, taxPercent: 0 }],
          discountType: existingInvoice.discountType || "none",
          discountValue: existingInvoice.discountValue || 0,
          notes: existingInvoice.notes || "",
          paymentTerms: existingInvoice.paymentTerms || "Net 15",
          status: existingInvoice.status || "Draft",
          isAiGenerated: existingInvoice.isAiGenerated || false,
        }
      : {
          customer: "",
          invoiceNumber: "",
          invoiceDate: today,
          dueDate: addDaysToDate(today, 15),
          currency: user?.defaultCurrency || "USD",
          billFrom: {
            businessName: user?.businessName || user?.name || "",
            email: user?.email || "",
            address: user?.address || "",
            phone: user?.phone || "",
            taxId: "",
          },
          billTo: {
            clientName: "",
            email: "",
            address: "",
            phone: "",
            businessName: "",
          },
          items: [{ name: "", description: "", quantity: 1, unitPrice: 0, taxPercent: 0 }],
          discountType: "none",
          discountValue: 0,
          notes: "",
          paymentTerms: "Net 15",
          status: "Draft",
          isAiGenerated: false,
        }
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadDefaults = async () => {
      try {
        const [custRes, settingsRes] = await Promise.all([
          axiosInstance.get(API_PATHS.CUSTOMERS.LIST, { params: { limit: 100 } }),
          axiosInstance.get(API_PATHS.SETTINGS.GET),
        ]);
        setCustomers(custRes.data.customers || []);

        const bp = settingsRes.data?.businessProfile;
        if (!existingInvoice && bp) {
          setFormData((prev) => ({
            ...prev,
            currency: prev.currency || bp.defaultCurrency || "USD",
            paymentTerms: bp.defaultPaymentTerms || prev.paymentTerms,
            billFrom: {
              businessName: bp.businessName || prev.billFrom.businessName,
              email: bp.email || prev.billFrom.email,
              address: bp.address || prev.billFrom.address,
              phone: bp.phone || prev.billFrom.phone,
              taxId: bp.taxId || "",
            },
            items: prev.items.map((it) => ({
              ...it,
              taxPercent: it.taxPercent || bp.defaultTaxRate || 0,
            })),
          }));
        }
      } catch {
        // fallback cleanly
      }
    };
    loadDefaults();
  }, [existingInvoice]);

  useEffect(() => {
    const aiData = location.state?.aiData;
    if (aiData && !existingInvoice) {
      setFormData((prev) => ({
        ...prev,
        currency: aiData.currency || prev.currency,
        paymentTerms: aiData.paymentTerms || prev.paymentTerms,
        dueDate: aiData.dueDate || prev.dueDate,
        notes: aiData.notes || prev.notes,
        isAiGenerated: true,
        billTo: {
          ...prev.billTo,
          clientName: aiData.clientName || "",
          email: aiData.email || "",
          address: aiData.address || "",
          phone: aiData.phone || "",
        },
        items:
          aiData.items?.length > 0
            ? aiData.items.map((it) => ({
                name: it.name || "",
                description: it.description || "",
                quantity: it.quantity ?? 1,
                unitPrice: it.unitPrice ?? 0,
                taxPercent: it.taxPercent ?? 0,
              }))
            : prev.items,
      }));
    }

    if (!existingInvoice) {
      axiosInstance
        .get(API_PATHS.INVOICE.NEXT_NUMBER)
        .then((res) => {
          setFormData((prev) => ({
            ...prev,
            invoiceNumber: res.data.invoiceNumber || `INV-${Date.now().toString().slice(-5)}`,
          }));
        })
        .catch(() => {
          setFormData((prev) => ({
            ...prev,
            invoiceNumber: `INV-${Date.now().toString().slice(-5)}`,
          }));
        });
    }
  }, [existingInvoice, location.state]);

  const handleSelectCustomer = (customerId) => {
    const selected = customers.find((c) => c._id === customerId);
    setFormData((prev) => ({
      ...prev,
      customer: customerId,
      billTo: selected
        ? {
            clientName: selected.name,
            email: selected.email || "",
            address: selected.billingAddress || "",
            phone: selected.phone || "",
            businessName: selected.businessName || "",
            taxId: selected.taxId || "",
          }
        : prev.billTo,
    }));
  };

  const handleInputChange = (e, section, index) => {
    const { name, value } = e.target;
    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: { ...prev[section], [name]: value },
      }));
    } else if (index !== undefined) {
      const nextItems = [...formData.items];
      nextItems[index] = { ...nextItems[index], [name]: value };
      setFormData((prev) => ({ ...prev, items: nextItems }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleAddItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { name: "", description: "", quantity: 1, unitPrice: 0, taxPercent: 0 },
      ],
    }));
  };

  const handleRemoveItem = (index) => {
    if (formData.items.length <= 1) {
      toast.error("At least one line item is required.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const summary = useMemo(() => {
    let subtotal = 0;
    let rawTax = 0;
    formData.items.forEach((item) => {
      const lineSub = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
      subtotal += lineSub;
      rawTax += lineSub * ((Number(item.taxPercent) || 0) / 100);
    });

    const discountVal = Math.max(0, Number(formData.discountValue) || 0);
    let discountAmount = 0;
    if (formData.discountType === "percentage") {
      discountAmount = subtotal * (Math.min(100, discountVal) / 100);
    } else if (formData.discountType === "fixed") {
      discountAmount = Math.min(subtotal, discountVal);
    }

    const ratio = subtotal > 0 ? Math.max(0, (subtotal - discountAmount) / subtotal) : 1;
    const taxTotal = rawTax * ratio;
    const total = Math.max(0, subtotal - discountAmount + taxTotal);
    return { subtotal, discountAmount, taxTotal, total };
  }, [formData.items, formData.discountType, formData.discountValue]);

  const submitInvoice = async (targetStatus) => {
    if (!formData.billTo.clientName.trim()) {
      toast.error("Customer / Client name is required.");
      return;
    }
    if (formData.items.some((it) => !it.name.trim())) {
      toast.error("Please provide a description for every line item.");
      return;
    }

    setLoading(true);
    const payload = {
      ...formData,
      customer: formData.customer || null,
      status: targetStatus || formData.status,
      items: formData.items.map((it) => ({
        name: it.name.trim(),
        description: it.description || "",
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        taxPercent: Number(it.taxPercent) || 0,
      })),
      discountValue: Number(formData.discountValue) || 0,
    };

    try {
      if (onSave) {
        await onSave(payload);
      } else {
        const res = await axiosInstance.post(API_PATHS.INVOICE.CREATE, payload);
        toast.success(`Invoice ${res.data.invoiceNumber} saved as ${res.data.status}!`);
        navigate(`/invoices/${res.data._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save invoice.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitInvoice(existingInvoice ? formData.status : "Sent");
      }}
      className="space-y-6 pb-12"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {existingInvoice ? `Edit Invoice ${existingInvoice.invoiceNumber}` : "Create Invoice"}
            {formData.isAiGenerated && (
              <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md bg-[#3157D5]/10 text-[#3157D5] dark:text-[#8CA0FF]">
                <Sparkles className="w-3 h-3" /> AI Draft — Review & Confirm
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            All subtotal, discount, and tax totals are verified server-side.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!existingInvoice && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => submitInvoice("Draft")}
              isLoading={loading}
              icon={Save}
            >
              Save as Draft
            </Button>
          )}
          <Button type="submit" isLoading={loading} icon={existingInvoice ? Save : Send}>
            {existingInvoice ? "Save Changes" : "Create Invoice"}
          </Button>
        </div>
      </div>

      {/* Top Metadata */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <InputField
          label="Invoice Number"
          name="invoiceNumber"
          value={formData.invoiceNumber}
          onChange={handleInputChange}
          required
        />
        <InputField
          label="Invoice Date"
          type="date"
          name="invoiceDate"
          value={formData.invoiceDate}
          onChange={handleInputChange}
          required
        />
        <InputField
          label="Due Date"
          type="date"
          name="dueDate"
          value={formData.dueDate}
          onChange={handleInputChange}
        />
        <SelectField
          label="Currency"
          name="currency"
          value={formData.currency}
          onChange={handleInputChange}
          options={SUPPORTED_CURRENCIES}
        />
      </div>

      {/* Bill From & Bill To */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-3.5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Bill From
          </h2>
          <InputField
            label="Business Name"
            name="businessName"
            value={formData.billFrom.businessName}
            onChange={(e) => handleInputChange(e, "billFrom")}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Email"
              type="email"
              name="email"
              value={formData.billFrom.email}
              onChange={(e) => handleInputChange(e, "billFrom")}
            />
            <InputField
              label="Phone"
              name="phone"
              value={formData.billFrom.phone}
              onChange={(e) => handleInputChange(e, "billFrom")}
            />
          </div>
          <TextareaField
            label="Address"
            name="address"
            rows={2}
            value={formData.billFrom.address}
            onChange={(e) => handleInputChange(e, "billFrom")}
          />
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Bill To
            </h2>
            {customers.length > 0 && (
              <select
                value={formData.customer}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs"
              >
                <option value="">Select saved customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.businessName ? `(${c.businessName})` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>
          <InputField
            label="Client Name"
            name="clientName"
            required
            value={formData.billTo.clientName}
            onChange={(e) => handleInputChange(e, "billTo")}
            placeholder="Client or company name"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Client Email"
              type="email"
              name="email"
              value={formData.billTo.email}
              onChange={(e) => handleInputChange(e, "billTo")}
            />
            <InputField
              label="Client Phone"
              name="phone"
              value={formData.billTo.phone}
              onChange={(e) => handleInputChange(e, "billTo")}
            />
          </div>
          <TextareaField
            label="Billing Address"
            name="address"
            rows={2}
            value={formData.billTo.address}
            onChange={(e) => handleInputChange(e, "billTo")}
          />
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex justify-between items-center">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Line Items</h2>
          <Button type="button" variant="secondary" size="small" onClick={handleAddItem} icon={Plus}>
            Add Item
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 text-left font-medium min-w-[220px]">Service / Product</th>
                <th className="px-3 py-3 text-left font-medium w-24">Qty</th>
                <th className="px-3 py-3 text-left font-medium w-32">Unit Price</th>
                <th className="px-3 py-3 text-left font-medium w-24">Tax %</th>
                <th className="px-4 py-3 text-right font-medium w-32">Line Total</th>
                <th className="px-3 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {formData.items.map((item, idx) => {
                const lineTotal =
                  (Number(item.quantity) || 0) *
                  (Number(item.unitPrice) || 0) *
                  (1 + (Number(item.taxPercent) || 0) / 100);
                return (
                  <tr key={idx}>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        name="name"
                        required
                        placeholder="Item or service description"
                        value={item.name}
                        onChange={(e) => handleInputChange(e, null, idx)}
                        className="w-full h-9 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        name="quantity"
                        min="0.01"
                        step="any"
                        required
                        value={item.quantity}
                        onChange={(e) => handleInputChange(e, null, idx)}
                        className="w-full h-9 px-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        name="unitPrice"
                        min="0"
                        step="0.01"
                        required
                        value={item.unitPrice}
                        onChange={(e) => handleInputChange(e, null, idx)}
                        className="w-full h-9 px-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        name="taxPercent"
                        min="0"
                        max="100"
                        step="0.01"
                        value={item.taxPercent}
                        onChange={(e) => handleInputChange(e, null, idx)}
                        className="w-full h-9 px-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                      {formatCurrency(lineTotal, formData.currency)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="p-1.5 rounded-lg text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notes, Discount & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField
              label="Payment Terms"
              name="paymentTerms"
              value={formData.paymentTerms}
              onChange={handleInputChange}
              options={["Due on receipt", "Net 7", "Net 15", "Net 30", "Net 60"]}
            />
            <div className="grid grid-cols-2 gap-2">
              <SelectField
                label="Discount"
                name="discountType"
                value={formData.discountType}
                onChange={handleInputChange}
                options={[
                  { value: "none", label: "None" },
                  { value: "percentage", label: "%" },
                  { value: "fixed", label: "Fixed" },
                ]}
              />
              <InputField
                label="Value"
                name="discountValue"
                type="number"
                min="0"
                step="0.01"
                disabled={formData.discountType === "none"}
                value={formData.discountValue}
                onChange={handleInputChange}
              />
            </div>
          </div>
          <TextareaField
            label="Notes & Payment Instructions"
            name="notes"
            value={formData.notes}
            onChange={handleInputChange}
            rows={3}
            placeholder="Bank details, thank-you note, or project terms..."
          />
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex flex-col justify-center space-y-3">
          <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span>{formatCurrency(summary.subtotal, formData.currency)}</span>
          </div>
          {summary.discountAmount > 0 && (
            <div className="flex justify-between text-sm text-[#16A34A]">
              <span>Discount</span>
              <span>-{formatCurrency(summary.discountAmount, formData.currency)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>Tax</span>
            <span>{formatCurrency(summary.taxTotal, formData.currency)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white border-t border-[#E2E8F0] dark:border-slate-800 pt-3">
            <span>Total</span>
            <span>{formatCurrency(summary.total, formData.currency)}</span>
          </div>
        </div>
      </div>
    </form>
  );
};

export default CreateInvoice;
