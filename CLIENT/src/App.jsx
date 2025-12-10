import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useAuthStore } from "./stores/authStore";
import { ProtectedRoute, PublicRoute } from "./components/ProtectedRoute";

// --- Auth Pages ---
import Login from "./pages/Auth/Login";
import ChangePassword from "./pages/Auth/ChangePassword";
import Register from "./pages/Auth/Register";

// --- Coordinator Pages ---
import CoordinatorDashboard from "./pages/Coordinator/Dashboard";
import UserManagement from "./pages/Coordinator/UserManagement";
import ProposalManagement from "./pages/Coordinator/ProposalManagement";
import Groups from "./pages/Coordinator/Groups";
import ScheduleManagement from "./pages/Coordinator/ScheduleManagement";
import PendingDefenses from "./pages/Coordinator/PendingDefenses";
import Configuration from "./pages/Coordinator/Configuration";

// --- Student Pages ---
import StudentDashboard from "./pages/Student/Dashboard";
import StudentBinding from "./pages/Student/Binding";
import StudentRegister from "./pages/Student/Register";
import StudentLogs from "./pages/Student/Logs";
import StudentSubmissions from "./pages/Student/Submissions";
import StudentSchedule from "./pages/Student/Schedule";
import StudentSettings from "./pages/Student/Settings";
import StudentScores from "./pages/Student/Scores";

// --- Supervisor Pages ---
import SupervisorDashboard from "./pages/Supervisor/Dashboard";
import GroupDetail from "./pages/Supervisor/GroupDetail";

// --- External / Board Pages ---
import ExternalDashboard from "./pages/External/Dashboard";
import MasterView from "./pages/External/MasterView";
import ExternalGrade from "./pages/External/Grade";
import BoardDashboard from "./pages/BoardMember/Dashboard";

export default function App() {
  const { isAuthenticated, user } = useAuthStore();

  // Loading State (Themed)
  if (isAuthenticated && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="text-gray-500 dark:text-gray-400 font-medium animate-pulse">
            Loading Application...
          </p>
        </div>
      </div>
    );
  }

  const rolePath = (role) => {
    if (!role) return "";
    const map = {
      Coordinator: "coordinator",
      Student: "student",
      Supervisor: "supervisor",
      BoardMember: "board",
      External: "external",
    };
    return map[role] || role.toLowerCase();
  };

  return (
    <Router>
      <Routes>
        {/* --- Public Routes --- */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* --- Common Authenticated --- */}
        <Route path="/change-password" element={<ChangePassword />} />

        {/* --- Coordinator Routes --- */}
        <Route
          path="/coordinator/dashboard"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <CoordinatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/users"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/proposals"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <ProposalManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/groups"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <Groups />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/schedule"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <ScheduleManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/pending-defenses"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <PendingDefenses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/config"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <Configuration />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/settings"
          element={
            <ProtectedRoute allowedRoles={["Coordinator"]}>
              <Configuration />
            </ProtectedRoute>
          }
        />

        {/* --- Student Routes --- */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/binding"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentBinding />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/register"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentRegister />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/group/:id"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <GroupDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/logs"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentLogs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/submissions"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentSubmissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/schedule"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentSchedule />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/settings"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentSettings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/scores"
          element={
            <ProtectedRoute allowedRoles={["Student"]}>
              <StudentScores />
            </ProtectedRoute>
          }
        />

        {/* --- Supervisor Routes --- */}
        <Route
          path="/supervisor/dashboard"
          element={
            <ProtectedRoute allowedRoles={["Supervisor"]}>
              <SupervisorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/supervisor/group/:id"
          element={
            <ProtectedRoute allowedRoles={["Supervisor"]}>
              <GroupDetail />
            </ProtectedRoute>
          }
        />

        {/* --- Board Member Routes --- */}
        <Route
          path="/board/dashboard"
          element={
            <ProtectedRoute allowedRoles={["BoardMember"]}>
              <BoardDashboard />
            </ProtectedRoute>
          }
        />

        {/* --- External Examiner Routes --- */}
        <Route
          path="/external/dashboard"
          element={
            <ProtectedRoute allowedRoles={["External"]}>
              <ExternalDashboard />
            </ProtectedRoute>
          }
        />
        {/* Note: Ensure this path matches the Link used in ExternalDashboard (e.g. /external/master/:groupId) */}
        <Route
          path="/external/master/:groupId"
          element={
            <ProtectedRoute allowedRoles={["External"]}>
              <MasterView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/external/grade/:groupId"
          element={
            <ProtectedRoute allowedRoles={["External"]}>
              <ExternalGrade />
            </ProtectedRoute>
          }
        />

        {/* --- Fallback / Redirects --- */}
        <Route
          path="/"
          element={
            isAuthenticated && user ? (
              <Navigate to={`/${rolePath(user.role)}/dashboard`} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            isAuthenticated && user ? (
              <Navigate to={`/${rolePath(user.role)}/dashboard`} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Catch all for 404 (Optional, redirects to login/dashboard) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
