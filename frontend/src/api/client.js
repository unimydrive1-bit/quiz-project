import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Interceptor to safely attach the token only when needed
client.interceptors.request.use((config) => {
  const raw = localStorage.getItem("authTokens");

  
  const publicEndpoints = [
    "/auth/register/",
    "/auth/login/",
    "/auth/refresh/",
  ];

 
  if (publicEndpoints.some((url) => config.url.includes(url))) {
    return config;
  }


  if (raw) {
    try {
      const tokens = JSON.parse(raw);
      if (tokens.access) {
        config.headers.Authorization = `Bearer ${tokens.access}`;
      }
    } catch (e) {
      console.error("Failed to parse authTokens", e);
    }
  }

  return config;
});

export default client;
