import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from "node:url"

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    const { VITE_API_BASE_URL } = loadEnv(mode, process.cwd(), "VITE_")
    if (!/^https:\/\/[a-z0-9.-]+(:[0-9]+)?\/?$/i.test(VITE_API_BASE_URL)) {
      throw new Error("Set VITE_API_BASE_URL to the HTTPS backend origin without /api")
    }
  }

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": {
          target: "http://127.0.0.1:5000",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  }
})
