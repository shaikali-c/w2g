import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  preview: {
    allowedHosts: [
      "fastest-stored-practice-ace.trycloudflare.com",
      "*.trycloudflare.com",
      "crown-writes-forestry-euro.trycloudflare.com",
    ],
  },
  server: {
    allowedHosts: [
      "/",
      "cargo-newly-explicitly-platforms.trycloudflare.com",
      "*.trycloudflare.com",
      "crown-writes-forestry-euro.trycloudflare.com",
      "intl-front-marine-programmer.trycloudflare.com",
    ],
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
