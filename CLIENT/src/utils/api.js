import axios from "axios";
// IMPORT YOUR STORE TO USE THE LOGOUT ACTION
import { useAuthStore } from "../stores/authStore.js"; // <-- UPDATE THIS PATH

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// 1. REQUEST INTERCEPTOR (You already had this - Good!)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 2. RESPONSE INTERCEPTOR (Add this NEW part)
api.interceptors.response.use(
  (response) => {
    // If response is good, just return it
    return response;
  },
  (error) => {
    // If the server says "401 Unauthorized" or "403 Forbidden"
    if (
      error.response &&
      (error.response.status === 401 || error.response.status === 403)
    ) {
      console.warn("Authentication error (401/403). Logging out...");

      // CALL LOGOUT FROM ZUSTAND DIRECTLY
      // We use .getState() because we are not inside a React Component
      useAuthStore.getState().logout();

      // OPTIONAL: Force redirect to login page if React Router doesn't catch it
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
