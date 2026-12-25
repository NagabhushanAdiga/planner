import react from "@vitejs/plugin-react";

const target = process.env.API_URL || "https://planner-umber-chi.vercel.app";

export default {
  plugins: [react()],
  // secure: false lets local dev work behind networks that re-sign HTTPS; it is never used in production builds.
  server: { proxy: { "/api": { target, changeOrigin: true, secure: false } } },
};
