import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The public website. It is static and talks to no backend, so it can be hosted anywhere (Vercel, Netlify, any file host).
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    pool: "threads",
    testTimeout: 20000,
  },
  server: { host: true, port: 5176, strictPort: true },
});
