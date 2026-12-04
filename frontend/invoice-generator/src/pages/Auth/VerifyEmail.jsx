import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import CredoraLogo from "../../components/ui/CredoraLogo";
import { useAuth } from "../../context/AuthContext";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const { updateUser } = useAuth();

  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    const runVerify = async () => {
      if (!token) {
        setStatus("error");
        setMessage("Verification token is missing.");
        return;
      }
      try {
        const res = await axiosInstance.post(API_PATHS.AUTH.VERIFY_EMAIL, { token });
        setStatus("success");
        setMessage(res.data.message || "Email verified successfully.");
        updateUser({ isEmailVerified: true });
      } catch (err) {
        setStatus("error");
        setMessage(err.response?.data?.message || "Verification link is invalid or expired.");
      }
    };
    runVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-sm p-8 text-center">
        <div className="mb-5">
          <CredoraLogo size="md" />
        </div>

        {status === "verifying" && (
          <div className="py-4 flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#3157D5]" />
            <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
          </div>
        )}

        {status === "success" && (
          <div className="py-4 flex flex-col items-center gap-3">
            <CheckCircle2 className="w-10 h-10 text-[#16A34A]" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Email Verified</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
            <Link
              to="/dashboard"
              className="mt-3 px-5 py-2.5 bg-[#3157D5] hover:bg-[#2748B8] text-white rounded-lg text-sm font-semibold"
            >
              Go to Dashboard
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="py-4 flex flex-col items-center gap-3">
            <AlertCircle className="w-10 h-10 text-[#DC2626]" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Verification Failed</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
            <Link
              to="/login"
              className="mt-3 px-5 py-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-sm font-semibold"
            >
              Return to Sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
