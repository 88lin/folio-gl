import tailwindcss from '@tailwindcss/vite'

/**
 * Runs in <head> before anything paints (and even if the JS bundle never loads):
 *  - `js`          → progressive-enhancement styles may animate content in
 *  - `gl-on`       → mouse + a real GPU with WebGL2: the canvas draws the images, we own scrolling
 *  - `no-gl`       → touch devices / no WebGL2: plain HTML with native scrolling
 *  - `intro-done`  → added by the loader; added here too after 4.5 s so nothing can stay hidden
 *  - `data-gl-ready` → set by the GL plugin once WebGL is really running. Without it this
 *    script gives up after 4 s and falls back to `no-gl`: the `gl-on` styles hide the
 *    images and switch scrolling off, so a bundle that never loads would leave a black,
 *    unscrollable page.
 */
const boot = `(function(d){var h=d.documentElement;h.classList.add('js');var ok=false;try{if(window.matchMedia('(hover: hover) and (pointer: fine)').matches){var c=d.createElement('canvas'),g=c.getContext('webgl2',{failIfMajorPerformanceCaveat:true});ok=!!g;var x=g&&g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}catch(e){ok=false}h.classList.add(ok?'gl-on':'no-gl');setTimeout(function(){if(ok&&!h.dataset.glReady){h.classList.remove('gl-on');h.classList.add('no-gl')}},4000);setTimeout(function(){h.classList.add('intro-done')},4500)})(document)`

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  css: ['@fontsource-variable/inter-tight', '~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#000000' },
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
        tagline: 'Independent design engineer building quiet, luminous, motion-driven websites for studios and brands.',
        location: 'Shanghai',
        email: 'hello@alexchen.studio',
        // Leave empty to use the request origin (works on any Vercel domain).
        // Set NUXT_PUBLIC_SITE_URL=https://your-domain.com once you have a custom domain.
        url: '',
        year: '2026',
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
