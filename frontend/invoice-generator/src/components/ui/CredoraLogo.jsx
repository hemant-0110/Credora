import React from "react";

const CredoraLogo = ({ size = "md", showText = true, lightText = false }) => {
  const sizes = {
    sm: "w-7 h-7",
    md: "w-9 h-9",
    lg: "w-11 h-11",
  };

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${sizes[size] || sizes.md} rounded-lg bg-[#3157D5] flex items-center justify-center shadow-sm shadow-[#3157D5]/25 flex-shrink-0`}
      >
        <svg viewBox="0 0 36 36" fill="none" className="w-5 h-5">
          <path
            d="M19 8.5C13.753 8.5 9.5 12.753 9.5 18C9.5 23.247 13.753 27.5 19 27.5C22.37 27.5 25.33 25.74 27 23.09"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="24.5" cy="13" r="2.75" fill="#6478F2" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>
      {showText && (
        <span
          className={`font-bold tracking-tight ${
            size === "lg" ? "text-xl" : "text-lg"
          } ${lightText ? "text-white" : "text-slate-900 dark:text-white"}`}
        >
          Credora
        </span>
      )}
    </div>
  );
};

export default CredoraLogo;
