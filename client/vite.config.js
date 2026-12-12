import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host + allowedHosts let the dev server work behind Codespaces' forwarded URLs
  server: { host: true, port: 5173, allowedHosts: true, fs: { allow: [".."] } },
});