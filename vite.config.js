import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { sentryVitePlugin } from '@sentry/vite-plugin'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    sentryVitePlugin({
      org: "PranerSpandan",
      project: "javascript-react",
      // Auth token can be set via SENTRY_AUTH_TOKEN environment variable
      // We'll leave it to be read from env
    }),
  ],
  base: "/SariamPranerSpandan/", // Required for GitHub Pages
})
