import { Link } from "react-router-dom";

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
      {/* Header */}
      <div className="mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          Coordinator
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Overview & actions
        </p>
      </div>

      {/* Navigation List */}
      <nav className="space-y-1 mb-8">
        {[
          { name: "Dashboard", path: "/coordinator/dashboard" },
          { name: "Proposals", path: "/coordinator/proposals" },
          { name: "Groups", path: "/coordinator/groups" },
          { name: "Settings", path: "/coordinator/settings" },
        ].map((link) => (
          <Link
            key={link.name}
            to={link.path}
            className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            {link.name}
            <svg
              className="w-4 h-4 text-gray-300 dark:text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5l7 7-7 7"
              ></path>
            </svg>
          </Link>
        ))}
      </nav>

      {/* Quick Actions */}
      <div>
        <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
          Quick Actions
        </h4>
        <div className="space-y-3">
          {/* Users management moved to navbar for coordinators */}

          <Link
            to="/coordinator/proposals"
            className="flex items-center justify-center gap-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              ></path>
            </svg>
            Review Proposals
          </Link>
        </div>
      </div>
    </aside>
  );
}
