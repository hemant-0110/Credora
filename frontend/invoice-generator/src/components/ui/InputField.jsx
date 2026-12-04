import React from "react";

const InputField = ({ icon: Icon, label, name, error, className = "", ...props }) => {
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
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon className="w-4 h-4 text-slate-400" />
          </div>
        )}
        <input
          id={name}
          name={name}
          {...props}
          className={`w-full h-10 pr-3 py-2 border rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#3157D5]/40 focus:border-[#3157D5] disabled:bg-slate-50 dark:disabled:bg-slate-800/60 disabled:cursor-not-allowed transition-colors ${
            error
              ? "border-red-400 dark:border-red-500"
              : "border-[#E2E8F0] dark:border-slate-700"
          } ${Icon ? "pl-9" : "pl-3"}`}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};

export default InputField;
