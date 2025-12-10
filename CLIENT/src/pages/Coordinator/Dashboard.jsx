import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import CoordinatorLayout from "../../layouts/CoordinatorLayout";

export default function CoordinatorDashboard() {
  const [stats, setStats] = useState({
    totalGroups: 0,
    pendingProposals: 0,
    supervisorCount: 0,
    studentCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [groupsRes, usersRes] = await Promise.all([
        api.get("/groups"),
        api.get("/users"),
      ]);

      const groups = groupsRes.data;
      const users = usersRes.data;

      const pending = groups.filter((g) => g.status === "Pending").length;
      const supervisors = users.filter((u) => u.role === "Supervisor").length;
      const students = users.filter((u) => u.role === "Student").length;

      setStats({
        totalGroups: groups.length,
        pendingProposals: pending,
        supervisorCount: supervisors,
        studentCount: students,
      });
    } catch (error) {
      console.error("Failed to fetch stats", error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, count, icon, colorClass, link }) => (
    <div
      onClick={() => navigate(link)}
      className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            {title}
          </p>
          <h3 className="text-3xl font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {loading ? "-" : count}
          </h3>
        </div>
        <div
          className={`p-3 rounded-xl ${colorClass} bg-opacity-10 dark:bg-opacity-20`}
        >
          {icon}
        </div>
      </div>
    </div>
  );

  return (
    <CoordinatorLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Dashboard Overview
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Welcome back, Coordinator. Here's what's happening.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Groups"
          count={stats.totalGroups}
          link="/coordinator/groups"
          colorClass="bg-violet-500 text-violet-600 dark:text-violet-400"
          icon={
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
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              ></path>
            </svg>
          }
        />
        <StatCard
          title="Pending Proposals"
          count={stats.pendingProposals}
          link="/coordinator/proposals"
          colorClass="bg-rose-500 text-rose-600 dark:text-rose-400"
          icon={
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
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              ></path>
            </svg>
          }
        />
        <StatCard
          title="Supervisors"
          count={stats.supervisorCount}
          link="/coordinator/users?role=Supervisor"
          colorClass="bg-teal-500 text-teal-600 dark:text-teal-400"
          icon={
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
                d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              ></path>
            </svg>
          }
        />
        <StatCard
          title="Students"
          count={stats.studentCount}
          link="/coordinator/users?role=Student"
          colorClass="bg-indigo-500 text-indigo-600 dark:text-indigo-400"
          icon={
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
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              ></path>
            </svg>
          }
        />
      </div>
    </CoordinatorLayout>
  );
}
