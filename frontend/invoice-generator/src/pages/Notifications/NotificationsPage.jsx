import React, { useEffect, useState, useCallback } from "react";
import { Bell, Check, CheckCheck, Loader2, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { formatShortDate } from "../../utils/helper";
import Button from "../../components/ui/Button";

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.NOTIFICATIONS.LIST, {
        params: { unreadOnly: filter === "unread" ? "true" : "false", limit: 50 },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      toast.error("Failed to fetch notifications.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await axiosInstance.put(API_PATHS.NOTIFICATIONS.MARK_READ(id));
      window.dispatchEvent(new Event("credora:notifications-updated"));
      fetchNotifications();
    } catch {
      toast.error("Failed to mark notification read.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axiosInstance.put(API_PATHS.NOTIFICATIONS.MARK_ALL_READ);
      toast.success("All notifications marked as read.");
      window.dispatchEvent(new Event("credora:notifications-updated"));
      fetchNotifications();
    } catch {
      toast.error("Action failed.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axiosInstance.delete(API_PATHS.NOTIFICATIONS.DELETE(id));
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      window.dispatchEvent(new Event("credora:notifications-updated"));
    } catch {
      toast.error("Failed to delete notification.");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {unreadCount} unread alert{unreadCount === 1 ? "" : "s"} across invoices, payments, and AI tasks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                filter === "all" ? "bg-[#3157D5] text-white" : "text-slate-600 dark:text-slate-400"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                filter === "unread" ? "bg-[#3157D5] text-white" : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Unread
            </button>
          </div>
          {unreadCount > 0 && (
            <Button variant="secondary" size="small" onClick={handleMarkAllRead} icon={CheckCheck}>
              Mark all read
            </Button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="w-7 h-7 animate-spin text-[#3157D5]" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center">
            <Bell className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              You're all caught up
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Invoice updates, recorded payments, and overdue alerts will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`p-4 flex items-start justify-between gap-4 ${
                  !n.isRead ? "bg-[#3157D5]/5 dark:bg-[#3157D5]/10" : ""
                }`}
              >
                <div
                  onClick={() => {
                    if (!n.isRead) handleMarkRead(n._id);
                    if (n.link) navigate(n.link);
                  }}
                  className="flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#3157D5]" />}
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {n.title}
                    </p>
                    <span className="text-xs text-slate-400">{formatShortDate(n.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.message}</p>
                </div>

                <div className="flex items-center gap-1">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n._id)}
                      title="Mark as read"
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#3157D5] cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(n._id)}
                    title="Delete notification"
                    className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
