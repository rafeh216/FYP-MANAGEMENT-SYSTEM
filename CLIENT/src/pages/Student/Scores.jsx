import { useState, useEffect } from "react";
import Navbar from "../../components/Navbar/Navbar";
import api from "../../utils/api";

export default function StudentScores() {
  const [group, setGroup] = useState(null);
  const [scores, setScores] = useState({});
  const [weights, setWeights] = useState({}); // To store max marks for each stage
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      // 1. Fetch Group
      const groupRes = await api.get("/groups/my-groups");
      if (!groupRes.data || groupRes.data.length === 0) {
        setError("You are not part of any group yet");
        setLoading(false);
        return;
      }
      const userGroup = groupRes.data[0];
      setGroup(userGroup);

      // 2. Fetch Scores & Config in parallel
      const [scoresRes, configRes] = await Promise.all([
        api.get(`/evaluations/scores/${userGroup._id}`),
        api.get("/config")
      ]);

      setScores(scoresRes.data.stages || {});
      setWeights(configRes.data || {});

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (percentage) => {
    if (!percentage) return "text-gray-400";
    if (percentage >= 80) return "text-teal-500";
    if (percentage >= 60) return "text-indigo-500";
    return "text-rose-500";
  };

  const calculateAverage = (evals) => {
    if (!evals || evals.length === 0) return 0;
    const total = evals.reduce((sum, ev) => sum + (ev.score || 0), 0);
    return total / evals.length;
  };

  const StageCard = ({ stage, title, configKey }) => {
    const data = scores[stage];
    const maxScore = weights[configKey] || 100; // Get max weight from config

    // Calculate Average from all board members
    const avgScore = data ? calculateAverage(data.evaluations) : 0;
    const percentage = (avgScore / maxScore) * 100;

    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 flex flex-col h-full">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 border-b border-gray-100 dark:border-gray-700 pb-2">
          {title}
        </h3>

        {data ? (
          <div className="flex-1 flex flex-col">
            <div className="flex items-end gap-2 mb-6">
              <span
                className={`text-5xl font-extrabold ${getScoreColor(percentage)}`}
              >
                {avgScore.toFixed(2)}
              </span>
              <span className="text-lg text-gray-400 font-medium mb-2">
                / {maxScore}
              </span>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 mb-4">
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">
                Board Members Evaluated
              </p>
              <p className="text-xl font-bold text-gray-800 dark:text-white">
                {data.evaluations?.length || 0}
              </p>
            </div>

            <div className="mt-auto">
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">
                Evaluator Feedback
              </p>
              <div className="space-y-3 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                {data.evaluations.map((ev) => (
                  <div
                    key={ev._id}
                    className="text-sm bg-indigo-50 dark:bg-indigo-900/20 p-3 rounded-lg border border-indigo-100 dark:border-indigo-800/50"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-indigo-900 dark:text-indigo-300 text-xs">
                        {ev.evaluatorId?.name || "Faculty"}
                      </span>
                      <span className="text-xs text-indigo-400">
                        {new Date(ev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 italic">
                      "{ev.comments || "No comments"}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600">
            <svg
              className="w-12 h-12 mb-3 opacity-20"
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
            <p className="text-sm font-medium">Pending Evaluation</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Performance Scores
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Average scores from all board members across assessment stages.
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

        {loading ? (
          <div className="text-center py-12 text-gray-500">
            Loading scores...
          </div>
        ) : error ? (
          <div className="bg-rose-50 dark:bg-rose-900/20 text-rose-600 p-4 rounded-xl">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StageCard stage="Interim1" title="Interim Evaluation 1" configKey="interim1Weight" />
            <StageCard stage="Interim2" title="Interim Evaluation 2" configKey="interim2Weight" />
            <StageCard stage="FinalViva" title="Final Viva Voce" configKey="finalWeight" />
          </div>
        )}
      </div>
    </div>
  );
}