import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./": chạy được cả ở gốc tên miền lẫn GitHub Pages (/MaiTown/).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1100, // three.js ~280 KB nén, trong ngân sách 1,5 MB (GIAI-DOAN-1.md 10.4)
    rollupOptions: {
      output: { manualChunks: { three: ["three", "@react-three/fiber", "@react-three/drei"] } },
    },
  },
});
