import React, { useEffect, useState, useCallback } from "react";
import {
  Archive,
  Building2,
  Edit,
  Loader2,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { formatCurrency, formatShortDate, getStatusBadgeClass } from "../../utils/helper";
import Button from "../../components/ui/Button";
import InputField from "../../components/ui/InputField";
import TextareaField from "../../components/ui/TextareaField";
import ConfirmModal from "../../components/ui/ConfirmModal";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  businessName: "",
  billingAddress: "",
  taxId: "",
  notes: "",
};

const CustomersPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showArchived, setShowArchived] = useState("false");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.CUSTOMERS.LIST, {
        params: { q: searchTerm, archived: showArchived },
      });
      setCustomers(res.data.customers || []);
    } catch {
      toast.error("Failed to fetch customers.");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, showArchived]);

  useEffect(() => {
    const t = setTimeout(fetchCustomers, 200);
    return () => clearTimeout(t);
  }, [fetchCustomers]);

  const openCustomerProfile = useCallback(async (id) => {
    setDetailLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.CUSTOMERS.BY_ID(id));
      setSelectedDetail(res.data);
    } catch {
      toast.error("Failed to load customer profile.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const preselected = searchParams.get("selected");
    if (preselected) {
      openCustomerProfile(preselected);
    }
  }, [searchParams, openCustomerProfile]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setFormData(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      businessName: customer.businessName || "",
      billingAddress: customer.billingAddress || "",
      taxId: customer.taxId || "",
      notes: customer.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCustomer) {
        await axiosInstance.put(API_PATHS.CUSTOMERS.UPDATE(editingCustomer._id), formData);
        toast.success("Customer updated.");
      } else {
        await axiosInstance.post(API_PATHS.CUSTOMERS.CREATE, formData);
        toast.success("Customer created.");
      }
      setModalOpen(false);
      fetchCustomers();
      if (editingCustomer && selectedDetail?.customer?._id === editingCustomer._id) {
        openCustomerProfile(editingCustomer._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save customer.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrArchive = async (archive = false) => {
    if (!deleteTarget) return;
    try {
      const res = await axiosInstance.delete(
        `${API_PATHS.CUSTOMERS.DELETE(deleteTarget._id)}${archive ? "?archive=true" : ""}`
      );
      toast.success(res.data.message || "Done.");
      setDeleteTarget(null);
      if (selectedDetail?.customer?._id === deleteTarget._id) {
        setSelectedDetail(null);
      }
      fetchCustomers();
    } catch (err) {
      if (err.response?.status === 409 && !archive) {
        await handleDeleteOrArchive(true);
      } else {
        toast.error(err.response?.data?.message || "Action failed.");
      }
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDeleteOrArchive(false)}
        title={`Remove ${deleteTarget?.name}?`}
        message="Customers without invoices are permanently deleted. Customers with existing financial records are safely archived."
        confirmLabel="Confirm"
      />

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingCustomer ? "Edit Customer" : "Add Customer"}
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
              <InputField
                label="Customer Name"
                name="name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <InputField
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Business Name"
                  name="businessName"
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                />
                <InputField
                  label="Tax ID (Optional)"
                  name="taxId"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                />
              </div>
              <TextareaField
                label="Billing Address"
                name="billingAddress"
                rows={2}
                value={formData.billingAddress}
                onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
              />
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
                {editingCustomer ? "Update Customer" : "Save Customer"}
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Customers</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage client profiles, billing details, invoices, and outstanding balances.
          </p>
        </div>
        <Button onClick={openCreateModal} icon={Plus}>
          Add Customer
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className={`${selectedDetail ? "xl:col-span-7" : "xl:col-span-12"} bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden`}>
          <div className="p-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search customers by name, business, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-9 pr-4 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 text-sm"
              />
            </div>
            <select
              value={showArchived}
              onChange={(e) => setShowArchived(e.target.value)}
              className="h-10 px-3 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
            >
              <option value="false">Active Customers</option>
              <option value="true">Archived</option>
              <option value="all">All</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-14">
              <Loader2 className="w-7 h-7 animate-spin text-[#3157D5]" />
            </div>
          ) : customers.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">No customers found</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Add customers to pre-fill invoices and track balances per client.
              </p>
              <Button size="small" onClick={openCreateModal} icon={Plus}>
                Add Customer
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Customer</th>
                    <th className="px-4 py-3 text-right">Invoices</th>
                    <th className="px-4 py-3 text-right">Total Billed</th>
                    <th className="px-4 py-3 text-right">Outstanding</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {customers.map((c) => (
                    <tr
                      key={c._id}
                      onClick={() => openCustomerProfile(c._id)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.businessName || c.email || "No email"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                        {c.invoiceCount || 0}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatCurrency(c.totalBilled || 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-[#D97706]">
                        {formatCurrency(c.outstandingBalance || 0)}
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-[#DC2626] cursor-pointer"
                          title={c.invoiceCount > 0 ? "Archive customer" : "Delete customer"}
                        >
                          {c.invoiceCount > 0 ? (
                            <Archive className="w-4 h-4" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Customer Detail Panel */}
        {(selectedDetail || detailLoading) && (
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-5 h-fit">
            {detailLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-[#3157D5]" />
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {selectedDetail.customer.name}
                    </h2>
                    {selectedDetail.customer.businessName && (
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3.5 h-3.5" />
                        {selectedDetail.customer.businessName}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDetail(null)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500">Total Billed</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {formatCurrency(selectedDetail.metrics.totalBilled)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500">Collected</p>
                    <p className="text-sm font-bold text-[#16A34A] mt-0.5">
                      {formatCurrency(selectedDetail.metrics.totalPaid)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500">Outstanding</p>
                    <p className="text-sm font-bold text-[#D97706] mt-0.5">
                      {formatCurrency(selectedDetail.metrics.outstandingBalance)}
                    </p>
                  </div>
                </div>

                <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                  {selectedDetail.customer.email && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5" /> {selectedDetail.customer.email}
                    </p>
                  )}
                  {selectedDetail.customer.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5" /> {selectedDetail.customer.phone}
                    </p>
                  )}
                  {selectedDetail.customer.billingAddress && (
                    <p>{selectedDetail.customer.billingAddress}</p>
                  )}
                  {selectedDetail.customer.taxId && (
                    <p>Tax ID: {selectedDetail.customer.taxId}</p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Customer Invoices ({selectedDetail.invoices.length})
                  </h3>
                  {selectedDetail.invoices.length === 0 ? (
                    <p className="text-xs text-slate-500">No invoices for this customer yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {selectedDetail.invoices.map((inv) => (
                        <button
                          key={inv._id}
                          type="button"
                          onClick={() => navigate(`/invoices/${inv._id}`)}
                          className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs cursor-pointer"
                        >
                          <div className="text-left">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {inv.invoiceNumber}
                            </p>
                            <p className="text-slate-500">{formatShortDate(inv.invoiceDate)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              {formatCurrency(inv.total, inv.currency)}
                            </p>
                            <span
                              className={`inline-flex px-1.5 py-0.5 rounded text-[10px] border ${getStatusBadgeClass(
                                inv.status
                              )}`}
                            >
                              {inv.status}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Payment History ({selectedDetail.payments.length})
                  </h3>
                  {selectedDetail.payments.length === 0 ? (
                    <p className="text-xs text-slate-500">No payments recorded yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                      {selectedDetail.payments.map((p) => (
                        <div
                          key={p._id}
                          className="flex justify-between p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/50"
                        >
                          <span>
                            {p.invoice?.invoiceNumber} • {p.paymentMethod}
                          </span>
                          <span className="font-semibold text-[#16A34A]">
                            {formatCurrency(p.amount, p.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomersPage;
