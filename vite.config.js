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
      authToken: process.env.SENTRY_AUTH_TOKEN,
      // Upload source maps during build
      uploadSourceMaps: true,
      // Include dist folder in upload
      include: "./dist",
      // Disable in development to avoid unnecessary uploads
      disable: process.env.NODE_ENV === "development",
      // Set React component names for better stack traces
      sourceMapUploadOptions: {
        rewrite: true,
      },
    }),
  ],
  base: "/SariamPranerSpandan/", // Required for GitHub Pages
})
