import { useState, useEffect } from "react";
import api from "../../utils/api";
import Navbar from "../../components/Navbar/Navbar";

export default function StudentSchedule() {
  const [group, setGroup] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const groupsRes = await api.get("/groups/my-groups");
        if (groupsRes.data.length > 0) {
          const g = groupsRes.data[0];
          setGroup(g);
          const schedulesRes = await api.get(
            `/schedules/group/${g._id}`
          );
          setSchedules(schedulesRes.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchSchedules();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Upcoming Events
        </h1>

        {loading ? (
          <div className="text-center py-10 text-gray-500">
            Loading schedule...
          </div>
        ) : schedules.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl text-center shadow-sm">
            <p className="text-gray-500">No events scheduled yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {group && (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 mb-4">
                <div className="flex items-center gap-3 flex-wrap">
                  {group.publicId && (
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">
                      ID: {group.publicId}
                    </span>
                  )}
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {group.title}
                  </span>
                </div>
              </div>
            )}
            {schedules.map((schedule) => (
              <div
                key={schedule._id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 flex flex-col md:flex-row justify-between items-center gap-6"
              >
                <div className="flex items-center gap-6">
                  <div className="flex flex-col items-center bg-indigo-50 dark:bg-indigo-900/30 px-5 py-3 rounded-xl border border-indigo-100 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300">
                    <span className="text-xs font-bold uppercase">Date</span>
                    <span className="text-xl font-bold">
                      {new Date(schedule.date).getDate()}
                    </span>
                    <span className="text-xs">
                      {new Date(schedule.date).toLocaleString("default", {
                        month: "short",
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 mb-2 inline-block">
                      {schedule.stage}
                    </span>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      Project Presentation
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-1">
                      <span className="flex items-center gap-1">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          ></path>
                        </svg>
                        {schedule.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          ></path>
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          ></path>
                        </svg>
                        {schedule.venue}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}