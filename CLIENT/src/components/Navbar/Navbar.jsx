import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import api from "../../utils/api";
import { useAuthStore } from "../../stores/authStore";

export default function Navbar({ onMenuToggle }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  // State
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Refs
  const notifRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // --- Notifications Polling & Click Outside ---
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // Poll every 30s

    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target)
      ) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      clearInterval(interval);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const response = await api.get("/notifications");
      const data = Array.isArray(response.data) ? response.data : [];
      // Sort newest first
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNotifications(data);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  };

  // --- Mark Single as Read ---
  const handleMarkAsRead = async (notification) => {
    const id = notification._id || notification.id;
    if (!id || notification.isRead) return;

    // 1. Optimistic Update
    const updated = notifications.map((n) =>
      n._id === id || n.id === id ? { ...n, isRead: true } : n
    );
    setNotifications(updated);

    // 2. Send to Backend
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch (error) {
      console.error("Backend failed to save read status:", error);
      fetchNotifications(); // Revert on error
    }
  };

  // --- Mark All as Read ---
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    const unreadNotifs = notifications.filter((n) => !n.isRead);

    // 1. Optimistic Update
    const updated = notifications.map((n) => ({ ...n, isRead: true }));
    setNotifications(updated);

    // 2. Send to Backend
    try {
      await Promise.all(
        unreadNotifs.map((notif) => {
          const id = notif._id || notif.id;
          return api.patch(`/notifications/${id}/read`);
        })
      );
    } catch (error) {
      console.error("Failed to mark all as read:", error);
      fetchNotifications();
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getNavLinks = () => {
    const role = user?.role;
    if (role === "Coordinator") return [];

    if (role === "Student") {
      return [
        { name: "Dashboard", path: "/student/dashboard" },
        { name: "Binding", path: "/student/binding" },
        { name: "Register", path: "/student/register" },
        { name: "Logs", path: "/student/logs" },
        { name: "Submissions", path: "/student/submissions" },
        { name: "Schedule", path: "/student/schedule" },
      ];
    } else if (role === "Supervisor") {
      return [{ name: "Dashboard", path: "/supervisor/dashboard" }];
    } else if (role === "BoardMember") {
      return [{ name: "Dashboard", path: "/board/dashboard" }];
    } else if (role === "External") {
      return [{ name: "Dashboard", path: "/external/dashboard" }];
    }
    return [];
  };

  const links = getNavLinks();

  return (
    // Hardcoded dark mode classes (bg-gray-900, border-gray-800)
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* --- Left Side --- */}
          <div className="flex items-center gap-4">
            {/* Mobile Toggle - Only for Non-Coordinators */}
            {user?.role !== "Coordinator" && (
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                // Dark mode text and hover colors
                className="md:hidden p-2 text-gray-400 hover:bg-gray-800 rounded-lg"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d={
                      isMobileMenuOpen
                        ? "M6 18L18 6M6 6l12 12"
                        : "M4 6h16M4 12h16M4 18h16"
                    }
                  />
                </svg>
              </button>
            )}

            {/* Coordinator Sidebar Toggle */}
            {user?.role === "Coordinator" && onMenuToggle && (
              <button
                onClick={onMenuToggle}
                // Dark mode text and hover colors
                className="p-2 text-gray-400 hover:text-indigo-400 transition-colors rounded-lg hover:bg-gray-800"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h7"
                  />
                </svg>
              </button>
            )}

            <Link
              to={links[0]?.path || "/"}
              className="flex items-center gap-2 group"
            >
              {/* Removed shadow-indigo-200 for dark mode look */}
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-none transition-transform group-hover:scale-105">
                B
              </div>
              <div className="flex flex-col">
                {/* Dark mode text colors */}
                <span className="text-lg font-bold text-white tracking-tight leading-none">
                  BAHRIA
                </span>
                <span className="text-xs font-semibold text-indigo-400 tracking-widest uppercase">
                  University
                </span>
              </div>
            </Link>
          </div>

          {/* --- Center Links --- */}
          <div className="hidden md:flex items-center gap-1">
            {links.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  // Dark mode inactive links (text-gray-300, hover:bg-gray-700, hover:text-white)
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${isActive
                      ? "bg-indigo-600 text-white shadow-none"
                      : "text-gray-300 hover:text-white hover:bg-gray-700"
                    }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          {/* --- Right Actions --- */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                // Dark mode active/inactive states
                className={`relative p-2.5 rounded-xl transition-all duration-200 ${showNotifications
                    ? "bg-indigo-900/30 text-indigo-400"
                    : "text-gray-400 hover:bg-gray-800"
                  }`}
                aria-label="Notifications"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  ></path>
                </svg>

                {/* Red Dot (Unchanged as it works well on dark) */}
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500 border-2 border-gray-900"></span>
                  </span>
                )}
              </button>

              {/* Coordinator: Users link - Icon only */}
              {user?.role === 'Coordinator' && (
                <Link
                  to="/coordinator/users"
                  // Dark mode style
                  className="hidden md:inline-flex items-center p-3 rounded-full bg-indigo-900/20 text-indigo-300 hover:bg-indigo-800 transition"
                  title="Manage Users"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    ></path>
                  </svg>
                </Link>
              )}

              {/* Notification Dropdown */}
              {showNotifications && (
                // Dark mode container (bg-gray-900, border-gray-700)
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-gray-900 border border-gray-700 rounded-2xl shadow-xl z-50 overflow-hidden">
                  {/* Dark mode header (border-gray-800, bg-gray-800/50) */}
                  <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-800/50">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white">Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="text-xs font-bold text-white bg-rose-500 px-2 py-0.5 rounded-full">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        // Dark mode link colors
                        className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                    {notifications.length === 0 ? (
                      // Dark mode text color
                      <div className="p-8 text-center text-gray-600">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif._id || notif.id}
                          onClick={() => handleMarkAsRead(notif)}
                          // Dark mode borders and background states
                          className={`p-4 border-b border-gray-800 cursor-pointer transition-colors duration-200 ${notif.isRead
                              ? "bg-gray-900 hover:bg-gray-800"
                              : "bg-indigo-900/10 hover:bg-indigo-900/20"
                            }`}
                        >
                          <div className="flex gap-3">
                            <div
                              className={`mt-1.5 w-2.5 h-2.5 rounded-full flex-shrink-0 transition-colors ${notif.isRead ? "bg-gray-700" : "bg-indigo-400"
                                }`}
                            ></div>
                            <div className="flex-1">
                              <p
                                // Dark mode text colors
                                className={`text-sm ${notif.isRead
                                    ? "text-gray-400"
                                    : "text-gray-100 font-semibold"
                                  }`}
                              >
                                {notif.message}
                              </p>
                              <p className="text-xs text-gray-500 mt-1.5">
                                {new Date(notif.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dark mode divider with increased margin (mx-6) for gap */}
            <div className="h-8 w-px bg-gray-700 mx-6 hidden sm:block"></div>

            {/* Profile */}
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                {/* Dark mode text colors */}
                <p className="text-sm font-bold text-white leading-none">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{user?.role}</p>
              </div>
              {/* Avatar: Background and border removed, just text */}
              <div className="h-10 w-10 flex items-center justify-center text-indigo-400 font-bold text-lg">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <button
                onClick={handleLogout}
                // Dark mode hover color
                className="p-2 text-gray-400 hover:text-rose-400 transition-colors"
                title="Logout"
                aria-label="Logout"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  ></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          // Dark mode background and border
          className="md:hidden border-t border-gray-800 bg-gray-900 absolute w-full shadow-lg"
        >
          <div className="px-4 py-3 space-y-1">
            {links.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                // Dark mode link styles
                className="block px-4 py-3 rounded-xl text-base font-medium text-gray-300 hover:bg-gray-800 hover:text-white"
              >
                {link.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}