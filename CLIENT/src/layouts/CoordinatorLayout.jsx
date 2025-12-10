import { useState } from "react";
import Navbar from "../components/Navbar/Navbar";
import CoordinatorSidebar from "../components/Sidebar/CoordinatorSidebar";

export default function CoordinatorLayout({ children }) {
  // Default to true so it is open on desktop start
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300 flex flex-col">
      {/* Navbar gets the toggle function */}
      <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

      <div className="flex flex-1 relative items-start">
        {/* Sidebar controlled by state */}
        <CoordinatorSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main Content - Pushed by sidebar on desktop */}
        <main
          className={`flex-1 w-full min-w-0 transition-all duration-300 ease-in-out ${
            sidebarOpen ? "md:ml-64" : "md:ml-0"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
