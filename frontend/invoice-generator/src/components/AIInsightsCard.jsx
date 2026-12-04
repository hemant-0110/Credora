import { useState, useEffect } from "react";
import { AlertCircle, RefreshCw, Sparkles } from "lucide-react";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

const AIInsightsCard = () => {
  const [insights, setInsights] = useState([]);
  const [isAiGenerated, setIsAiGenerated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [configError, setConfigError] = useState("");

  const fetchInsights = async () => {
    setIsLoading(true);
    setConfigError("");
    try {
      const response = await axiosInstance.get(API_PATHS.AI.GET_DASHBOARD_SUMMARY);
      setInsights(response.data.insights || []);
      setIsAiGenerated(Boolean(response.data.isAiGenerated));
    } catch (error) {
      const msg = error.response?.data?.message || "AI insights are currently unavailable.";
      setConfigError(msg);
      setInsights([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3157D5]/10 dark:bg-[#3157D5]/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#3157D5] dark:text-[#8CA0FF]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Credora Intelligence Insights
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAiGenerated ? "AI-generated analysis from your ledger" : "Automated workspace summary"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchInsights}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-2.5 animate-pulse">
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
        </div>
      ) : configError ? (
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{configError}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {insights.map((insight, index) => {
            const isObj = typeof insight === "object" && insight !== null;
            return (
              <div
                key={index}
                className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800"
              >
                {isObj ? (
                  <>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {insight.title}
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#3157D5]/10 text-[#3157D5] dark:text-[#8CA0FF]">
                        {insight.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {insight.summary}
                    </p>
                    {insight.recommendation && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                        Suggestion: {insight.recommendation}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{insight}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AIInsightsCard;
