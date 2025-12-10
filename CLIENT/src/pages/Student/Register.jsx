import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar/Navbar";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/api\/?$/, "");

export default function StudentRegistration() {
  const navigate = useNavigate();
  const [supervisors, setSupervisors] = useState([]);
  const [existingGroup, setExistingGroup] = useState(null);
  const [rejectedGroup, setRejectedGroup] = useState(null);
  const [registrationForm, setRegistrationForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    abstract: "",
    supervisorId: "",
  });

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [supRes, grpRes, cfgRes] = await Promise.all([
          api.get("/users/available-supervisors"),
          api.get("/groups/my-groups"),
          api.get("/config"),
        ]);

        setSupervisors(supRes.data);

        if (cfgRes.data?.registrationForm) {
          setRegistrationForm(cfgRes.data.registrationForm);
        }

        if (grpRes.data.length > 0) {
          const group = grpRes.data[0];
          if (group.status === "Rejected") {
            setRejectedGroup(group);
            setFormData((prev) => ({
              ...prev,
              title: group.title,       // Pre-fill title if rejected
              abstract: group.abstract, // Pre-fill abstract if rejected
              supervisorId: group.supervisor._id,
            }));
          } else {
            setExistingGroup(group);
          }
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();

    // 1. Validate Text Fields (Abstract is no longer checked here)
    if (!formData.title || !formData.supervisorId) {
      return alert("Please fill in all mandatory fields (Title, Supervisor).");
    }

    // 2. Validate File Upload (Mandatory if a template exists)
    if (registrationForm && !uploadedFile) {
      return alert("Please upload the completed registration form.");
    }

    try {
      const registrationData = {
        title: formData.title,
        abstract: formData.abstract, // Optional now
        supervisorId: formData.supervisorId,
      };

      // Add registration form if uploaded
      if (uploadedFile) {
        registrationData.registrationForm = uploadedFile;
      }

      if (rejectedGroup) {
        // Update existing rejected group
        await api.patch(`/groups/${rejectedGroup._id}`, registrationData);
      } else {
        // Create new group
        await api.post("/groups/create", registrationData);
      }
      navigate("/student/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size must be less than 10MB");
      return;
    }

    try {
      setUploading(true);
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);

      const response = await api.post("/config/upload-registration", formDataUpload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setUploadedFile({
        name: response.data.originalName || file.name,
        url: response.data.url,
        filename: response.data.filename,
        originalName: response.data.originalName || file.name,
      });
    } catch (err) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
  };

  if (loading)
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Project Registration
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Submit your final year project proposal for approval.
          </p>
        </div>

        {existingGroup ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm text-center">
            <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              Registration Complete
            </h2>
            <p className="text-gray-500 mb-6">
              Your project "<span className="font-semibold text-gray-800 dark:text-gray-200">{existingGroup.title}</span>"
              is currently <span className="font-bold text-indigo-600">{existingGroup.status}</span>.
            </p>
            <button
              onClick={() => navigate("/student/dashboard")}
              className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-800 dark:text-white font-bold py-2 px-6 rounded-xl"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
            {rejectedGroup && (
              <div className="bg-amber-50 dark:bg-amber-900/20 p-4 border-b border-amber-100 dark:border-amber-800/30 text-center">
                <p className="text-amber-800 dark:text-amber-400 text-sm font-bold">
                  ⚠️ Your previous proposal was rejected. Please resubmit.
                </p>
              </div>
            )}

            <form onSubmit={handleRegister} className="p-8 space-y-6">

              {/* Project Title Field */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                  Project Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none transition"
                  placeholder="e.g. AI-based Traffic Management System"
                  required
                />
              </div>

              {/* Abstract Field - Optional & Reduced Size */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                  Abstract <span className="text-gray-400 text-xs font-normal ml-1">(Optional)</span>
                </label>
                <textarea
                  rows="3"
                  value={formData.abstract}
                  onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none transition resize-none"
                  placeholder="Briefly describe your project..."
                // Removed 'required' attribute
                />
              </div>

              {/* Supervisor Selection Field */}
              {!rejectedGroup && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                    Preferred Supervisor <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.supervisorId}
                    onChange={(e) => setFormData({ ...formData, supervisorId: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none transition"
                    required
                  >
                    <option value="">Select Faculty Member...</option>
                    {supervisors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* File Upload Section - Mandatory */}
              {registrationForm && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">
                      Registration Form <span className="text-red-500">*</span>
                    </label>
                  </div>

                  {/* Download Template Section */}
                  <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 flex items-center justify-between border border-indigo-100 dark:border-indigo-800">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white dark:bg-indigo-900 rounded-lg text-indigo-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-indigo-900 dark:text-indigo-300">
                          Registration Form Template
                        </p>
                        <p className="text-xs text-indigo-700 dark:text-indigo-400">
                          Download, fill, and keep for records.
                        </p>
                      </div>
                    </div>
                    <a
                      href={`${API_BASE}${registrationForm.url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400"
                    >
                      Download
                    </a>
                  </div>

                  {/* Upload Input Area */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-white dark:bg-blue-900 rounded-lg text-blue-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-300">
                          Upload Completed Form
                        </p>
                        <p className="text-xs text-blue-700 dark:text-blue-400">
                          PDF, DOCX, or XLSX up to 10MB
                        </p>
                      </div>
                    </div>

                    {uploadedFile ? (
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-3 flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-8 h-8 bg-green-100 dark:bg-green-900/50 rounded flex items-center justify-center text-green-600 dark:text-green-400">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {uploadedFile.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">File uploaded successfully</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="text-red-500 hover:text-red-700 dark:hover:text-red-400 transition"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <label className="relative cursor-pointer">
                        <div className="border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-lg p-4 text-center hover:border-blue-400 dark:hover:border-blue-600 transition">
                          <svg className="w-6 h-6 text-blue-500 dark:text-blue-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                          <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                            {uploading ? "Uploading..." : "Click to upload or drag and drop"}
                          </p>
                          <p className="text-xs text-blue-700 dark:text-blue-400">PDF, DOCX, XLSX</p>
                        </div>
                        <input
                          type="file"
                          onChange={handleFileUpload}
                          disabled={uploading}
                          accept=".pdf,.doc,.docx,.xls,.xlsx"
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-4 flex gap-4">
                <button
                  type="button"
                  onClick={() => navigate("/student/dashboard")}
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registrationForm && !uploadedFile}
                  className={`flex-[2] font-bold py-3 rounded-xl shadow-lg transition transform ${registrationForm && !uploadedFile
                    ? "bg-gray-400 dark:bg-gray-600 text-gray-600 dark:text-gray-400 cursor-not-allowed opacity-60"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 dark:shadow-none hover:-translate-y-0.5"
                    }`}
                  title={registrationForm && !uploadedFile ? "Please upload the registration form first" : "Submit Proposal"}
                >
                  Submit Proposal
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}