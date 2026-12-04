import { Loader2 } from "lucide-react";

const Button = ({
  variant = "primary",
  size = "medium",
  isLoading = false,
  children,
  icon: Icon,
  className = "",
  disabled,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#3157D5]/50 focus:ring-offset-1 dark:focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

  const variantClasses = {
    primary:
      "bg-[#3157D5] hover:bg-[#2748B8] text-white shadow-sm shadow-[#3157D5]/20",
    secondary:
      "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700",
    ghost:
      "bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300",
    danger:
      "bg-[#DC2626] hover:bg-red-700 text-white shadow-sm",
  };

  const sizeClasses = {
    small: "px-3 py-1.5 h-8 text-xs",
    medium: "px-4 py-2 h-10 text-sm",
    large: "px-6 py-3 h-11 text-base",
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant] || variantClasses.primary} ${sizeClasses[size] || sizeClasses.medium} ${className}`}
      disabled={isLoading || disabled}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin mr-2" />
      ) : (
        Icon && <Icon className="w-4 h-4 mr-2 flex-shrink-0" />
      )}
      {children}
    </button>
  );
};

export default Button;
