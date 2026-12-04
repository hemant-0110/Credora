import { useState, useEffect, useRef } from "react";
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  LogOut,
  Menu,
  Receipt,
  Search,
  Users,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import ProfileDropdown from "./ProfileDropdown";
import { NAVIGATION_MENU } from "../../utils/data";
import CredoraLogo from "../ui/CredoraLogo";
import ThemeToggle from "../ui/ThemeToggle";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { formatCurrency } from "../../utils/helper";

const NavigationItem = ({ item, isActive, onClick, isCollapsed }) => {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={() => onClick(item.id)}
      title={isCollapsed ? item.name : undefined}
      className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors duration-150 cursor-pointer ${
        isActive
          ? "bg-[#3157D5]/10 text-[#3157D5] dark:bg-[#3157D5]/20 dark:text-[#8CA0FF]"
          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100"
      }`}
    >
      <Icon
        className={`h-4 w-4 flex-shrink-0 ${
          isActive
            ? "text-[#3157D5] dark:text-[#8CA0FF]"
            : "text-slate-500 dark:text-slate-400"
        }`}
      />
      {!isCollapsed && <span className="ml-3 truncate">{item.name}</span>}
    </button>
  );
};

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const [isMobile, setIsMobile] = useState(false);

  const activeNavItem = (() => {
    const p = location.pathname.replace(/^\/+/, "");
    if (!p || p.startsWith("dashboard")) return "dashboard";
    if (p.startsWith("invoices")) return "invoices";
    if (p.startsWith("customers")) return "customers";
    if (p.startsWith("expenses")) return "expenses";
    if (p.startsWith("payments")) return "payments";
    if (p.startsWith("reports")) return "reports";
    if (p.startsWith("intelligence")) return "intelligence";
    if (p.startsWith("notifications")) return "notifications";
    if (p.startsWith("settings") || p.startsWith("profile")) return "settings";
    return "dashboard";
  })();

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await axiosInstance.get(API_PATHS.NOTIFICATIONS.LIST, {
        params: { limit: 8 },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    const onRefresh = () => fetchNotifications();
    window.addEventListener("credora:notifications-updated", onRefresh);
    return () => window.removeEventListener("credora:notifications-updated", onRefresh);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      setProfileDropdownOpen(false);
      setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await axiosInstance.get(API_PATHS.SEARCH, {
          params: { q: trimmed },
        });
        setSearchResults(res.data);
        setSearchOpen(true);
      } catch {
        // ignore search errors
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleNavigation = (itemId) => {
    navigate(`/${itemId}`);
    if (isMobile) setSidebarOpen(false);
  };

  const handleMarkRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await axiosInstance.put(API_PATHS.NOTIFICATIONS.MARK_READ(notif._id));
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setNotifOpen(false);
      if (notif.link) navigate(notif.link);
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axiosInstance.put(API_PATHS.NOTIFICATIONS.MARK_ALL_READ);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const hasSearchMatches =
    searchResults &&
    (searchResults.invoices?.length > 0 ||
      searchResults.customers?.length > 0 ||
      searchResults.expenses?.length > 0 ||
      searchResults.payments?.length > 0);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 transition-all duration-200 ${
          isMobile
            ? sidebarOpen
              ? "translate-x-0 w-64"
              : "-translate-x-full w-64"
            : sidebarCollapsed
            ? "translate-x-0 w-[72px]"
            : "translate-x-0 w-64"
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <Link to="/dashboard" className="flex items-center min-w-0">
            <CredoraLogo size="sm" showText={isMobile || !sidebarCollapsed} />
          </Link>
          {!isMobile && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAVIGATION_MENU.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              isActive={activeNavItem === item.id}
              onClick={handleNavigation}
              isCollapsed={!isMobile && sidebarCollapsed}
            />
          ))}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 flex-shrink-0 text-slate-500 dark:text-slate-400" />
            {(isMobile || !sidebarCollapsed) && <span className="ml-3">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content Shell */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          isMobile ? "ml-0" : sidebarCollapsed ? "ml-[72px]" : "ml-64"
        }`}
      >
        <header className="h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {isMobile && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5 text-slate-600 dark:text-slate-300" />
              </button>
            )}

            {/* Global Search */}
            <div ref={searchRef} className="relative w-full max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  if (searchResults) setSearchOpen(true);
                }}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoices, customers, expenses, payments..."
                className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3157D5]/40 focus:border-[#3157D5]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults(null);
                    setSearchOpen(false);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {searchOpen && searchQuery.trim() && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                  {!hasSearchMatches ? (
                    <div className="p-4 text-sm text-slate-500 dark:text-slate-400 text-center">
                      No matching financial records found for "{searchQuery}".
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {searchResults.invoices?.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Invoices
                          </p>
                          {searchResults.invoices.map((inv) => (
                            <button
                              key={inv._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/invoices/${inv._id}`);
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-sm cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-[#3157D5] flex-shrink-0" />
                                <span className="truncate font-medium">
                                  {inv.invoiceNumber} — {inv.billTo?.clientName}
                                </span>
                              </span>
                              <span className="text-xs text-slate-500 ml-2">
                                {formatCurrency(inv.total, inv.currency)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.customers?.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Customers
                          </p>
                          {searchResults.customers.map((c) => (
                            <button
                              key={c._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/customers?selected=${c._id}`);
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-sm cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <Users className="w-4 h-4 text-[#6478F2] flex-shrink-0" />
                                <span className="truncate font-medium">{c.name}</span>
                              </span>
                              <span className="text-xs text-slate-500 truncate ml-2">
                                {c.email || c.businessName}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.expenses?.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Expenses
                          </p>
                          {searchResults.expenses.map((exp) => (
                            <button
                              key={exp._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate("/expenses");
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-sm cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <Receipt className="w-4 h-4 text-[#D97706] flex-shrink-0" />
                                <span className="truncate font-medium">
                                  {exp.merchant} ({exp.category})
                                </span>
                              </span>
                              <span className="text-xs text-slate-500 ml-2">
                                {formatCurrency(exp.amount, exp.currency)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.payments?.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Payments
                          </p>
                          {searchResults.payments.map((p) => (
                            <button
                              key={p._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate("/payments");
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-sm cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <CreditCard className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                                <span className="truncate font-medium">
                                  {p.invoice?.invoiceNumber || "Payment"} ({p.paymentMethod})
                                </span>
                              </span>
                              <span className="text-xs text-slate-500 ml-2">
                                {formatCurrency(p.amount, p.currency)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setProfileDropdownOpen(false);
                  setNotifOpen((o) => !o);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#3157D5] text-white text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs text-[#3157D5] dark:text-[#6478F2] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                            !n.isRead ? "bg-[#3157D5]/5 dark:bg-[#3157D5]/10" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-[#3157D5] mt-1 flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2.5 border-t border-[#E2E8F0] dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate("/notifications");
                      }}
                      className="text-xs font-medium text-[#3157D5] dark:text-[#6478F2] hover:underline cursor-pointer"
                    >
                      View notification center
                    </button>
                  </div>
                </div>
              )}
            </div>

            <ProfileDropdown
              isOpen={profileDropdownOpen}
              onToggle={(e) => {
                e.stopPropagation();
                setNotifOpen(false);
                setProfileDropdownOpen((o) => !o);
              }}
              avatar={user?.logoUrl || user?.avatar || ""}
              companyName={user?.businessName || user?.name || ""}
              email={user?.email || ""}
              onLogout={logout}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
