import Navbar from "../../components/Navbar/Navbar";
import { useAuthStore } from "../../stores/authStore";
import api from "../../utils/api";
import { useState, useEffect } from "react";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/api\/?$/, "");

export default function StudentSubmissions() {
  const { user } = useAuthStore();
  const [group, setGroup] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const groupsRes = await api.get("/groups/my-groups");
      if (groupsRes.data.length === 0) {
        setLoading(false);
        return;
      }
      const g = groupsRes.data[0];
      setGroup(g);
      const res = await api.get(`/schedules/group/${g._id}`);
      setSchedules(res.data || []);
    } catch (err) {
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFile = async (scheduleId, file) => {
    try {
      setError("");
      const fd = new FormData();
      fd.append("file", file);
      await api.post(`/schedules/${scheduleId}/submit`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    }
  };

  const handleDeleteSubmission = async (sid) => {
    if (!window.confirm("Are you sure you want to delete this submission?")) return;
    try {
      await api.delete(`/schedules/${sid}/submission`);
      fetchData();
    } catch (err) {
      setError("Delete failed");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Project Submissions
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Upload deliverables for your evaluations.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : !group ? (
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl text-center shadow-sm">
            <p className="text-gray-500">No active project found.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header / Group Info */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    {group.publicId && (
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">
                        ID: {group.publicId}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {group.title}
                  </h2>
                  {group.registrationForm?.url && (
                    <div className="mt-2">
                      <a
                        href={`${API_BASE}${group.registrationForm.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download Submitted Proposal
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Schedules List */}
            {schedules
              .filter((s) =>
                ["Interim1", "Interim2", "FinalViva"].includes(s.stage)
              )
              .map((sched) => {
                // Calculate Deadline
                const deadline = new Date(sched.date);
                if (sched.time) {
                  const parts = sched.time.split(":").map((p) => parseInt(p, 10));
                  if (!isNaN(parts[0])) deadline.setHours(parts[0]);
                  if (!isNaN(parts[1])) deadline.setMinutes(parts[1]);
                  if (!isNaN(parts[2])) deadline.setSeconds(parts[2]);
                }
                const deadlinePassed = new Date() > deadline;

                // Find the submission for this group
                const groupSub = (sched.submissions || []).find((sub) => {
                  const uploaderId = sub.uploader?._id || sub.uploader;
                  const groupMemberIds = (group.students || []).map((m) => m._id || m);
                  return groupMemberIds.includes(uploaderId);
                });

                const isSubmitted = !!groupSub;

                return (
                  <div
                    key={sched._id}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row gap-6"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-bold uppercase">
                          {sched.stage}
                        </span>
                        {isSubmitted ? (
                          <span className="flex items-center gap-1 text-teal-600 dark:text-teal-400 text-xs font-bold uppercase">
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                            </svg>{" "}
                            Submitted
                          </span>
                        ) : (
                          <span className="text-rose-500 text-xs font-bold uppercase">
                            Pending
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                        Project Deliverable
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                        Deadline: {deadline.toLocaleString()}
                      </p>

                      {sched.assignment?.url && (
                        <a
                          href={`${API_BASE}${sched.assignment.url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                          </svg>
                          Download Requirement File
                        </a>
                      )}
                    </div>

                    <div className="w-full md:w-72 bg-gray-50 dark:bg-gray-700/20 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-600 flex flex-col items-center justify-center p-6 text-center transition hover:border-indigo-400 dark:hover:border-indigo-500">
                      {isSubmitted ? (
                        <>
                          <div className="w-12 h-12 bg-teal-100 dark:bg-teal-900/50 text-teal-600 dark:text-teal-400 rounded-full flex items-center justify-center mb-3">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                          </div>
                          <p className="text-sm font-bold text-gray-800 dark:text-white mb-1 truncate w-full">
                            {groupSub.originalName}
                          </p>
                          <div className="flex gap-2 mt-2 flex-wrap justify-center">
                            <a
                              href={`${API_BASE}${groupSub.url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs bg-white dark:bg-gray-700 px-3 py-1 rounded shadow text-gray-700 dark:text-gray-200 hover:bg-gray-50 transition"
                            >
                              View
                            </a>

                            {/* DELETE BUTTON: Visible to everyone if deadline hasn't passed */}
                            {!deadlinePassed && (
                              <button
                                onClick={() => handleDeleteSubmission(sched._id)}
                                className="text-xs bg-rose-100 dark:bg-rose-900/30 text-rose-600 px-3 py-1 rounded hover:bg-rose-200 transition"
                              >
                                Remove
                              </button>
                            )}

                            {/* DEADLINE PASSED INDICATOR: Visible to everyone if deadline passed */}
                            {deadlinePassed && (
                              <span className="text-xs text-gray-400 px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded cursor-not-allowed">
                                Deadline passed
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                          </svg>
                          <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                            Upload File
                          </span>
                          <span className="text-xs text-gray-400 mt-1">
                            PDF, DOCX up to 10MB
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) =>
                              e.target.files[0] &&
                              handleSubmitFile(sched._id, e.target.files[0])
                            }
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}