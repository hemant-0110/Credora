import React from "react";

const SelectField = ({ label, name, options = [], className = "", ...props }) => {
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
      <select
        id={name}
        name={name}
        {...props}
        className="w-full h-10 px-3 py-2 border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#3157D5]/40 focus:border-[#3157D5] transition-colors"
      >
        {options.map((option) => {
          const val = typeof option === "object" ? option.value : option;
          const lbl = typeof option === "object" ? option.label : option;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </div>
  );
};

export default SelectField;
