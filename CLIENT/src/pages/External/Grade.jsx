import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import api from "../../utils/api";

export default function ExternalGrade() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const [score, setScore] = useState(3);
  const [comments, setComments] = useState("");
  const [schedules, setSchedules] = useState([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const res = await api.get(`/schedules/group/${groupId}`);
        setSchedules(res.data || []);
        if ((res.data || []).length > 0) setSelectedScheduleId(res.data[0]._id);
      } catch (err) {
        console.error("Failed to load schedules", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSchedules();
  }, [groupId]);

  const handleSubmit = async () => {
    try {
      if (!selectedScheduleId) {
        alert("Please select a schedule before submitting");
        return;
      }

      const body = {
        groupId,
        scheduleId: selectedScheduleId,
        stage:
          schedules.find((s) => s._id === selectedScheduleId)?.stage ||
          "FinalViva",
        score,
        comments,
      };

      await api.post("/evaluations", body);
      // alert replaced with modern logic if you have toast, but for now simple alert
      alert(`Evaluation submitted successfully (Score: ${score})`);
      navigate("/external/dashboard");
    } catch (err) {
      console.error("Failed to submit viva score", err);
      alert("Failed to submit evaluation.");
    }
  };

  const getScoreColor = (s) => {
    if (s <= 2)
      return "border-rose-500 text-rose-600 bg-rose-50 dark:bg-rose-900/20";
    if (s === 3)
      return "border-yellow-500 text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20";
    return "border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20";
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Final Viva Grading
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Evaluate the group's performance based on their presentation and
            defense.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">
            Loading evaluation context...
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
            <div className="p-8">
              {/* Score Section */}
              <div className="mb-8">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wide">
                  Select Score (1 - 5)
                </label>
                <div className="grid grid-cols-5 gap-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() => setScore(s)}
                      className={`h-16 rounded-xl font-bold text-xl transition-all duration-200 border-2 ${
                        score === s
                          ? `${getScoreColor(s)} shadow-lg scale-105`
                          : "border-gray-200 dark:border-gray-700 text-gray-400 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-gray-900"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between mt-2 text-xs font-medium text-gray-400 px-1">
                  <span>Poor</span>
                  <span>Average</span>
                  <span>Excellent</span>
                </div>
              </div>

              {/* Comments Section */}
              <div className="mb-8">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                  Evaluation Remarks
                </label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full h-40 p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent outline-none resize-none text-gray-900 dark:text-white placeholder-gray-400 transition-all"
                  placeholder="Enter detailed feedback for the students and board..."
                />
              </div>

              {/* Hidden/Read-only Schedule Info (Context) */}
              <div className="mb-8 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl flex items-center gap-3">
                <svg
                  className="w-5 h-5 text-indigo-600 dark:text-indigo-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  ></path>
                </svg>
                <span className="text-sm font-medium text-indigo-800 dark:text-indigo-300">
                  Grading for:{" "}
                  {schedules.find((s) => s._id === selectedScheduleId)?.stage ||
                    "Final Viva"}
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  onClick={handleSubmit}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all transform hover:-translate-y-0.5"
                >
                  Submit Score
                </button>
                <button
                  onClick={() => navigate(-1)}
                  className="px-6 py-3.5 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-600 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
