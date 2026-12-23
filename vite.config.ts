import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { APP_NAME, BASE_PATH } from './src/config.ts'

const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

// GitHub Pages can't send security headers, so the policy goes in the page itself.
// Build only: the dev server relies on inline scripts that this would block.
function securityPolicy(): Plugin {
  return {
    name: 'security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  }
}

function appName(): Plugin {
  return {
    name: 'app-name',
    transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('__APP_NAME__', APP_NAME) },
  }
}

export default defineConfig({
  base: BASE_PATH,
  define: { __APP_VERSION__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'local') },
  // One file is fine here: the phone downloads it once and opens it from storage after that.
  build: { chunkSizeWarningLimit: 800 },
  plugins: [
    react(),
    appName(),
    securityPolicy(),
    VitePWA({
      // "prompt" means a new version downloads in the background and waits until the app is
      // fully closed. "autoUpdate" would reload the page, possibly in the middle of a set.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: BASE_PATH,
        name: APP_NAME,
        short_name: APP_NAME,
        description: 'Log your lifts and see if you are getting stronger.',
        start_url: BASE_PATH,
        scope: BASE_PATH,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg,txt}'] },
    }),
  ],
})
