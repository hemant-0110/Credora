import React, { useState } from "react";
import { Eye, EyeOff, Loader2, Mail, Lock, ArrowRight, User } from "lucide-react";
import { API_PATHS } from "../../utils/apiPaths";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../utils/axiosInstance";
import { Link, useNavigate } from "react-router-dom";
import { validateEmail, validatePassword } from "../../utils/helper";
import CredoraLogo from "../../components/ui/CredoraLogo";
import ThemeToggle from "../../components/ui/ThemeToggle";
import toast from "react-hot-toast";

const SignUp = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: "",
  });
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const validateName = (name) => {
    if (!name.trim()) return "Full name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    if (name.trim().length > 80) return "Name must be under 80 characters";
    return "";
  };

  const validateConfirmPassword = (confirmPassword, password) => {
    if (!confirmPassword) return "Please confirm your password";
    if (confirmPassword !== password) return "Passwords do not match";
    return "";
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextVal = type === "checkbox" ? checked : value;
    setFormData((prev) => ({ ...prev, [name]: nextVal }));

    if (name === "termsAccepted") {
      setFieldErrors((prev) => ({
        ...prev,
        termsAccepted: checked ? "" : "You must accept the Terms of Service",
      }));
    } else if (touched[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (name === "name") next.name = validateName(value);
        if (name === "email") next.email = validateEmail(value);
        if (name === "password") {
          next.password = validatePassword(value);
          if (touched.confirmPassword) {
            next.confirmPassword = validateConfirmPassword(formData.confirmPassword, value);
          }
        }
        if (name === "confirmPassword") {
          next.confirmPassword = validateConfirmPassword(value, formData.password);
        }
        return next;
      });
    }
    if (error) setError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (name === "name") next.name = validateName(formData.name);
      if (name === "email") next.email = validateEmail(formData.email);
      if (name === "password") next.password = validatePassword(formData.password);
      if (name === "confirmPassword") {
        next.confirmPassword = validateConfirmPassword(
          formData.confirmPassword,
          formData.password
        );
      }
      return next;
    });
  };

  const isFormValid = () =>
    !validateName(formData.name) &&
    !validateEmail(formData.email) &&
    !validatePassword(formData.password) &&
    !validateConfirmPassword(formData.confirmPassword, formData.password) &&
    formData.termsAccepted;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nameError = validateName(formData.name);
    const emailError = validateEmail(formData.email);
    const passwordError = validatePassword(formData.password);
    const confirmPasswordError = validateConfirmPassword(
      formData.confirmPassword,
      formData.password
    );
    const termsError = formData.termsAccepted
      ? ""
      : "Please accept the Terms of Service and Privacy Policy.";

    if (nameError || emailError || passwordError || confirmPasswordError || termsError) {
      setFieldErrors({
        name: nameError,
        email: emailError,
        password: passwordError,
        confirmPassword: confirmPasswordError,
        termsAccepted: termsError,
      });
      setTouched({ name: true, email: true, password: true, confirmPassword: true });
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.REGISTER, {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        termsAccepted: formData.termsAccepted,
      });

      const data = response.data;
      if (response.status === 201 && data.token) {
        login(data, data.token);
        toast.success(
          data.emailVerificationSent
            ? "Account created! Check your inbox to verify your email."
            : "Welcome to Credora!"
        );
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col justify-center px-4 py-10">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md mx-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-sm p-8">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block mb-4">
            <CredoraLogo size="md" />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Create your Credora account
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Start managing invoices, expenses, and cash flow.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleInputChange}
                onBlur={handleBlur}
                placeholder="Enter your full name"
                className={`w-full h-10 pl-10 pr-4 border rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  fieldErrors.name && touched.name
                    ? "border-red-400 focus:ring-red-400/30"
                    : "border-[#E2E8F0] dark:border-slate-700 focus:ring-[#3157D5]/30 focus:border-[#3157D5]"
                }`}
              />
            </div>
            {fieldErrors.name && touched.name && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                onBlur={handleBlur}
                placeholder="Enter your email"
                className={`w-full h-10 pl-10 pr-4 border rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  fieldErrors.email && touched.email
                    ? "border-red-400 focus:ring-red-400/30"
                    : "border-[#E2E8F0] dark:border-slate-700 focus:ring-[#3157D5]/30 focus:border-[#3157D5]"
                }`}
              />
            </div>
            {fieldErrors.email && touched.email && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                value={formData.password}
                onChange={handleInputChange}
                onBlur={handleBlur}
                placeholder="Create a password"
                className={`w-full h-10 pl-10 pr-10 border rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  fieldErrors.password && touched.password
                    ? "border-red-400 focus:ring-red-400/30"
                    : "border-[#E2E8F0] dark:border-slate-700 focus:ring-[#3157D5]/30 focus:border-[#3157D5]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && touched.password && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                value={formData.confirmPassword}
                onChange={handleInputChange}
                onBlur={handleBlur}
                placeholder="Confirm your password"
                className={`w-full h-10 pl-10 pr-10 border rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  fieldErrors.confirmPassword && touched.confirmPassword
                    ? "border-red-400 focus:ring-red-400/30"
                    : "border-[#E2E8F0] dark:border-slate-700 focus:ring-[#3157D5]/30 focus:border-[#3157D5]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.confirmPassword && touched.confirmPassword && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div>
            <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                name="termsAccepted"
                checked={formData.termsAccepted}
                onChange={handleInputChange}
                className="mt-0.5 rounded border-slate-300 text-[#3157D5] focus:ring-[#3157D5]"
              />
              <span>
                I agree to the{" "}
                <Link to="/terms" className="text-[#3157D5] dark:text-[#6478F2] hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/privacy" className="text-[#3157D5] dark:text-[#6478F2] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {fieldErrors.termsAccepted && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.termsAccepted}
              </p>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-600 dark:text-red-300 text-xs font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !isFormValid()}
            className="w-full h-10 bg-[#3157D5] hover:bg-[#2748B8] text-white rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-slate-800 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="text-[#3157D5] dark:text-[#6478F2] font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
