import React from "react";

const TextareaField = ({ icon: Icon, label, name, className = "", ...props }) => {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute top-3 left-0 pl-3 flex items-center pointer-events-none">
            <Icon className="w-4 h-4 text-slate-400" />
          </div>
        )}
        <textarea
          id={name}
          name={name}
          rows={3}
          {...props}
          className={`w-full pr-3 py-2 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 resize-y focus:outline-none focus:ring-2 focus:ring-[#3157D5]/40 focus:border-[#3157D5] transition-colors ${
            Icon ? "pl-9" : "pl-3"
          }`}
        />
      </div>
    </div>
  );
};

export default TextareaField;
