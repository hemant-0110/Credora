import React from "react";
import { Link } from "react-router-dom";
import Header from "../../components/landing/Header";
import Footer from "../../components/landing/Footer";

const About = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-800 dark:text-slate-200">
      <Header />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-16 w-full">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-8 md:p-12 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
            About Credora
          </p>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mt-2 mb-4">
            Your business finances, intelligently managed.
          </h1>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            Credora is a full-stack business finance and invoicing workspace built for freelancers,
            independent professionals, startups, and small businesses. It unifies structured
            invoicing, customer ledgers, expense tracking, payment reconciliation, financial
            reporting, and AI-assisted workflows in one secure platform.
          </p>

          <div className="grid gap-5 md:grid-cols-2 mb-8">
            <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <h2 className="font-semibold text-slate-900 dark:text-white mb-2">
                Built on accuracy
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                All invoice totals, discounts, taxes, and payment balances are calculated
                server-side in integer minor units, and AI outputs always require human review before
                saving.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <h2 className="font-semibold text-slate-900 dark:text-white mb-2">
                Open-source lineage
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Credora evolved from the open-source Finvoice AI foundation created by Harsimar
                Preet Singh Sahota under the MIT License, preserving full attribution.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/signup"
              className="px-5 py-2.5 bg-[#3157D5] hover:bg-[#2748B8] text-white rounded-lg text-sm font-semibold transition-colors"
            >
              Get Started
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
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

export default About;
