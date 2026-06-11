import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: "client",
  resolve: {
    alias: {
      "@traffic/shared": path.resolve(import.meta.dirname, "shared/src/index.ts"),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      "/socket.io": {
        target: "http://localhost:3001",
        ws: true,
      },
    },
  },
});
