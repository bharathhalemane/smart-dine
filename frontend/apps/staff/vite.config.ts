import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// In development the browser talks only to this dev server, which forwards /api to the Spring Boot backend.
// One origin means no CORS, and the refresh cookie (SameSite=Strict, Path=/api/v1/auth) just works.
const backend = process.env.VITE_BACKEND_URL ?? "http://localhost:8080";

export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    pool: "threads",
    testTimeout: 30000,
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: backend, changeOrigin: true, ws: true },
    },
  },
});
