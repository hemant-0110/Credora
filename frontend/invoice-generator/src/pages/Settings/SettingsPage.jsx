import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  Mail,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS, BASE_URL } from "../../utils/apiPaths";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { SUPPORTED_CURRENCIES } from "../../utils/helper";
import Button from "../../components/ui/Button";
import InputField from "../../components/ui/InputField";
import SelectField from "../../components/ui/SelectField";
import TextareaField from "../../components/ui/TextareaField";
import ConfirmModal from "../../components/ui/ConfirmModal";

const SettingsPage = () => {
  const navigate = useNavigate();
  const { updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [serviceStatus, setServiceStatus] = useState(null);

  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    isEmailVerified: false,
    notificationPreferences: {
      invoiceCreated: true,
      invoiceSent: true,
      paymentRecorded: true,
      invoiceOverdue: true,
      expenseAdded: true,
      aiExtraction: true,
      emailNotifications: true,
    },
  });

  const [businessForm, setBusinessForm] = useState({
    businessName: "",
    logoUrl: "",
    email: "",
    phone: "",
    address: "",
    website: "",
    taxId: "",
    defaultCurrency: "USD",
    defaultTaxRate: 0,
    invoicePrefix: "INV",
    nextInvoiceNumber: 1,
    defaultPaymentTerms: "Net 15",
    invoiceFooter: "Thank you for your business.",
    brandColor: "#3157D5",
  });

  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [changingPass, setChangingPass] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await axiosInstance.get(API_PATHS.SETTINGS.GET);
        setUserForm({
          name: res.data.user.name || "",
          email: res.data.user.email || "",
          isEmailVerified: Boolean(res.data.user.isEmailVerified),
          notificationPreferences: res.data.user.notificationPreferences || {},
        });
        if (res.data.businessProfile) {
          setBusinessForm((prev) => ({ ...prev, ...res.data.businessProfile }));
        }
        setServiceStatus(res.data.serviceStatus);
      } catch {
        toast.error("Failed to load settings.");
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axiosInstance.put(API_PATHS.SETTINGS.UPDATE, {
        name: userForm.name,
        theme,
        notificationPreferences: userForm.notificationPreferences,
        businessProfile: {
          businessName: businessForm.businessName,
          email: businessForm.email,
          phone: businessForm.phone,
          address: businessForm.address,
          website: businessForm.website,
          taxId: businessForm.taxId,
          defaultCurrency: businessForm.defaultCurrency,
          defaultTaxRate: Number(businessForm.defaultTaxRate) || 0,
          invoicePrefix: businessForm.invoicePrefix || "INV",
          nextInvoiceNumber: Number(businessForm.nextInvoiceNumber) || 1,
          defaultPaymentTerms: businessForm.defaultPaymentTerms,
          invoiceFooter: businessForm.invoiceFooter,
          brandColor: businessForm.brandColor,
        },
      });
      updateUser(res.data.user);
      toast.success("Settings saved successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("logo", file);
    try {
      const res = await axiosInstance.post(API_PATHS.SETTINGS.UPLOAD_LOGO, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setBusinessForm((prev) => ({ ...prev, logoUrl: res.data.logoUrl }));
      updateUser({ logoUrl: res.data.logoUrl });
      toast.success("Logo uploaded.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Logo upload failed.");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      await axiosInstance.post(API_PATHS.AUTH.CHANGE_PASSWORD, passwords);
      toast.success("Password updated!");
      setPasswords({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password.");
    } finally {
      setChangingPass(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await axiosInstance.post(API_PATHS.AUTH.RESEND_VERIFICATION);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Verification email could not be sent.");
    }
  };

  const handleExportData = async () => {
    try {
      const res = await axiosInstance.get(API_PATHS.SETTINGS.EXPORT_DATA, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "credora-data-export.json";
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success("Data export downloaded.");
    } catch {
      toast.error("Failed to export account data.");
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error("Enter your password to confirm deletion.");
      return;
    }
    setDeleting(true);
    try {
      await axiosInstance.delete(API_PATHS.SETTINGS.DELETE_ACCOUNT, {
        data: { password: deletePassword },
      });
      await logout();
      toast.success("Account deleted.");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete account.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#3157D5]" />
      </div>
    );
  }

  const resolvedLogo =
    businessForm.logoUrl && !businessForm.logoUrl.startsWith("http")
      ? `${BASE_URL}${businessForm.logoUrl}`
      : businessForm.logoUrl;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        isLoading={deleting}
        title="Permanently Delete Account?"
        message="This deletes your user profile, invoices, customers, payments, and expenses permanently."
        confirmLabel="Delete Account"
      />

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Business Profile & Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Configure invoicing defaults, branding, theme, notifications, and account security.
        </p>
      </div>

      {/* Main Profile & Business Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
            <div className="flex items-center gap-4">
              {resolvedLogo ? (
                <img
                  src={resolvedLogo}
                  alt="Business logo"
                  className="w-14 h-14 rounded-xl object-cover border border-[#E2E8F0] dark:border-slate-700"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[#3157D5]/10 text-[#3157D5] flex items-center justify-center font-bold text-lg">
                  {(businessForm.businessName || userForm.name || "C").charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="text-base font-semibold">Business Branding & Defaults</h2>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#3157D5] dark:text-[#8CA0FF] hover:underline cursor-pointer mt-1">
                  <Upload className="w-3.5 h-3.5" /> Upload Logo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Theme:</span>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Account Full Name"
              name="fullName"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              required
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Account Email
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  disabled
                  value={userForm.email}
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-500"
                />
                {userForm.isEmailVerified ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A] text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                ) : (
                  <Button type="button" size="small" variant="secondary" onClick={handleResendVerification} icon={Mail}>
                    Verify
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Business Name"
              name="businessName"
              value={businessForm.businessName}
              onChange={(e) => setBusinessForm({ ...businessForm, businessName: e.target.value })}
            />
            <InputField
              label="Business Email"
              name="businessEmail"
              type="email"
              value={businessForm.email}
              onChange={(e) => setBusinessForm({ ...businessForm, email: e.target.value })}
            />
            <InputField
              label="Phone"
              name="phone"
              value={businessForm.phone}
              onChange={(e) => setBusinessForm({ ...businessForm, phone: e.target.value })}
            />
            <InputField
              label="Website"
              name="website"
              value={businessForm.website}
              onChange={(e) => setBusinessForm({ ...businessForm, website: e.target.value })}
            />
            <InputField
              label="Tax / GST / VAT ID"
              name="taxId"
              value={businessForm.taxId}
              onChange={(e) => setBusinessForm({ ...businessForm, taxId: e.target.value })}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                PDF Brand Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={businessForm.brandColor || "#3157D5"}
                  onChange={(e) => setBusinessForm({ ...businessForm, brandColor: e.target.value })}
                  className="h-10 w-14 rounded-lg border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
                />
                <span className="text-xs font-mono text-slate-500">{businessForm.brandColor}</span>
              </div>
            </div>
          </div>

          <TextareaField
            label="Business Address"
            name="address"
            rows={2}
            value={businessForm.address}
            onChange={(e) => setBusinessForm({ ...businessForm, address: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <SelectField
              label="Default Currency"
              name="defaultCurrency"
              value={businessForm.defaultCurrency}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, defaultCurrency: e.target.value })
              }
              options={SUPPORTED_CURRENCIES}
            />
            <InputField
              label="Default Tax (%)"
              name="defaultTaxRate"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={businessForm.defaultTaxRate}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, defaultTaxRate: e.target.value })
              }
            />
            <InputField
              label="Invoice Prefix"
              name="invoicePrefix"
              value={businessForm.invoicePrefix}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, invoicePrefix: e.target.value })
              }
            />
            <InputField
              label="Next Invoice #"
              name="nextInvoiceNumber"
              type="number"
              min="1"
              value={businessForm.nextInvoiceNumber}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, nextInvoiceNumber: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Default Payment Terms"
              name="defaultPaymentTerms"
              value={businessForm.defaultPaymentTerms}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, defaultPaymentTerms: e.target.value })
              }
              options={["Due on receipt", "Net 7", "Net 15", "Net 30", "Net 60"]}
            />
            <InputField
              label="Invoice Footer Text"
              name="invoiceFooter"
              value={businessForm.invoiceFooter}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, invoiceFooter: e.target.value })
              }
            />
          </div>

          {/* Notification Preferences */}
          <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
            <h3 className="text-sm font-semibold mb-3">Notification Preferences</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {[
                { key: "invoiceCreated", label: "Invoice created" },
                { key: "invoiceSent", label: "Invoice sent" },
                { key: "paymentRecorded", label: "Payment recorded" },
                { key: "invoiceOverdue", label: "Overdue invoice alerts" },
                { key: "expenseAdded", label: "Expense logged" },
                { key: "aiExtraction", label: "AI extraction alerts" },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(userForm.notificationPreferences?.[item.key])}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        notificationPreferences: {
                          ...userForm.notificationPreferences,
                          [item.key]: e.target.checked,
                        },
                      })
                    }
                    className="rounded text-[#3157D5]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" isLoading={saving} icon={Save}>
              Save Profile & Settings
            </Button>
          </div>
        </div>
      </form>

      {/* Password & Integrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleChangePassword}
          className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#3157D5]" /> Change Password
          </h2>
          <InputField
            label="Current Password"
            name="currentPassword"
            type="password"
            required
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
          />
          <InputField
            label="New Password"
            name="newPassword"
            type="password"
            required
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
          />
          <Button type="submit" isLoading={changingPass}>
            Update Password
          </Button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold">Connected Services & Data Export</h2>
          {serviceStatus && (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                <span>AI Engine ({serviceStatus.ai?.provider})</span>
                <span className={serviceStatus.ai?.configured ? "text-[#16A34A] font-semibold" : "text-[#D97706]"}>
                  {serviceStatus.ai?.configured ? "Configured" : "Not configured"}
                </span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                <span>Email Delivery (Resend)</span>
                <span className={serviceStatus.email?.configured ? "text-[#16A34A] font-semibold" : "text-[#D97706]"}>
                  {serviceStatus.email?.configured ? "Configured" : "Not configured"}
                </span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                <span>File Storage ({serviceStatus.storage?.provider})</span>
                <span className="text-[#16A34A] font-semibold">Active</span>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={handleExportData} icon={Download}>
              Export Account Data (JSON)
            </Button>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-[#DC2626]">Danger Zone</p>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="Confirm password to delete account"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="flex-1 h-9 px-3 rounded-lg border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 text-xs"
              />
              <Button
                variant="danger"
                size="small"
                icon={Trash2}
                onClick={() => setDeleteModalOpen(true)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
