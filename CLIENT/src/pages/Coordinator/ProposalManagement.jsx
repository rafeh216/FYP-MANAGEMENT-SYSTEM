import { useState, useEffect } from "react";
import api from "../../utils/api";
import CoordinatorLayout from "../../layouts/CoordinatorLayout";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/api\/?$/, "");

export default function ProposalManagement() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("All");
  const [detailsModal, setDetailsModal] = useState({
    open: false,
    proposal: null,
  });

  useEffect(() => {
    fetchProposals();
  }, []);

  const fetchProposals = async () => {
    try {
      const response = await api.get("/groups");
      setProposals(response.data);
    } catch (error) {
      console.error("Failed to fetch proposals", error);
      setError("Failed to load proposals");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (groupId, status) => {
    try {
      await api.patch(`/groups/${groupId}/status`, { status });
      setSuccess(`Proposal ${status.toLowerCase()} successfully`);
      setDetailsModal({ open: false, proposal: null });
      fetchProposals();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Action failed");
    }
  };

  const openProposalDetails = (proposal) => {
    setDetailsModal({
      open: true,
      proposal,
    });
  };

  const filteredProposals =
    filter === "All" ? proposals : proposals.filter((p) => p.status === filter);

  return (
    <CoordinatorLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Proposal Review
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Review and approve student project proposals.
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

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {["All", "Pending", "Approved", "Rejected"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${filter === f
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none"
              : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
              }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Team
                </th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Supervisor
                </th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    Loading...
                  </td>
                </tr>
              ) : filteredProposals.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    No proposals found.
                  </td>
                </tr>
              ) : (
                filteredProposals.map((p) => (
                  <tr
                    key={p._id}
                    onClick={() => openProposalDetails(p)}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {p.title || "Untitled"}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                        {p.abstract || "No abstract"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {p.students?.map((s) => s.name).join(", ")}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {p.supervisor?.name || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${p.status === "Pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                          : p.status === "Approved"
                            ? "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300"
                            : p.status === "Rejected"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300"
                              : "bg-gray-100 text-gray-800"
                          }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {p.status === "Pending" && (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() =>
                              handleStatusChange(p._id, "Approved")
                            }
                            className="p-1.5 bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition"
                            title="Approve"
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
                                d="M5 13l4 4L19 7"
                              ></path>
                            </svg>
                          </button>
                          <button
                            onClick={() =>
                              handleStatusChange(p._id, "Rejected")
                            }
                            className="p-1.5 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg transition"
                            title="Reject"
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
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Proposal Details Modal */}
      {detailsModal.open && detailsModal.proposal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Proposal Details
              </h2>
              <button
                onClick={() => setDetailsModal({ open: false, proposal: null })}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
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
                    d="M6 18L18 6M6 6l12 12"
                  ></path>
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Proposal Title */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {detailsModal.proposal.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-semibold">ID:</span> {detailsModal.proposal.publicId}
                </p>
              </div>

              {/* Abstract */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Abstract
                </h4>
                <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/30 rounded-lg p-4">
                  {detailsModal.proposal.abstract || "No abstract provided"}
                </p>
              </div>

              {/* Team Members */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                  Team Members
                </h4>
                <div className="space-y-2">
                  {detailsModal.proposal.students && detailsModal.proposal.students.length > 0 ? (
                    detailsModal.proposal.students.map((student, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg"
                      >
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                          {student.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 dark:text-white">
                            {student.name}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {student.email}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      No team members
                    </p>
                  )}
                </div>
              </div>

              {/* Supervisor */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Supervisor
                </h4>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  {detailsModal.proposal.supervisor?.name || "Not assigned"}
                </p>
              </div>

              {/* Registration Form */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                  Registration Form
                </h4>
                {detailsModal.proposal.registrationForm?.url ? (
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1">
                        <svg
                          className="w-6 h-6 text-blue-600 dark:text-blue-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                          ></path>
                        </svg>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {detailsModal.proposal.registrationForm.originalName}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            Submitted on{" "}
                            {new Date(
                              detailsModal.proposal.registrationForm.uploadedAt
                            ).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <a
                        href={`${API_BASE}/api/groups/${detailsModal.proposal._id}/registration-form`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-blue-600 dark:bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition"
                      >
                        Download
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      No form submitted yet
                    </p>
                  </div>
                )}
              </div>

              {/* Status */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Status
                </h4>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${detailsModal.proposal.status === "Pending"
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                    : detailsModal.proposal.status === "Approved"
                      ? "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300"
                      : detailsModal.proposal.status === "Rejected"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                >
                  {detailsModal.proposal.status}
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              {detailsModal.proposal.status === "Pending" && (
                <>
                  <button
                    onClick={() =>
                      handleStatusChange(detailsModal.proposal._id, "Approved")
                    }
                    className="px-4 py-2 bg-teal-600 dark:bg-teal-500 text-white font-medium rounded-lg hover:bg-teal-700 dark:hover:bg-teal-600 transition flex items-center gap-2"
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
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                    Approve
                  </button>
                  <button
                    onClick={() =>
                      handleStatusChange(detailsModal.proposal._id, "Rejected")
                    }
                    className="px-4 py-2 bg-rose-600 dark:bg-rose-500 text-white font-medium rounded-lg hover:bg-rose-700 dark:hover:bg-rose-600 transition flex items-center gap-2"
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
                    Reject
                  </button>
                </>
              )}
              <button
                onClick={() => setDetailsModal({ open: false, proposal: null })}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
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
