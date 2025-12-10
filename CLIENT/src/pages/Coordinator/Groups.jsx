import { useState, useEffect } from "react";
import api from "../../utils/api";
import CoordinatorLayout from "../../layouts/CoordinatorLayout";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/api\/?$/, "");

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [supervisors, setSupervisors] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [weights, setWeights] = useState({}); // Stores configuration weights

  const [modal, setModal] = useState({
    open: false,
    type: "supervisor",
    groupId: null,
    selected: "",
  });

  const [scheduleModal, setScheduleModal] = useState({
    open: false,
    groupId: null,
    nextStage: null,
    canSchedule: false,
    reason: "",
    date: "",
    time: "",
    venue: "",
    scheduling: false,
  });

  const [detailsModal, setDetailsModal] = useState({
    open: false,
    group: null,
    activeTab: "proposal",
    scores: null,
    scoresLoading: false,
    schedules: [],
    schedulesLoading: false,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch Groups, Supervisors, and Config (for weights)
      const [groupsRes, supRes, configRes] = await Promise.all([
        api.get("/groups"),
        api.get("/users/available-supervisors"),
        api.get("/config"),
      ]);
      setGroups(groupsRes.data);
      setSupervisors(supRes.data);
      setWeights(configRes.data?.gradingWeights || {});
    } catch (err) {
      console.error("Failed to load data", err);
      setError("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  // --- Helpers for Scoring ---
  const calculateAverage = (evals) => {
    if (!evals || evals.length === 0) return 0;
    const total = evals.reduce((sum, ev) => sum + (ev.score || 0), 0);
    return total / evals.length;
  };

  const getMaxScore = (stage) => {
    if (stage === "Defense") return weights.Defense || 0;
    if (stage === "Interim1") return weights.Interim1 || 20;
    if (stage === "Interim2") return weights.Interim2 || 30;
    if (stage === "FinalViva") return weights.FinalViva || 50;
    return 100;
  };

  // --- Handle Secure File Download ---
  const handleDownloadSubmission = async (scheduleId, submissionId, fileName) => {
    try {
      const response = await api.get(
        `/schedules/${scheduleId}/submission/${submissionId}/download`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName || "submission");
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed", err);
      alert("Failed to download file. Please try again.");
    }
  };

  const openChangeSupervisor = (group) => {
    setModal({
      open: true,
      type: "supervisor",
      groupId: group._id,
      selected: group.supervisor?._id || "",
    });
  };

  // --- CUSTOM SCHEDULING LOGIC ---
  const openScheduleModal = async (group) => {
    try {
      setError("");

      // We perform the logic check here on the frontend to determine nextStage and canSchedule
      // based on the loaded group data and schedules.

      const schedules = await api.get(`/schedules/group/${group._id}`).then(res => res.data);

      let nextStage = null;
      let canSchedule = false;
      let reason = "";

      const defenseSched = schedules.find(s => s.stage === 'Defense');
      const interim1Sched = schedules.find(s => s.stage === 'Interim1');
      const interim2Sched = schedules.find(s => s.stage === 'Interim2');
      const finalVivaSched = schedules.find(s => s.stage === 'FinalViva');

      const now = new Date();

      // Helper to check if a schedule time has passed
      const hasTimePassed = (sched) => {
        if (!sched) return false;
        const d = new Date(sched.date);
        if (sched.time) {
          const parts = sched.time.split(':').map(p => parseInt(p, 10));
          if (!isNaN(parts[0])) d.setHours(parts[0]);
          if (!isNaN(parts[1])) d.setMinutes(parts[1]);
        }
        return now > d;
      };

      if (!defenseSched) {
        // 1. Defense: Needs Approved Proposal
        nextStage = 'Defense';
        canSchedule = group.status === 'Approved';
        reason = canSchedule ? "Ready to schedule Defense" : "Proposal must be approved first";
      } else if (!interim1Sched) {
        // 2. Interim 1: Needs Defense Approved (Standard logic kept here as requested? Or change all?)
        // Assuming standard logic for Interim 1 as per your request "for interim2 and final viva"
        nextStage = 'Interim1';
        canSchedule = defenseSched.status === 'Approved';
        reason = canSchedule ? "Ready to schedule Interim 1" : "Defense must be approved first";
      } else if (!interim2Sched) {
        // 3. Interim 2: Needs Interim 1 TIME to be exceeded (Not Approval)
        nextStage = 'Interim2';
        canSchedule = hasTimePassed(interim1Sched);
        reason = canSchedule ? "Ready to schedule Interim 2" : `Cannot schedule Interim 2 until Interim 1 time (${new Date(interim1Sched.date).toLocaleDateString()} ${interim1Sched.time}) has passed.`;
      } else if (!finalVivaSched) {
        // 4. Final Viva: Needs Interim 2 TIME to be exceeded (Not Approval)
        nextStage = 'FinalViva';
        canSchedule = hasTimePassed(interim2Sched);
        reason = canSchedule ? "Ready to schedule Final Viva" : `Cannot schedule Final Viva until Interim 2 time (${new Date(interim2Sched.date).toLocaleDateString()} ${interim2Sched.time}) has passed.`;
      } else {
        nextStage = null;
        canSchedule = false;
        reason = "All stages scheduled";
      }

      setScheduleModal({
        open: true,
        groupId: group._id,
        nextStage: nextStage,
        canSchedule: canSchedule,
        reason: reason,
        date: "",
        time: "",
        venue: "",
        scheduling: false,
      });
    } catch (err) {
      console.error(err);
      setError("Failed to determine schedule eligibility");
    }
  };

  const saveSupervisor = async () => {
    try {
      setError("");
      setSuccess("");
      if (!modal.selected) {
        setError("Select a supervisor");
        return;
      }
      const res = await api.patch(`/groups/${modal.groupId}/supervisor`, {
        newSupervisorId: modal.selected,
      });
      setSuccess(res.data?.message || "Supervisor changed successfully");
      setModal({ open: false, type: "supervisor", groupId: null, selected: "" });
      fetchData();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to change supervisor");
    }
  };

  const submitSchedule = async () => {
    try {
      setError("");
      setSuccess("");
      if (!scheduleModal.date || !scheduleModal.time || !scheduleModal.nextStage) {
        setError("Please fill in all required fields");
        return;
      }

      setScheduleModal(prev => ({ ...prev, scheduling: true }));

      const res = await api.post("/schedules/create", {
        groupId: scheduleModal.groupId,
        stage: scheduleModal.nextStage,
        date: scheduleModal.date,
        time: scheduleModal.time,
        venue: scheduleModal.venue || "TBD",
      });

      setSuccess(`${scheduleModal.nextStage} scheduled successfully`);
      setScheduleModal({
        open: false,
        groupId: null,
        nextStage: null,
        canSchedule: false,
        reason: "",
        date: "",
        time: "",
        venue: "",
        scheduling: false,
      });
      fetchData();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to schedule");
      setScheduleModal(prev => ({ ...prev, scheduling: false }));
    }
  };

  const openDetailsModal = async (group) => {
    try {
      setDetailsModal({
        open: true,
        group,
        activeTab: "proposal",
        scores: null,
        scoresLoading: false,
        schedules: [],
        schedulesLoading: false,
      });
      const schedulesRes = await api.get(`/schedules/group/${group._id}`);
      setDetailsModal(prev => ({ ...prev, schedules: schedulesRes.data || [] }));
    } catch (err) {
      console.error("Failed to load group details", err);
    }
  };

  const fetchScoresForGroup = async (groupId) => {
    try {
      setDetailsModal(prev => ({ ...prev, scoresLoading: true }));
      const scoresRes = await api.get(`/evaluations/scores/${groupId}`);
      setDetailsModal(prev => ({
        ...prev,
        scores: scoresRes.data.stages || {},
        scoresLoading: false,
      }));
    } catch (err) {
      console.error("Failed to load scores", err);
      setDetailsModal(prev => ({ ...prev, scoresLoading: false }));
    }
  };

  const filteredGroups = groups.filter(g =>
    g.publicId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <CoordinatorLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Active Groups
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Manage student groups and supervisor allocations.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800 rounded-xl text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-6 p-4 bg-teal-50 dark:bg-teal-900/20 border border-teal-100 dark:border-teal-800 rounded-xl text-teal-600 dark:text-teal-400">
          {success}
        </div>
      )}

      {/* Search Box */}
      <div className="mb-6">
        <div className="relative">
          <svg
            className="absolute left-4 top-3 w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            ></path>
          </svg>
          <input
            type="text"
            placeholder="Search by Group ID or Title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none text-gray-900 dark:text-white placeholder-gray-400"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400">
            {groups.length === 0 ? "No active groups found." : "No groups match your search."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Group ID
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Project Title
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Students
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Supervisor
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Stage
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filteredGroups.map((g) => (
                <tr
                  key={g._id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded">
                      {g.publicId || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetailsModal(g);
                      }}
                      className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1 max-w-xs cursor-pointer hover:underline"
                    >
                      {g.title || "Untitled"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {g.students?.map((s) => s.name).join(", ") || "—"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {g.supervisor?.name || "Unassigned"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${g.currentStage === 'Registration' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                      g.currentStage === 'Interim1' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                        g.currentStage === 'Interim2' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400' :
                          g.currentStage === 'FinalViva' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400' :
                            g.currentStage === 'Completed' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                              'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                      }`}>
                      {g.currentStage || 'Registration'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => openScheduleModal(g)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition"
                        title="Schedule Stage"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
                      </button>
                      <button
                        onClick={() => openChangeSupervisor(g)}
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition"
                        title="Change Supervisor"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                        </svg>
                      </button>
                      <button
                        onClick={() => {
                          if (!confirm("Are you sure? This will delete the group permanently.")) return;
                          api.delete(`/groups/${g._id}`).then(() => {
                            fetchData();
                            setSuccess("Group deleted");
                            setTimeout(() => setSuccess(""), 4000);
                          });
                        }}
                        className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition"
                        title="Delete Group"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Supervisor Modal - Unchanged */}
      {modal.open && modal.type === "supervisor" && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setModal({ open: false, type: "supervisor", groupId: null, selected: "" })}
          />
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Assign Supervisor</h3>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Faculty Member</label>
              <select
                value={modal.selected}
                onChange={(e) => setModal((prev) => ({ ...prev, selected: e.target.value }))}
                className="w-full px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none text-gray-900 dark:text-white"
              >
                <option value="">Choose...</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setModal({ open: false, type: "supervisor", groupId: null, selected: "" })}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={saveSupervisor}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition shadow-lg shadow-indigo-200 dark:shadow-none"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleModal.open && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() =>
              setScheduleModal({
                open: false,
                groupId: null,
                nextStage: null,
                canSchedule: false,
                reason: "",
                date: "",
                time: "",
                venue: "",
                scheduling: false,
              })
            }
          />
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {scheduleModal.nextStage ? `SCHEDULE ${scheduleModal.nextStage}` : "Schedule Stage"}
              </h3>
            </div>
            <div className="p-6">
              {!scheduleModal.canSchedule && (
                <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-300">⚠️ {scheduleModal.reason}</p>
                </div>
              )}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={scheduleModal.date}
                    onChange={(e) => setScheduleModal((prev) => ({ ...prev, date: e.target.value }))}
                    disabled={!scheduleModal.canSchedule}
                    className="w-full px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 outline-none text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time <span className="text-red-500">*</span></label>
                  <input
                    type="time"
                    value={scheduleModal.time}
                    onChange={(e) => setScheduleModal((prev) => ({ ...prev, time: e.target.value }))}
                    disabled={!scheduleModal.canSchedule}
                    className="w-full px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 outline-none text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Venue</label>
                  <input
                    type="text"
                    value={scheduleModal.venue}
                    onChange={(e) => setScheduleModal((prev) => ({ ...prev, venue: e.target.value }))}
                    disabled={!scheduleModal.canSchedule}
                    placeholder="e.g., Lab 101, Online"
                    className="w-full px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 outline-none text-gray-900 dark:text-white placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() =>
                    setScheduleModal({
                      open: false,
                      groupId: null,
                      nextStage: null,
                      canSchedule: false,
                      reason: "",
                      date: "",
                      time: "",
                      venue: "",
                      scheduling: false,
                    })
                  }
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={submitSchedule}
                  disabled={!scheduleModal.canSchedule || scheduleModal.scheduling}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition shadow-lg shadow-blue-200 dark:shadow-none"
                >
                  {scheduleModal.scheduling ? "Scheduling..." : "Schedule"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Group Details Modal */}
      {detailsModal.open && detailsModal.group && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setDetailsModal({ ...detailsModal, open: false })}
          ></div>
          <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">
                    ID: {detailsModal.group.publicId}
                  </span>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${detailsModal.group.status === 'Approved' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                    detailsModal.group.status === 'Pending' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                      detailsModal.group.status === 'Rejected' ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400' :
                        detailsModal.group.status === 'DefenseApproved' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                          'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}>
                    {detailsModal.group.status}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {detailsModal.group.title}
                </h2>
              </div>
              <button
                onClick={() => setDetailsModal({ ...detailsModal, open: false })}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="px-8 border-b border-gray-100 dark:border-gray-700 flex gap-8 bg-gray-50 dark:bg-gray-700/30 overflow-x-auto">
              {['proposal', 'submissions', 'scores'].map(tab => (
                <button
                  key={tab}
                  onClick={() => {
                    setDetailsModal(prev => ({ ...prev, activeTab: tab }));
                    if (tab === 'scores' && !detailsModal.scores) {
                      fetchScoresForGroup(detailsModal.group._id);
                    }
                  }}
                  className={`px-6 py-4 font-semibold text-sm whitespace-nowrap transition-colors border-b-2 ${detailsModal.activeTab === tab
                    ? 'text-indigo-600 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                    : 'text-gray-500 dark:text-gray-400 border-transparent hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-8 py-6">
              {/* Proposal Tab */}
              {detailsModal.activeTab === 'proposal' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Abstract</h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {detailsModal.group.abstract || "No description provided"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Supervisor</h3>
                      <p className="text-gray-700 dark:text-gray-300 font-medium">
                        {detailsModal.group.supervisor?.name || "Unassigned"}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Stage</h3>
                      <p className="text-gray-700 dark:text-gray-300 font-medium">
                        {detailsModal.group.currentStage || "Registration"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Team Members</h3>
                    <div className="space-y-2">
                      {detailsModal.group.students?.map((s) => (
                        <div key={s._id} className="bg-gray-50 dark:bg-gray-700/30 px-4 py-2 rounded-lg flex items-center gap-3">
                          <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                            {s.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{s.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{s.email}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Registration Form Section */}
                  {detailsModal.group.registrationForm?.url ? (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white dark:bg-blue-900 rounded-lg text-blue-600">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-blue-900 dark:text-blue-300">Submitted Registration Form</p>
                            <p className="text-xs text-blue-700 dark:text-blue-400">{detailsModal.group.registrationForm.originalName}</p>
                            {detailsModal.group.registrationForm.uploadedAt && (
                              <p className="text-xs text-blue-600 dark:text-blue-400">
                                Uploaded: {new Date(detailsModal.group.registrationForm.uploadedAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                        <a
                          href={`${API_BASE}/api/groups/${detailsModal.group._id}/registration-form`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1"
                        >
                          Download
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">Registration Form:</span> No form submitted yet
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Submissions Tab */}
              {detailsModal.activeTab === 'submissions' && (
                <div className="space-y-4">
                  {detailsModal.schedules.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      No schedules found for this group.
                    </div>
                  ) : (
                    detailsModal.schedules
                      .filter(s => ['Interim1', 'Interim2', 'FinalViva'].includes(s.stage))
                      .map(sched => (
                        <div key={sched._id} className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <span className="inline-block px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-bold uppercase mb-2">
                                {sched.stage}
                              </span>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                Date: {new Date(sched.date).toLocaleDateString()} at {sched.time}
                              </p>
                            </div>
                          </div>
                          {sched.submissions && sched.submissions.length > 0 ? (
                            <div className="space-y-2">
                              {sched.submissions.map(sub => (
                                <button
                                  key={sub._id}
                                  onClick={() => handleDownloadSubmission(sched._id, sub._id, sub.originalName)}
                                  className="w-full text-left flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-indigo-400 hover:shadow-md transition"
                                >
                                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 3h18M3.75 6h16.5m-1.39 4H20.25m-16.5 0h16.5" />
                                  </svg>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                      {sub.originalName || 'Submission'}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                      by {sub.uploader?.name || 'Unknown'} • {new Date(sub.uploadedAt).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                                  </svg>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400">No submissions yet</p>
                          )}
                        </div>
                      ))
                  )}
                </div>
              )}

              {/* Scores Tab */}
              {detailsModal.activeTab === 'scores' && (
                <div className="space-y-4">
                  {detailsModal.scoresLoading ? (
                    <div className="text-center py-12">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                    </div>
                  ) : !detailsModal.scores || Object.keys(detailsModal.scores).length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      No scores available yet.
                    </div>
                  ) : (
                    Object.entries(detailsModal.scores).map(([stage, data]) => {
                      const avgScore = calculateAverage(data.evaluations);
                      const maxScore = getMaxScore(stage);

                      return (
                        <div key={stage} className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-gray-900 dark:text-white">{stage}</h3>
                            <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                              {avgScore.toFixed(2)} / {maxScore}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
                              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Board Avg</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">
                                {avgScore.toFixed(2)}
                              </p>
                            </div>
                            <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
                              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Evaluators</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">
                                {data.evaluations?.length || 0}
                              </p>
                            </div>
                          </div>

                          {data.evaluations && data.evaluations.length > 0 && (
                            <div>
                              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">Evaluator Feedback</p>
                              <div className="space-y-2 max-h-40 overflow-y-auto">
                                {data.evaluations.map((ev) => (
                                  <div key={ev._id} className="text-xs bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-700">
                                    <div className="flex justify-between items-center mb-1">
                                      <span className="font-bold text-gray-900 dark:text-white">
                                        {ev.evaluatorId?.name || 'Faculty'}
                                      </span>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        {new Date(ev.createdAt).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <p className="text-gray-700 dark:text-gray-300 italic">
                                      "{ev.comments || 'No comments'}"
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-8 py-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 flex justify-end">
              <button
                onClick={() => setDetailsModal({ ...detailsModal, open: false })}
                className="px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </CoordinatorLayout>
  );
}