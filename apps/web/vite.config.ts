import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Two pages: the generator and the credits.
  build: { rollupOptions: { input: ["index.html", "about.html"] } },
});
