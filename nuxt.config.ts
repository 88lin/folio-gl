import tailwindcss from '@tailwindcss/vite'

/**
 * Runs in <head> before anything paints:
 *  - `js`     → progressive-enhancement styles (text reveals) may hide content
 *  - `gl-on`  → WebGL2 available: the canvas draws the images, we own scrolling
 *  - `no-gl`  → plain HTML with native scrolling
 */
const boot = `(function(d){var h=d.documentElement;h.classList.add('js');try{var c=d.createElement('canvas');h.classList.add(c.getContext('webgl2')?'gl-on':'no-gl')}catch(e){h.classList.add('no-gl')}})(document)`

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  css: [
    '@fontsource-variable/inter-tight',
    '@fontsource-variable/fraunces',
    '@fontsource/jetbrains-mono/400.css',
    '~/assets/css/main.css',
  ],
  vite: { plugins: [tailwindcss()] },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#0b0b0c' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      script: [{ innerHTML: boot, tagPosition: 'head' }],
    },
  },

  runtimeConfig: {
    // NUXT_DATO_TOKEN — optional. Empty = use the local content in server/data.
    datoToken: '',
    public: {
      site: {
        name: 'Alex Chen',
        role: 'Design Engineer',
        tagline: 'Independent design engineer building calm, luminous, motion-driven websites for studios and brands.',
        location: 'Shanghai',
        timezone: 'Asia/Shanghai',
        email: 'hello@alexchen.studio',
        // Leave empty to use the request origin (works on any Vercel domain).
        // Set NUXT_PUBLIC_SITE_URL=https://your-domain.com once you have a custom domain.
        url: '',
        socials: [
          { label: 'Instagram', url: 'https://instagram.com/' },
          { label: 'X', url: 'https://x.com/' },
          { label: 'LinkedIn', url: 'https://linkedin.com/' },
          { label: 'GitHub', url: 'https://github.com/' },
        ],
      },
    },
  },
})
