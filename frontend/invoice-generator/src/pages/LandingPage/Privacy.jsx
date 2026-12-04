import React from "react";
import { Link } from "react-router-dom";
import Header from "../../components/landing/Header";
import Footer from "../../components/landing/Footer";

const Privacy = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-800 dark:text-slate-200">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16 w-full">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-8 md:p-12 shadow-sm space-y-4">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Credora stores only the account, business profile, customer, invoice, payment, expense,
            and notification data you enter into your workspace. Every database query is strictly
            isolated to your authenticated user ID.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Passwords are hashed using bcrypt before persistence. Refresh tokens are stored as
            HMAC-SHA256 digests and delivered via HTTP-only cookies. AI features run exclusively on
            the backend so provider keys are never exposed to the browser.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            You can export your complete financial records in JSON format or permanently delete your
            account and all associated records from Settings.
          </p>
          <div className="pt-4 flex gap-3">
            <Link
              to="/contact"
              className="px-5 py-2.5 bg-[#3157D5] hover:bg-[#2748B8] text-white rounded-lg text-sm font-semibold"
            >
              Contact Support
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-sm font-medium"
            >
              Back Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
