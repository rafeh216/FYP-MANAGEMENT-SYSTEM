import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar/Navbar";
import { useAuthStore } from "../../stores/authStore";
const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/api\/?$/, "");

export default function GroupDetail() {
  const { id } = useParams();

  // --- State ---
  const [group, setGroup] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [logs, setLogs] = useState([]);
  const [submissions, setSubmissions] = useState([]); // State for files
  const [loading, setLoading] = useState(true);

  // --- Modal State: Feedback ---
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [selectedLogId, setSelectedLogId] = useState(null);

  // --- Modal State: Add Log (New) ---
  const [showAddLogModal, setShowAddLogModal] = useState(false);
  const [newLogData, setNewLogData] = useState({
    weekNumber: "",
    description: "",
    accomplishments: "",
    challenges: "",
    nextSteps: ""
  });

  // --- Fetch Data ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch Group, Logs, and the new Submissions endpoint
        // Note: Ensure your backend has the route GET /groups/:id/submissions
        const [grpRes, logsRes] = await Promise.all([
          api.get(`/groups/${id}`),
          api.get(`/weekly-logs/group/${id}`),
        ]);

        setGroup(grpRes.data);
        // Sort logs newest first
        setLogs(logsRes.data.sort((a, b) => b.weekNumber - a.weekNumber));

        // Fetch submissions separately to handle potential 404s gracefully
        try {
          const subRes = await api.get(`/groups/${id}/submissions`);
          setSubmissions(subRes.data);
        } catch (e) {
          console.warn("Could not fetch submissions or endpoint missing", e);
          setSubmissions([]);
        }

      } catch (error) {
        console.error("Error fetching group data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  // --- Filter Submissions ---
  // Find the proposal to show in "Overview"
  const proposalSubmission = submissions.find(
    (sub) => sub.type?.toLowerCase() === "proposal" || sub.title?.toLowerCase().includes("proposal")
  );

  // If backend didn't include the registration form in submissions, use group's registrationForm as a fallback
  const proposal = proposalSubmission || (group?.registrationForm?.url
    ? {
      _id: `proposal-${group?._id}`,
      title: group.registrationForm.originalName || 'Project Proposal',
      type: 'Proposal',
      createdAt: group.registrationForm.uploadedAt || group.createdAt || group.updatedAt,
      fileUrl: group.registrationForm.url,
    }
    : null
  );

  // Filter out the proposal to show the rest in "Documents"
  const otherSubmissions = submissions.filter((sub) => sub._id !== proposal?._id);

  // --- Handlers ---

  const openFeedbackModal = (logId) => {
    setSelectedLogId(logId);
    setFeedbackMessage("");
    setShowFeedbackModal(true);
  };

  const submitFeedback = async () => {
    try {
      await api.post(`/weekly-logs/${selectedLogId}/feedback`, {
        message: feedbackMessage,
      });
      setShowFeedbackModal(false);
      const res = await api.get(`/weekly-logs/group/${id}`);
      setLogs(res.data.sort((a, b) => b.weekNumber - a.weekNumber));
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreateLog = async () => {
    try {
      await api.post(`/weekly-logs/create`, {
        ...newLogData,
        groupId: id,
      });
      setShowAddLogModal(false);
      // Reset form
      setNewLogData({ weekNumber: "", description: "", accomplishments: "", challenges: "", nextSteps: "" });

      // Refresh logs
      const res = await api.get(`/weekly-logs/group/${id}`);
      setLogs(res.data.sort((a, b) => b.weekNumber - a.weekNumber));
    } catch (error) {
      console.error("Error creating log:", error);
      alert("Failed to create log. Please ensure all fields are filled.");
    }
  };

  const { user } = useAuthStore();

  if (loading)
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-b-2 border-indigo-600 rounded-full"></div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Card */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-gray-700 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
                  {group?.publicId || "NO-ID"}
                </span>
                <span
                  className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md ${group?.status === "Approved"
                    ? "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"
                    : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                >
                  {group?.status}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {group?.title}
              </h1>
              <p className="text-gray-500 dark:text-gray-400 max-w-2xl line-clamp-2">
                {group?.abstract}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700/30 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
              <div className="flex -space-x-3">
                {group?.students?.map((s, i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 border-2 border-gray-50 dark:border-gray-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold shadow-sm"
                    title={s.name}
                  >
                    {s.name.charAt(0)}
                  </div>
                ))}
              </div>
              <div className="pl-2">
                <p className="text-xs text-gray-400 uppercase font-bold">
                  Students
                </p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {group?.students?.map((s) => s.name.split(" ")[0]).join(", ")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 border-b border-gray-200 dark:border-gray-700">
          {["overview", "logs", "documents"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 rounded-t-xl text-sm font-bold transition-all whitespace-nowrap relative top-[1px] ${activeTab === tab
                ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400 bg-gray-50 dark:bg-gray-800/50"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">

          {/* --- OVERVIEW TAB --- */}
          {activeTab === "overview" && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Project Abstract
                </h3>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                  {group?.abstract || "No description provided."}
                </p>
              </div>

              {/* Proposal Document Section */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Project Proposal
                </h3>
                {proposal ? (
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                      <svg className="w-8 h-8 text-rose-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                      </svg>
                      <div>
                        <p className="font-bold text-gray-800 dark:text-gray-200">{proposal.title}</p>
                        <p className="text-xs text-gray-500">Submitted: {new Date(proposal.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <a href={`${proposal.fileUrl?.startsWith('http') ? '' : API_BASE}${proposal.fileUrl}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 text-sm font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition">Download</a>
                  </div>
                ) : (
                  <p className="text-gray-400 italic">No proposal document found.</p>
                )}
              </div>
            </div>
          )}

          {/* --- LOGS TAB --- */}
          {activeTab === "logs" && (
            <div className="animate-fade-in space-y-8">

              {/* Add Log Button (visible only to Students) */}
              {(user?.role === 'Student' || user?.role === 'Supervisor') && (
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowAddLogModal(true)}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-sm transition"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                    </svg>
                    Add Weekly Log
                  </button>
                </div>
              )}

              {logs.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                  <p className="text-gray-500">No weekly logs submitted yet.</p>
                </div>
              ) : (
                <div className="relative border-l-2 border-gray-200 dark:border-gray-700 ml-4 md:ml-6 space-y-8 pb-8">
                  {logs.map((log) => (
                    <div key={log._id} className="relative pl-8 md:pl-10 group">
                      <span className="absolute -left-[9px] top-6 h-4 w-4 rounded-full bg-white dark:bg-gray-900 border-4 border-indigo-600 dark:border-indigo-500"></span>

                      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 group-hover:shadow-md transition-all">
                        <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-4">
                          <div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                              Week {log.weekNumber}
                            </h3>
                            <span className="text-xs text-gray-400">
                              {new Date(log.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {!log.feedback && user?.role === 'Supervisor' && (
                            <button
                              onClick={() => openFeedbackModal(log._id)}
                              className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-4 py-2 rounded-xl text-sm font-bold transition"
                            >
                              Give Feedback
                            </button>
                          )}
                        </div>

                        <p className="text-gray-700 dark:text-gray-300 mb-6">
                          {log.description}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-700/20 rounded-xl p-4 mb-4">
                          <div>
                            <p className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase mb-1">
                              Accomplishments
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {log.accomplishments || "None listed"}
                            </p>
                          </div>
                          {log.challenges && (
                            <div>
                              <p className="text-xs font-bold text-rose-500 uppercase mb-1">
                                Challenges
                              </p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {log.challenges}
                              </p>
                            </div>
                          )}
                        </div>

                        {log.feedback && (
                          <div className="flex gap-3 items-start bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800">
                            <div className="text-indigo-500 mt-1">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path>
                              </svg>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase mb-1">
                                Your Feedback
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
          )}

          {/* --- DOCUMENTS TAB --- */}
          {activeTab === "documents" && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700 animate-fade-in">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
                Group Submissions
              </h3>

              {otherSubmissions.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                  <p className="text-gray-500">No other submissions found.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {otherSubmissions.map((sub) => (
                    <div key={sub._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-indigo-300 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div>
                          <p className="font-bold text-gray-800 dark:text-gray-200">{sub.title}</p>
                          <div className="flex gap-2 text-xs text-gray-500 mt-0.5">
                            <span className="uppercase font-semibold tracking-wider text-gray-400">{sub.type}</span>
                            <span>•</span>
                            <span>{new Date(sub.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <a href={`${sub.fileUrl?.startsWith('http') ? '' : API_BASE}${sub.fileUrl}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:text-indigo-600 rounded-lg transition">
                        View
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* --- FEEDBACK MODAL --- */}
      {showFeedbackModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setShowFeedbackModal(false)}
          />
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden transform transition-all">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Provide Feedback
              </h3>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <textarea
                className="w-full h-32 p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none resize-none text-gray-900 dark:text-white transition placeholder-gray-400"
                placeholder="Write your feedback for the students..."
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                autoFocus
              />
              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => setShowFeedbackModal(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={submitFeedback}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-md transition"
                >
                  Send Feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- ADD LOG MODAL (New) --- */}
      {showAddLogModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setShowAddLogModal(false)}
          />
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Add New Weekly Log
              </h3>
              <button
                onClick={() => setShowAddLogModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Week Number</label>
                    <input
                      type="number"
                      className={`w-full p-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none ${user?.role === 'Supervisor' ? 'text-white' : 'text-gray-900 dark:text-white'}`}
                      value={newLogData.weekNumber}
                      onChange={(e) => setNewLogData({ ...newLogData, weekNumber: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description / Summary</label>
                  <textarea
                    className={`w-full p-3 h-24 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none ${user?.role === 'Supervisor' ? 'text-white' : 'text-gray-900 dark:text-white'}`}
                    value={newLogData.description}
                    onChange={(e) => setNewLogData({ ...newLogData, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Accomplishments</label>
                  <textarea
                    className={`w-full p-3 h-20 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none ${user?.role === 'Supervisor' ? 'text-white' : 'text-gray-900 dark:text-white'}`}
                    value={newLogData.accomplishments}
                    onChange={(e) => setNewLogData({ ...newLogData, accomplishments: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Challenges</label>
                  <textarea
                    className={`w-full p-3 h-20 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none ${user?.role === 'Supervisor' ? 'text-white' : 'text-gray-900 dark:text-white'}`}
                    value={newLogData.challenges}
                    onChange={(e) => setNewLogData({ ...newLogData, challenges: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddLogModal(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateLog}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-md transition"
                >
                  Create Log
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}