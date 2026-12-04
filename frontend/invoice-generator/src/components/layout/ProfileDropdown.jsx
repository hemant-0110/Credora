import { ChevronDown, LogOut, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ProfileDropdown = ({
  isOpen,
  onToggle,
  avatar,
  companyName,
  email,
  onLogout,
}) => {
  const navigate = useNavigate();

  const handleSignOut = async (e) => {
    e.preventDefault();
    await onLogout();
    navigate("/");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center space-x-2.5 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        {avatar ? (
          <img
            src={avatar}
            alt="Profile avatar"
            className="h-8 w-8 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
          />
        ) : (
          <div className="h-8 w-8 bg-[#3157D5] rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-semibold text-xs">
              {(companyName || email || "C").charAt(0).toUpperCase()}
            </span>
          </div>
        )}
        <div className="hidden md:block text-left max-w-[140px]">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
            {companyName || "Account"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400 hidden sm:block" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-[#E2E8F0] dark:border-slate-800 py-2 z-50">
          <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
              {companyName || "Account"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            Business & Account Settings
          </button>

          <div className="border-t border-[#E2E8F0] dark:border-slate-800 mt-1.5 pt-1.5">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
