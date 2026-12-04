import React from "react";
import { Link } from "react-router-dom";
import { Mail, ShieldCheck } from "lucide-react";
import Header from "../../components/landing/Header";
import Footer from "../../components/landing/Footer";

const Contact = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-800 dark:text-slate-200">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16 w-full">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-8 md:p-12 shadow-sm">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">
            Contact & Support
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-8">
            Have questions about self-hosting Credora, configuring AI/email credentials, or
            reporting an issue? Reach out via the channels below.
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-4 p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <Mail className="w-5 h-5 text-[#3157D5] mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  General & Technical Inquiries
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Configure your organization support address in deployment settings or contact the
                  original maintainer at{" "}
                  <a
                    href="mailto:harsimar1288@gmail.com"
                    className="text-[#3157D5] dark:text-[#6478F2] hover:underline font-medium"
                  >
                    harsimar1288@gmail.com
                  </a>
                  .
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <ShieldCheck className="w-5 h-5 text-[#16A34A] mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Data & Account Management
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Signed-in users can export all account records or permanently delete their account
                  from Settings at any time.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex gap-3">
            <Link
              to="/"
              className="px-5 py-2.5 bg-[#3157D5] hover:bg-[#2748B8] text-white rounded-lg text-sm font-semibold transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
