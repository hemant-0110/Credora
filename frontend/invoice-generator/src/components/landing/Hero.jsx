import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, FileText, Sparkles, TrendingUp } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const Hero = () => {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative bg-[#F8FAFC] dark:bg-[#0B1120] pt-28 pb-20 lg:pt-36 lg:pb-28 overflow-hidden border-b border-[#E2E8F0] dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3157D5]/10 dark:bg-[#3157D5]/20 text-[#3157D5] dark:text-[#8CA0FF] text-xs font-semibold mb-6 border border-[#3157D5]/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Your business finances, intelligently managed</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] mb-6">
            Take control of your business finances.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
            Create invoices, track payments, understand your cash flow and automate repetitive
            financial work with an intelligent financial workspace.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#3157D5] hover:bg-[#2748B8] text-white px-7 py-3 rounded-lg font-semibold text-sm shadow-sm shadow-[#3157D5]/25 transition-colors"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#3157D5] hover:bg-[#2748B8] text-white px-7 py-3 rounded-lg font-semibold text-sm shadow-sm shadow-[#3157D5]/25 transition-colors"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}

            <a
              href="#features"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 px-7 py-3 rounded-lg font-semibold text-sm transition-colors"
            >
              Explore Features
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> Multi-currency invoicing & PDF
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> Real-time expense & payment tracking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> Human-confirmed AI workflows
            </span>
          </div>
        </div>

        {/* Product Introduction Preview Frame */}
        <div className="mt-14 max-w-5xl mx-auto">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/60 dark:shadow-black/40 overflow-hidden">
            <div className="h-9 bg-slate-100 dark:bg-slate-800/80 border-b border-[#E2E8F0] dark:border-slate-800 px-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Credora Financial Workspace — Sample Product Preview
              </span>
              <div className="w-10" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 text-left">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
                    Unified Finance Hub
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-2">
                    Built for clarity from invoice to net profit
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                    Stop stitching together invoice templates, spreadsheets, and email threads.
                    Credora links every customer, invoice, payment, and expense in one audited ledger.
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-800">
                    <FileText className="w-4 h-4 text-[#3157D5]" />
                    <div className="text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Server-verified invoice math
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Minor-unit calculations for discounts, taxes & balances
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-800">
                    <TrendingUp className="w-4 h-4 text-[#16A34A]" />
                    <div className="text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Profit & Loss in real time
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Interactive cash-flow charts and CSV/PDF exports
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div
                role="region"
                aria-label="Credora Workspace Preview"
                className="lg:col-span-7 bg-[#F8FAFC] dark:bg-slate-950 p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Credora Overview (Sample Data)
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[#3157D5]/10 text-[#3157D5] dark:text-[#8CA0FF] font-medium">
                    Live Workspace UI
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-left">
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Revenue</p>
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      $24,850
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Expenses</p>
                    <p className="text-sm sm:text-base font-bold text-[#DC2626] mt-0.5">$4,120</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Net Profit</p>
                    <p className="text-sm sm:text-base font-bold text-[#16A34A] mt-0.5">$20,730</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 space-y-2.5 text-left">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <span>Recent Invoices</span>
                    <span className="text-[11px] text-slate-400">Sample</span>
                  </div>
                  {[
                    { id: "INV-104", client: "Northstar Studio", amount: "$3,500.00", status: "Paid", cls: "text-[#16A34A] bg-emerald-500/10" },
                    { id: "INV-105", client: "Apex Systems", amount: "$1,850.00", status: "Partially Paid", cls: "text-[#3157D5] bg-[#3157D5]/10" },
                    { id: "INV-106", client: "Beacon Labs", amount: "$920.00", status: "Sent", cls: "text-[#D97706] bg-amber-500/10" },
                  ].map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between text-xs py-1.5 border-t border-[#E2E8F0] dark:border-slate-800"
                    >
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {row.id}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400 truncate max-w-[140px]">
                        {row.client}
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white">{row.amount}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${row.cls}`}>
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
