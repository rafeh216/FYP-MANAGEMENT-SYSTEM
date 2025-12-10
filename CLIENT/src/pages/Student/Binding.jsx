import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar/Navbar";

export default function StudentBinding() {
  const [bindingCode, setBindingCode] = useState("");
  const [partnerCode, setPartnerCode] = useState("");
  const [partner, setPartner] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchInfo = async () => {
      try {
        const response = await api.get("/auth/me");
        setBindingCode(response.data.bindingCode || "");
        if (response.data.partnerId) setPartner(response.data.partnerId);
      } catch (err) {
        setError("Failed to load info");
      } finally {
        setLoading(false);
      }
    };
    fetchInfo();
  }, []);

  const handleBind = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!partnerCode) {
      setError("Enter partner code");
      return;
    }
    try {
      const response = await api.post("/groups/bind-students", {
        partnerBindingCode: partnerCode,
      });
      setPartner(response.data.partner);
      if (response.data.group) {
        setSuccess("Bound & Redirecting...");
        setTimeout(
          () => navigate(`/student/group/${response.data.group._id}`),
          1000
        );
      } else {
        setSuccess("Partner Linked Successfully!");
        setPartnerCode("");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Binding failed");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Team Formation
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Connect with a partner to register your Final Year Project together.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-10 text-gray-500">
            Loading details...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* My Code Card */}
            <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 dark:shadow-none relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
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
                      d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                    ></path>
                  </svg>
                  Your Unique ID
                </h2>
                <p className="text-indigo-200 text-sm mb-4">
                  Share this code with your teammate so they can link with you.
                </p>

                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center mb-4">
                  <p className="text-4xl font-mono font-bold tracking-widest">
                    {bindingCode}
                  </p>
                </div>
                <p className="text-xs text-indigo-200 text-center">
                  Do not share publicly. Valid for one partner only.
                </p>
              </div>
              {/* Decorative circles */}
              <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-40 h-40 bg-black/10 rounded-full blur-2xl"></div>
            </div>

            {/* Partner Input Card */}
            <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                Link Partner
              </h2>

              {error && (
                <div className="mb-4 p-3 bg-rose-50 text-rose-600 rounded-xl text-sm border border-rose-100">
                  {error}
                </div>
              )}
              {success && (
                <div className="mb-4 p-3 bg-teal-50 text-teal-600 rounded-xl text-sm border border-teal-100">
                  {success}
                </div>
              )}

              {partner && typeof partner === "object" ? (
                <div className="bg-gray-50 dark:bg-gray-700/30 rounded-2xl p-6 text-center border border-gray-100 dark:border-gray-700">
                  <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/50 text-teal-600 dark:text-teal-400 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                    {partner.name?.charAt(0) || "?"}
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                    {partner.name || "Unknown"}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
                    {partner.email || ""}
                  </p>
                  <div className="flex items-center justify-center gap-2 text-teal-600 dark:text-teal-400 font-medium text-sm bg-teal-50 dark:bg-teal-900/20 py-2 px-4 rounded-lg mb-4">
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
                    Partners Connected
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs rounded-lg py-2 px-3 mb-4">
                    ℹ️ Max 2 students allowed per group
                  </div>
                  <a
                    href="/student/register"
                    className="block w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-200 dark:shadow-none"
                  >
                    Proceed to Registration
                  </a>
                </div>
              ) : (
                <form onSubmit={handleBind}>
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Partner's Binding Code
                    </label>
                    <input
                      type="text"
                      value={partnerCode}
                      onChange={(e) =>
                        setPartnerCode(e.target.value.toUpperCase())
                      }
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-mono text-center text-lg tracking-wider placeholder-gray-400 uppercase"
                      placeholder="ENTER CODE"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-200 dark:shadow-none"
                  >
                    Connect Partner
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
