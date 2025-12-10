import { useState, useEffect, useMemo } from "react";
import Navbar from "../../components/Navbar/Navbar";
import api from "../../utils/api";
import { useAuthStore } from "../../stores/authStore";

export default function BoardDashboard() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState({ col: "groupId", dir: "asc" });
  const [selectedRow, setSelectedRow] = useState(null);
  const { user } = useAuthStore();

  const fetchRows = async () => {
    try {
      setLoading(true);
      const res = await api.get("/groups/board").catch(() => ({ data: [] }));
      const schedules = res.data || [];
      const flat = [];

      for (const sc of schedules) {
        const groupObj = sc.groupId || {};
        const groupId = groupObj?._id || groupObj?.id;
        const groupPublicId = groupObj?.publicId || groupId;
        const groupTitle = groupObj?.title || "";

        if (!groupId) continue;

        const scheduledTime = (() => {
          try {
            const d = new Date(sc.date);
            if (sc.time) {
              const parts = sc.time.split(":").map((p) => parseInt(p, 10));
              if (!isNaN(parts[0])) d.setHours(parts[0]);
              if (!isNaN(parts[1])) d.setMinutes(parts[1]);
            }
            return d;
          } catch (e) {
            return null;
          }
        })();

        const subs = sc.submissions || [];
        for (const sub of subs) {
          flat.push({
            _id: sub._id,
            groupId: groupId,
            groupPublicId,
            groupTitle: groupTitle,
            members: groupObj?.students || [],
            stage: sc.stage,
            schedule: sc,
            submission: sub,
            scheduledTime,
          });
        }
      }
      setRows(flat);
    } catch (err) {
      console.error("Failed to load board rows", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
  }, []);

  const filtered = useMemo(() => {
    let out = rows.slice();
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      out = out.filter(
        (r) =>
          (r.groupPublicId || "").toLowerCase().includes(s) ||
          (r.groupTitle || "").toLowerCase().includes(s)
      );
    }
    out.sort((a, b) => {
      const dir = sortBy.dir === "asc" ? 1 : -1;
      if (sortBy.col === "groupId")
        return (
          (a.groupPublicId || "").localeCompare(b.groupPublicId || "") * dir
        );
      if (sortBy.col === "stage")
        return (a.stage || "").localeCompare(b.stage || "") * dir;
      return 0;
    });
    return out;
  }, [rows, search, sortBy]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Board Dashboard
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Review submissions and evaluate groups
            </p>
          </div>
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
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
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                ></path>
              </svg>
            </div>
            <input
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent outline-none transition-all text-gray-900 dark:text-white placeholder-gray-400"
              placeholder="Search by Group ID or Title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <select
              value={sortBy.col}
              onChange={(e) =>
                setSortBy((prev) => ({ ...prev, col: e.target.value }))
              }
              className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="groupId">Sort by Group ID</option>
              <option value="stage">Sort by Stage</option>
            </select>
            <button
              onClick={() =>
                setSortBy((prev) => ({
                  ...prev,
                  dir: prev.dir === "asc" ? "desc" : "asc",
                }))
              }
              className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-600 dark:text-gray-400"
            >
              {sortBy.dir === "asc" ? "↑ Asc" : "↓ Desc"}
            </button>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap">
              <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Group
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Stage
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Submission
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Uploaded By
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Scheduled Time
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                    >
                      Loading submissions...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                    >
                      No submissions found
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr
                      key={r._id}
                      onClick={() => setSelectedRow(r)}
                      className="group hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {r.groupPublicId}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {r.groupTitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300">
                          {r.stage}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {r.submission
                          ? r.submission.originalName || r.submission.filename
                          : "—"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {r.submission?.uploader?.name || "-"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {r.scheduledTime
                          ? new Date(r.scheduledTime).toLocaleString([], {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                          : "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium text-sm group-hover:underline">
                          Evaluate &rarr;
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {selectedRow && (
          <SubmissionModal
            row={selectedRow}
            onClose={() => {
              setSelectedRow(null);
              fetchRows();
            }}
          />
        )}
      </div>
    </div>
  );
}

function SubmissionModal({ row, onClose }) {
  const [evaluations, setEvaluations] = useState([]);
  const [score, setScore] = useState("");
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [maxScore, setMaxScore] = useState(100);
  const { user } = useAuthStore();

  const fetchData = async () => {
    try {
      const evalRes = await api
        .get(`/evaluations/group/${row.groupId}`)
        .catch(() => ({ data: [] }));

      setEvaluations(
        (evalRes.data || []).filter((ev) => ev.submissionId === row.submission._id)
      );

      const configRes = await api.get("/config").catch(() => ({ data: {} }));
      const weights = configRes.data || {};

      if (row.stage === "Defense") setMaxScore(weights.defenseWeight || 100);
      else if (row.stage === "Interim1") setMaxScore(weights.interim1Weight || 20);
      else if (row.stage === "Interim2") setMaxScore(weights.interim2Weight || 30);
      else if (row.stage === "FinalViva") setMaxScore(weights.finalWeight || 50);
      else setMaxScore(100);

    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [row]);

  const submitEval = async () => {
    if (score === "" || isNaN(score)) return alert("Please enter a valid score.");
    if (Number(score) < 0 || Number(score) > maxScore) {
      return alert(`Score must be between 0 and ${maxScore}`);
    }

    // Double check on frontend before sending
    const already = evaluations.find(
      (ev) =>
        ev.evaluatorId &&
        (String(ev.evaluatorId._id) === String(user._id) ||
          String(ev.evaluatorId) === String(user._id))
    );
    if (already) return alert("You have already evaluated this submission.");

    try {
      setSubmitting(true);
      await api.post("/evaluations", {
        groupId: row.groupId,
        scheduleId: row.schedule._id,
        submissionId: row.submission._id,
        stage: row.stage,
        score: Number(score),
        comments,
      });
      alert("Evaluation saved successfully!");
      setComments("");
      setScore("");
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save evaluation");
    } finally {
      setSubmitting(false);
    }
  };

  // Find if user has already evaluated
  const userEvaluation = evaluations.find(
    (ev) =>
      ev.evaluatorId &&
      (String(ev.evaluatorId._id) === String(user._id) ||
        String(ev.evaluatorId) === String(user._id))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-white dark:bg-gray-800 w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Submission Evaluation
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {row.groupPublicId} — {row.stage} (Max Score: {maxScore})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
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
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Col: Info */}
            <div className="space-y-6">
              {/* File Info */}
              <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 border border-indigo-100 dark:border-indigo-800">
                <h4 className="text-xs font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wide mb-2">
                  Submitted File
                </h4>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-white dark:bg-indigo-900 p-2 rounded-lg">
                      <svg
                        className="w-6 h-6 text-indigo-600 dark:text-indigo-400"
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
                    </div>
                    <div>
                      <a
                        href={row.submission.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-gray-900 dark:text-white hover:underline hover:text-indigo-600"
                      >
                        {row.submission.originalName || row.submission.filename}
                      </a>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        By{" "}
                        {row.submission.uploader?.name ||
                          row.submission.uploader}{" "}
                        •{" "}
                        {row.submission.uploadedAt
                          ? new Date(
                            row.submission.uploadedAt
                          ).toLocaleDateString()
                          : ""}
                      </p>
                    </div>
                  </div>
                  <a
                    href={row.submission.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900 p-2 rounded-lg transition"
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
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      ></path>
                    </svg>
                  </a>
                </div>
              </div>

              {/* Group Members */}
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white mb-3">
                  Group Members
                </h4>
                <div className="space-y-2">
                  {row.members.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-100 dark:border-gray-700"
                    >
                      <div className="h-8 w-8 bg-gray-200 dark:bg-gray-600 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 dark:text-gray-300">
                        {m.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {m.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {m.email}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Previous Evaluations */}
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white mb-3">
                  All Evaluations
                </h4>
                {evaluations.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">
                    No evaluations yet.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                    {evaluations.map((ev) => (
                      <div
                        key={ev._id}
                        className="p-3 border border-gray-100 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800"
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium text-sm text-gray-900 dark:text-white">
                            {ev.evaluatorId?.name || "Evaluator"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(ev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-gray-700 dark:text-gray-300">
                            {ev.stage}
                          </span>
                          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            Score: {ev.score} / {maxScore}
                          </span>
                        </div>
                        {ev.comments && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 italic">
                            "{ev.comments}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Col: Grading Form */}
            <div className="bg-white dark:bg-gray-800 flex flex-col h-full">
              <h4 className="font-bold text-gray-900 dark:text-white mb-4">
                Your Evaluation
              </h4>

              {userEvaluation ? (
                <div className="flex-1 flex flex-col justify-center items-center text-center p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border-2 border-dashed border-indigo-200 dark:border-indigo-800">
                  <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-800 rounded-full flex items-center justify-center mb-4">
                    <svg
                      className="w-8 h-8 text-indigo-600 dark:text-indigo-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-100">
                    Evaluation Submitted
                  </h3>
                  <p className="text-indigo-600 dark:text-indigo-400 mb-6">
                    You gave this submission a score of{" "}
                    <span className="font-bold text-2xl mx-1">
                      {userEvaluation.score}
                    </span>{" "}
                    / {maxScore}
                  </p>
                  {userEvaluation.comments && (
                    <div className="bg-white dark:bg-gray-900 p-4 rounded-lg w-full text-left border border-indigo-100 dark:border-indigo-900/50">
                      <p className="text-xs text-gray-500 uppercase font-bold mb-1">
                        Your Comments:
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        "{userEvaluation.comments}"
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-5 flex-1">
                  {/* Score Input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Score (0 - {maxScore})
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={maxScore}
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 dark:text-white text-lg font-bold"
                        placeholder={`Enter score out of ${maxScore}`}
                      />
                      <span className="absolute right-4 top-3.5 text-gray-400 font-medium">
                        / {maxScore}
                      </span>
                    </div>
                  </div>

                  {/* Comments */}
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Comments & Feedback
                    </label>
                    <textarea
                      className="w-full h-32 p-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent outline-none resize-none transition-all text-gray-900 dark:text-white"
                      placeholder="Write your constructive feedback here..."
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2">
                    <button
                      onClick={submitEval}
                      disabled={submitting}
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all disabled:opacity-70 flex justify-center items-center gap-2"
                    >
                      {submitting ? "Submitting..." : "Submit Evaluation"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}