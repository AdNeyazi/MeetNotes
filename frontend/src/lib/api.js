import axios from "axios";

const BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/$/, "");
export const API_BASE = BACKEND_URL ? `${BACKEND_URL}/api` : "";

const TOKEN_KEY = "meetnotes.token.v1";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const api = axios.create({
  baseURL: API_BASE,
  headers: { Accept: "application/json", "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const t = getToken();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

// FastAPI and Rails both return { detail: "..." } for API errors.
export const formatApiError = (err) => {
  if (!err?.response) {
    if (!BACKEND_URL) {
      return "Backend URL is not configured. Set REACT_APP_BACKEND_URL in frontend/.env and restart the dev server.";
    }
    return err?.message || "Unable to reach the server. Is the Rails API running?";
  }

  const detail = err?.response?.data?.detail;
  if (detail == null) {
    const fallback = err?.response?.data?.error || err?.response?.statusText;
    return fallback || err?.message || "Something went wrong. Please try again.";
  }
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e)))
      .filter(Boolean)
      .join(" ");
  }
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
};
