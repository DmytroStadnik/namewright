import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Three pages: the generator, about and credits.
  build: { rollupOptions: { input: ["index.html", "about.html", "credits.html"] } },
});
