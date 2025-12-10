import { useState, useEffect } from "react";
import api from "../../utils/api";
import Navbar from "../../components/Navbar/Navbar";

export default function WeeklyLogs() {
  const [logs, setLogs] = useState([]);
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    weekNumber: 1,
    description: "",
    accomplishments: "",
    challenges: "",
    nextSteps: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const groupsRes = await api.get("/groups/my-groups");
      if (groupsRes.data.length > 0) {
        setGroup(groupsRes.data[0]);
        const logsRes = await api.get(
          `/weekly-logs/group/${groupsRes.data[0]._id}`
        );
        setLogs(logsRes.data);
        setFormData((prev) => ({
          ...prev,
          weekNumber: (logsRes.data.length || 0) + 1,
        }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/weekly-logs/create", {
        ...formData,
        groupId: group._id,
      });
      setShowForm(false);
      fetchData();
      setFormData({
        weekNumber: logs.length + 2,
        description: "",
        accomplishments: "",
        challenges: "",
        nextSteps: "",
      });
    } catch (e) {
      alert("Failed to save log");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Weekly Progress
            </h1>
            <p className="text-gray-500 dark:text-gray-400">
              Log your activities and receive feedback.
            </p>
            {group && (
              <div className="flex items-center gap-3 mt-4 flex-wrap">
                {group.publicId && (
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">
                    ID: {group.publicId}
                  </span>
                )}
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {group.title}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
          >
            + Add Log
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">
            Loading timeline...
          </div>
        ) : !group ? (
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl text-center border border-gray-100 dark:border-gray-700">
            No project found.
          </div>
        ) : (
          <div className="relative border-l-2 border-gray-200 dark:border-gray-700 ml-3 space-y-8 pb-10">
            {logs.length === 0 && (
              <p className="pl-8 text-gray-500">
                No logs yet. Start by adding one!
              </p>
            )}
            {logs.map((log) => (
              <div key={log._id} className="relative pl-8 group">
                <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full bg-white dark:bg-gray-900 border-4 border-indigo-600 dark:border-indigo-500"></span>

                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 group-hover:shadow-md transition-all">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      Week {log.weekNumber}
                    </h3>
                    <span className="text-xs text-gray-400">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    {log.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4">
                    <div>
                      <p className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase mb-1">
                        Accomplishments
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {log.accomplishments}
                      </p>
                    </div>
                    {log.challenges && (
                      <div>
                        <p className="text-xs font-bold text-rose-500 uppercase mb-1">
                          Challenges
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {log.challenges}
                        </p>
                      </div>
                    )}
                  </div>

                  {log.feedback && (
                    <div className="mt-4 flex gap-3 items-start bg-indigo-50 dark:bg-indigo-900/20 p-3 rounded-lg">
                      <div className="text-indigo-600 mt-1">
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
                            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                          ></path>
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          Supervisor Feedback
                        </p>
                        <p className="text-sm text-indigo-900 dark:text-indigo-200 italic">
                          "{log.feedback.message}"
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
            onClick={() => setShowForm(false)}
          />
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg relative z-10 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              New Weekly Log
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Week Number
                </label>
                <input
                  type="number"
                  value={formData.weekNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, weekNumber: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Summary
                </label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white"
                  required
                  placeholder="What did you work on this week?"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Accomplishments
                </label>
                <textarea
                  rows="2"
                  value={formData.accomplishments}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      accomplishments: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Challenges (Optional)
                </label>
                <textarea
                  rows="2"
                  value={formData.challenges}
                  onChange={(e) =>
                    setFormData({ ...formData, challenges: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md"
                >
                  Submit Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
