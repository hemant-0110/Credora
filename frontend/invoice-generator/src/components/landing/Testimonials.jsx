import React from "react";
import { Quote } from "lucide-react";
import { TESTIMONIALS } from "../../utils/data";

const Testimonials = () => {
  return (
    <section id="testimonials" className="py-20 bg-white dark:bg-slate-900 border-t border-[#E2E8F0] dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3157D5] dark:text-[#6478F2]">
            Customer Stories (Sample Content)
          </p>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
            Designed for modern service businesses
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Note: The reviews below are illustrative sample personas for demonstration purposes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, index) => (
            <div
              key={index}
              className="bg-[#F8FAFC] dark:bg-slate-800/60 rounded-xl p-6 border border-[#E2E8F0] dark:border-slate-800 flex flex-col justify-between"
            >
              <div>
                <Quote className="w-5 h-5 text-[#3157D5] dark:text-[#6478F2] mb-4" />
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
                  "{t.quote}"
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-[#E2E8F0] dark:border-slate-700">
                <div className="w-9 h-9 rounded-lg bg-[#3157D5] text-white text-xs font-semibold flex items-center justify-center flex-shrink-0">
                  {t.initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.author}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.title}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
