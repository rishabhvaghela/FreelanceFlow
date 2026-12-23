
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
  },

  server: {
    port: 5173,
    host: true,
  },

  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-engine",
              test: /node_modules\/three\//,
              priority: 40,
            },
            {
              name: "react-three-fiber",
              test: /node_modules\/@react-three\/fiber\//,
              priority: 30,
            },
            {
              name: "three-drei",
              test: /node_modules\/@react-three\/drei\//,
              priority: 20,
            },
            {
              name: "three-helpers",
              test: /node_modules\/(maath|camera-controls|suspend-react)\//,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
