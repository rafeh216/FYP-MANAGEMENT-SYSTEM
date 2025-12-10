import { useState, useEffect } from "react";
import api from "../../utils/api";
import CoordinatorLayout from "../../layouts/CoordinatorLayout";

export default function ScheduleManagement() {
  const [groups, setGroups] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Create Form State
  const [showForm, setShowForm] = useState(false); // Make sure this exists if you use it
  const [selectedStage, setSelectedStage] = useState("");
  const [formData, setFormData] = useState({
    groupId: "",
    date: "",
    time: "",
    venue: "",
  });
  const [assignmentFile, setAssignmentFile] = useState(null);

  // Extend Modal State
  const [extendModal, setExtendModal] = useState({
    open: false,
    id: null,
    date: "",
    time: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [groupsRes, schedulesRes] = await Promise.all([
        api.get("/groups"),
        api.get("/schedules"),
      ]);
      setGroups(groupsRes.data);
      setSchedules(schedulesRes.data);
    } catch (error) {
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // --- 1. FIXED: Handle the Extension API Call with correct endpoint ---
  const handleExtendSchedule = async (e) => {
    e.preventDefault();
    try {
      // Changed endpoint to match backend route: /:id/extend
      await api.patch(`/schedules/${extendModal.id}/extend`, {
        date: extendModal.date,
        time: extendModal.time,
      });

      setSuccess("Schedule extended successfully");
      setExtendModal({ open: false, id: null, date: "", time: "" });
      fetchData(); // Refresh list
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to extend schedule");
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (selectedStage && selectedStage !== "Defense" && !assignmentFile) {
      setError(`${selectedStage} requires an assignment file.`);
      return;
    }
    try {
      const response = await api.post("/schedules/create", {
        ...formData,
        stage: selectedStage,
      });
      setSuccess("Schedule created successfully");

      if (assignmentFile && response.data?.schedule?._id) {
        const fd = new FormData();
        fd.append("file", assignmentFile);
        await api.post(
          `/schedules/${response.data.schedule._id}/assignment`,
          fd,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
      }

      setFormData({ groupId: "", date: "", time: "", venue: "" });
      setAssignmentFile(null);
      setShowForm(false);
      setSelectedStage("");
      fetchData();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create schedule");
    }
  };

  return (
    <CoordinatorLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Schedule Management
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Organize defenses and evaluations.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-6 p-4 bg-teal-50 text-teal-600 rounded-xl border border-teal-200">
          {success}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Group</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Stage</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Date & Time</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Venue</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">Loading...</td></tr>
              ) : schedules.filter((s) => !["Approved", "Rejected"].includes(s.status)).length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">No active schedules.</td></tr>
              ) : (
                schedules
                  .filter((s) => !["Approved", "Rejected"].includes(s.status))
                  .map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{s.groupId?.title}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300">
                          {s.stage}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {new Date(s.date).toLocaleDateString()} <span className="text-gray-400">•</span> {s.time}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{s.venue}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() =>
                            setExtendModal({
                              open: true,
                              id: s._id,
                              date: s.date.slice(0, 10), // Ensure YYYY-MM-DD format
                              time: s.time,
                            })
                          }
                          className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 text-sm font-medium"
                        >
                          Extend
                        </button>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- 2. Extend Schedule Modal --- */}
      {extendModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-xl border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Extend Schedule</h2>
            <form onSubmit={handleExtendSchedule}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Date</label>
                  <input
                    type="date"
                    required
                    value={extendModal.date}
                    onChange={(e) => setExtendModal({ ...extendModal, date: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Time</label>
                  <input
                    type="time"
                    required
                    value={extendModal.time}
                    onChange={(e) => setExtendModal({ ...extendModal, time: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setExtendModal({ open: false, id: null, date: "", time: "" })}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </CoordinatorLayout>
  );
}