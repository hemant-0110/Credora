import { ArrowRight, BarChart3, CheckCircle2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { BENEFITS, FEATURES, HOW_IT_WORKS } from "../../utils/data";

const Features = () => {
  return (
    <>
      {/* Key Features */}
      <section id="features" className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
              Core Capabilities
            </p>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
              Everything required to run your billing and cash flow
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-3 text-base">
              Designed for freelancers, startups, and small businesses who need accuracy without enterprise bloat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, index) => (
              <div
                key={index}
                className="bg-[#F8FAFC] dark:bg-slate-800/60 rounded-xl p-6 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#3157D5]/40 transition-colors"
              >
                <div className="w-11 h-11 bg-[#3157D5]/10 dark:bg-[#3157D5]/20 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-5 h-5 text-[#3157D5] dark:text-[#8CA0FF]" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How Credora Works */}
      <section
        id="how-it-works"
        className="py-20 bg-[#F8FAFC] dark:bg-[#0B1120] border-y border-[#E2E8F0] dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
              Workflow
            </p>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
              How Credora works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-[#E2E8F0] dark:border-slate-800"
              >
                <span className="inline-block text-xs font-mono font-bold text-[#3157D5] dark:text-[#6478F2] bg-[#3157D5]/10 px-2.5 py-1 rounded-md mb-4">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Functionality Showcase */}
      <section id="ai-showcase" className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
                <Sparkles className="w-3.5 h-3.5" /> Credora Intelligence
              </div>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                Practical AI that reduces manual bookkeeping
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mt-4 leading-relaxed">
                Convert unstructured client messages into structured invoices, categorize expenses,
                extract receipt line items, and query your live financial performance—always with
                validation and explicit user approval before saving.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>AI Invoice Generator:</strong> Turn natural language into editable line
                    items, taxes, and due dates.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Data-Grounded Assistant:</strong> Ask about overdue balances, top debtors,
                    or monthly revenue using your real database records.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Document & Expense Extraction:</strong> Suggest categories and extract
                    receipts with confidence flags.
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-6 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Example Prompt → Structured Output
              </div>
              <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300">
                “Create an invoice for website development for ABC Solutions. The project costs
                $3,500 and payment is due within 15 days.”
              </div>
              <div className="p-4 rounded-lg bg-[#3157D5]/5 dark:bg-[#3157D5]/15 border border-[#3157D5]/20 text-xs space-y-2">
                <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
                  <span>Client: ABC Solutions</span>
                  <span>Terms: Net 15</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Website Development (1 × $3,500.00)</span>
                  <span className="font-mono font-semibold">$3,500.00</span>
                </div>
                <p className="text-[11px] text-[#3157D5] dark:text-[#8CA0FF] pt-1">
                  Requires your review & confirmation before saving.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Financial Analytics & Benefits */}
      <section
        id="analytics-preview"
        className="py-20 bg-[#F8FAFC] dark:bg-[#0B1120] border-t border-[#E2E8F0] dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
                <BarChart3 className="w-3.5 h-3.5" /> Financial Visibility
              </div>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                Built for freelancers & growing teams
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mt-3 text-sm leading-relaxed">
                Every chart, KPI, and profit-and-loss breakdown updates directly from your saved
                invoices, payments, and expenses.
              </p>
              <Link
                to="/signup"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#3157D5] dark:text-[#6478F2] hover:underline"
              >
                Create your workspace <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {BENEFITS.map((b, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#3157D5]/10 flex items-center justify-center mb-3">
                    <b.icon className="w-4 h-4 text-[#3157D5] dark:text-[#8CA0FF]" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                    {b.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {b.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Features;
