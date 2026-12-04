import React from "react";
import { Link } from "react-router-dom";
import Header from "../../components/landing/Header";
import Footer from "../../components/landing/Footer";

const Terms = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-800 dark:text-slate-200">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16 w-full">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-8 md:p-12 shadow-sm space-y-4">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Terms of Service</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Credora provides invoicing, payment tracking, expense logging, reporting, and
            AI-assisted financial tools. You remain responsible for verifying tax rates, compliance
            obligations, and invoice accuracy before issuing documents to clients.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            AI-generated invoice drafts, expense categorizations, document extractions, and
            financial insights are advisory only and require explicit confirmation before saving or
            sending. Credora is distributed under the MIT License.
          </p>
          <div className="pt-4 flex gap-3">
            <Link
              to="/contact"
              className="px-5 py-2.5 bg-[#3157D5] hover:bg-[#2748B8] text-white rounded-lg text-sm font-semibold"
            >
              Contact About Terms
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-sm font-medium"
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

export default Terms;
