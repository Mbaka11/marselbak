import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Keep the lazy renderer cached across changes to the street and controls.
        manualChunks(id) {
          if (id.includes("/node_modules/three/build/")) return "three";
        },
      },
    },
  },
});
