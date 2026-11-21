// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://parthvpatil.github.io',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto' },
});
