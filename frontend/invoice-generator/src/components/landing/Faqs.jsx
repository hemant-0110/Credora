import React, { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { FAQS } from "../../utils/data";

const FaqItem = ({ faq, isOpen, onClick }) => (
  <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer transition-colors text-left"
    >
      <span className="text-sm sm:text-base font-medium text-slate-900 dark:text-white pr-4">
        {faq.question}
      </span>
      <ChevronDown
        className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform duration-200 ${
          isOpen ? "rotate-180" : ""
        }`}
      />
    </button>
    {isOpen && (
      <div className="px-5 pb-5 pt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-[#E2E8F0] dark:border-slate-800">
        {faq.answer}
      </div>
    )}
  </div>
);

const Faqs = () => {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <>
      <section
        id="faq"
        className="py-20 bg-[#F8FAFC] dark:bg-[#0B1120] border-t border-[#E2E8F0] dark:border-slate-800"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-2 text-sm">
              Key details about Credora invoicing, security, and AI workflows.
            </p>
          </div>
          <div className="space-y-3">
            {FAQS.map((faq, index) => (
              <FaqItem
                key={index}
                faq={faq}
                isOpen={openIndex === index}
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-white dark:bg-slate-900 border-t border-[#E2E8F0] dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#3157D5] px-6 py-10 sm:px-12 text-center text-white shadow-lg shadow-[#3157D5]/20">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Ready to streamline your business finances?
            </h2>
            <p className="text-blue-100 mt-2 text-sm sm:text-base max-w-xl mx-auto">
              Create your Credora account and start issuing invoices, tracking expenses, and
              analyzing real-time profit in minutes.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 bg-white text-[#3157D5] hover:bg-slate-100 px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors"
              >
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center border border-white/40 text-white hover:bg-white/10 px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Faqs;
