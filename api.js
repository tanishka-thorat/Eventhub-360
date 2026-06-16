import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error(
        `API ${error.response.status}: ${error.response.config?.method?.toUpperCase()} ${error.response.config?.url}`,
        error.response.data?.message || ""
      );
    } else if (error.request) {
      console.error("API request failed (no response):", error.message);
    }
    return Promise.reject(error);
  }
);

export default api;
