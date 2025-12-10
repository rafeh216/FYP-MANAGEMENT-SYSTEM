import { useState, useEffect } from "react";
import api from "../../utils/api";
import CoordinatorLayout from "../../layouts/CoordinatorLayout";

export default function Configuration() {
  const [config, setConfig] = useState({
    interim1Weight: 20,
    interim2Weight: 30,
    finalWeight: 50,
    registrationForm: null,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploadingForm, setUploadingForm] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await api.get("/config");
      setConfig(response.data);
    } catch (error) {
      console.error("Failed to fetch config", error);
      setError("Failed to load configuration");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setConfig((prev) => ({
      ...prev,
      [name]: parseInt(value, 10) || 0,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const total =
      config.interim1Weight + config.interim2Weight + config.finalWeight;
    if (total !== 100) {
      setError(`Weights must add up to 100%. Current total: ${total}%`);
      return;
    }

    try {
      await api.put("/config", config);
      setSuccess("Configuration saved successfully");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save configuration");
    }
  };

  const handleUploadForm = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError("");
    setSuccess("");
    setUploadingForm(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("file", file);

      const res = await api.post("/config/form/upload", formDataToSend, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setConfig((prev) => ({ ...prev, registrationForm: res.data.form }));
      setSuccess("Registration form uploaded successfully");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload form");
    } finally {
      setUploadingForm(false);
    }
  };

  const handleDeleteForm = async () => {
    if (!confirm("Are you sure you want to delete the registration form?"))
      return;
    setError("");
    setSuccess("");

    try {
      await api.delete("/config/form");
      setConfig((prev) => ({ ...prev, registrationForm: null }));
      setSuccess("Registration form deleted");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete form");
    }
  };

  // Helper for progress bar color
  const getBarColor = (val) => {
    if (val > 50) return "bg-rose-500";
    if (val > 30) return "bg-indigo-500";
    return "bg-teal-500";
  };

  const currentTotal =
    config.interim1Weight + config.interim2Weight + config.finalWeight;

  return (
    <CoordinatorLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          System Settings
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Configure evaluation criteria and downloadables.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200 dark:border-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-6 p-4 bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 rounded-xl border border-teal-200 dark:border-teal-800">
          {success}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* --- Registration Form Card --- */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 h-full flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400">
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
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  ></path>
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Registration Form
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Manage the student download file.
                </p>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center">
              {config.registrationForm ? (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5 mb-4 relative overflow-hidden group">
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="bg-white dark:bg-gray-800 p-2 rounded-lg text-green-600">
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
                            d="M5 13l4 4L19 7"
                          ></path>
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-green-800 dark:text-green-300">
                          Form Active
                        </p>
                        <p className="text-xs text-green-700 dark:text-green-400 truncate max-w-[200px]">
                          {config.registrationForm.originalName}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleDeleteForm}
                      className="p-2 bg-white/50 dark:bg-black/20 hover:bg-rose-500 hover:text-white rounded-lg transition text-gray-500"
                      title="Delete File"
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
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        ></path>
                      </svg>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-8 mb-4 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-800/50">
                  <svg
                    className="w-12 h-12 mb-3 opacity-50"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    ></path>
                  </svg>
                  <p className="text-sm font-medium">No form uploaded yet.</p>
                </div>
              )}

              <label
                className={`w-full py-3.5 flex justify-center items-center gap-2 rounded-xl font-bold cursor-pointer transition shadow-lg dark:shadow-none ${
                  uploadingForm
                    ? "bg-gray-400 cursor-not-allowed text-white"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200"
                }`}
              >
                {uploadingForm ? (
                  <span>Uploading...</span>
                ) : (
                  <>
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
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      ></path>
                    </svg>
                    <span>
                      {config.registrationForm
                        ? "Upload New Version"
                        : "Upload Form"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleUploadForm}
                  disabled={uploadingForm}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* --- Weights Card --- */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-teal-50 dark:bg-teal-900/30 rounded-xl text-teal-600 dark:text-teal-400">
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
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  ></path>
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Grading Weights
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Total must equal 100%.
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {[
                {
                  label: "Interim 1",
                  name: "interim1Weight",
                  val: config.interim1Weight,
                },
                {
                  label: "Interim 2",
                  name: "interim2Weight",
                  val: config.interim2Weight,
                },
                {
                  label: "Final Viva",
                  name: "finalWeight",
                  val: config.finalWeight,
                },
              ].map((item) => (
                <div key={item.name}>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {item.label}
                    </label>
                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                      {item.val}%
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <input
                      type="number"
                      name={item.name}
                      value={item.val}
                      onChange={handleInputChange}
                      min="0"
                      max="100"
                      className="w-24 px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-center font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 h-3 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getBarColor(
                          item.val
                        )} transition-all duration-500`}
                        style={{ width: `${item.val}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}

              <div
                className={`p-4 rounded-xl border flex justify-between items-center ${
                  currentTotal === 100
                    ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300"
                    : "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400"
                }`}
              >
                <span className="font-bold">Total Weightage</span>
                <span className="text-xl font-black">{currentTotal}%</span>
              </div>

              <button
                type="submit"
                className="w-full bg-teal-500 hover:bg-teal-600 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-teal-200 dark:shadow-none transition-all transform hover:-translate-y-0.5"
              >
                Save Configuration
              </button>
            </form>
          </div>
        </div>
      )}
    </CoordinatorLayout>
  );
}
